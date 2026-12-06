import { pool } from '../db/pool.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError.js';
import { assertUuid, formatDateOnly } from '../utils/helpers.js';
import { listBudgets } from './catalog.js';

const OVERDUE_CONDITION = `
  r.status = 'Ordered'
  AND r.needed_by_date < CURRENT_DATE
  AND EXISTS (
    SELECT 1 FROM requisition_lines rl
    WHERE rl.requisition_id = r.id AND rl.received_qty < rl.ordered_qty
  )
`;

export async function getDashboardData(user, requestedQuarter) {
  const ownerParams = user.role === 'requester' ? [user.id] : [];
  const ownerFilter = user.role === 'requester' ? 'AND r.owner_id = $1' : '';

  const [headlineRes, receivedWeekRes, byStatusRes, byDeptRes, trendRes, budgetData] =
    await Promise.all([
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE r.status = 'Submitted')::INT AS awaiting_approval,
           COALESCE(SUM(r.total_amount) FILTER (WHERE r.status = 'Ordered'), 0)::NUMERIC(14, 2) AS open_commitments_value,
           COUNT(*) FILTER (WHERE ${OVERDUE_CONDITION})::INT AS overdue_count
         FROM requisitions r
         WHERE r.is_archived = false ${ownerFilter}`,
        ownerParams
      ),
      pool.query(
        `SELECT COUNT(DISTINCT rt.requisition_id)::INT AS received_this_week
         FROM requisition_timeline rt
         JOIN requisitions r ON r.id = rt.requisition_id
         WHERE rt.event_type = 'status_change'
           AND rt.new_status = 'Received'
           AND rt.created_at >= date_trunc('week', CURRENT_DATE)
           AND r.is_archived = false ${ownerFilter}`,
        ownerParams
      ),
      pool.query(
        `SELECT r.status, COUNT(*)::INT AS count, COALESCE(SUM(r.total_amount), 0)::NUMERIC(14, 2) AS total_amount
         FROM requisitions r
         WHERE r.is_archived = false ${ownerFilter}
         GROUP BY r.status
         ORDER BY r.status`,
        ownerParams
      ),
      pool.query(
        `SELECT d.id AS department_id, d.name AS department_name,
                COUNT(r.id)::INT AS count,
                COALESCE(SUM(r.total_amount), 0)::NUMERIC(14, 2) AS total_amount
         FROM departments d
         LEFT JOIN requisitions r
           ON r.department_id = d.id AND r.is_archived = false ${ownerFilter}
         GROUP BY d.id, d.name
         ORDER BY d.name`,
        ownerParams
      ),
      pool.query(
        `WITH weeks AS (
           SELECT generate_series(
             date_trunc('week', CURRENT_DATE) - INTERVAL '7 weeks',
             date_trunc('week', CURRENT_DATE),
             INTERVAL '1 week'
           )::DATE AS week_start
         )
         SELECT
           w.week_start,
           COUNT(DISTINCT rt.requisition_id)::INT AS count
         FROM weeks w
         LEFT JOIN requisition_timeline rt
           ON rt.event_type = 'status_change'
           AND rt.new_status = 'Received'
           AND date_trunc('week', rt.created_at)::DATE = w.week_start
           AND EXISTS (
             SELECT 1 FROM requisitions r
             WHERE r.id = rt.requisition_id
               AND r.is_archived = false ${ownerFilter}
           )
         GROUP BY w.week_start
         ORDER BY w.week_start ASC`,
        ownerParams
      ),
      listBudgets(requestedQuarter),
    ]);

  return {
    headline: {
      awaitingApproval: headlineRes.rows[0].awaiting_approval,
      openCommitmentsValue: headlineRes.rows[0].open_commitments_value,
      overdueCount: headlineRes.rows[0].overdue_count,
      receivedThisWeek: receivedWeekRes.rows[0].received_this_week,
    },
    byStatus: byStatusRes.rows,
    byDepartment: byDeptRes.rows,
    receivedPerWeek: trendRes.rows,
    quarter: budgetData.quarter,
    departmentBudgets: budgetData.budgets,
  };
}

export async function getOverdueAlerts(user) {
  if (user.role === 'requester') {
    const { rows } = await pool.query(
      `SELECT r.id, r.title, r.vendor_name, r.needed_by_date, r.total_amount, d.name AS department_name,
              false AS can_dismiss
       FROM requisitions r
       JOIN departments d ON d.id = r.department_id
       WHERE r.is_archived = false
         AND r.owner_id = $1
         AND ${OVERDUE_CONDITION}
       ORDER BY r.needed_by_date ASC`,
      [user.id]
    );
    return { count: rows.length, alerts: rows };
  }

  const { rows } = await pool.query(
    `SELECT
       r.id, r.title, r.vendor_name, r.needed_by_date, r.total_amount,
       d.name AS department_name,
       u.name AS owner_name,
       EXISTS (
         SELECT 1 FROM requisition_approvers ra
         WHERE ra.requisition_id = r.id AND ra.approver_id = $1
       ) AS can_dismiss
     FROM requisitions r
     JOIN departments d ON d.id = r.department_id
     JOIN users u ON u.id = r.owner_id
     WHERE r.is_archived = false
       AND ${OVERDUE_CONDITION}
       AND NOT EXISTS (
         SELECT 1 FROM overdue_alert_dismissals oad
         WHERE oad.requisition_id = r.id
           AND oad.approver_id = $1
           AND oad.dismissed_for_needed_by = r.needed_by_date
       )
     ORDER BY r.needed_by_date ASC`,
    [user.id]
  );

  return { count: rows.length, alerts: rows };
}

export async function dismissOverdueAlert(user, requisitionId) {
  assertUuid(requisitionId, 'requisitionId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can dismiss overdue alerts');
  }

  const { rows: reqRows } = await pool.query(
    `SELECT r.id, r.needed_by_date, r.is_archived, (${OVERDUE_CONDITION}) AS is_overdue
     FROM requisitions r
     WHERE r.id = $1`,
    [requisitionId]
  );
  if (reqRows.length === 0) {
    throw new NotFoundError('Requisition not found');
  }

  const reqRow = reqRows[0];
  if (reqRow.is_archived || !reqRow.is_overdue) {
    throw new ValidationError('Requisition is not currently overdue');
  }

  const { rows: assigned } = await pool.query(
    'SELECT 1 FROM requisition_approvers WHERE requisition_id = $1 AND approver_id = $2',
    [requisitionId, user.id]
  );
  if (assigned.length === 0) {
    throw new ForbiddenError('You can only dismiss overdue alerts for requisitions assigned to you');
  }

  await pool.query(
    `INSERT INTO overdue_alert_dismissals (requisition_id, approver_id, dismissed_for_needed_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (requisition_id, approver_id, dismissed_for_needed_by) DO NOTHING`,
    [requisitionId, user.id, reqRow.needed_by_date]
  );

  return {
    dismissed: true,
    requisitionId,
    dismissedForNeededBy: formatDateOnly(reqRow.needed_by_date),
  };
}
