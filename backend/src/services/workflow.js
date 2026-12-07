import { pool, withTransaction } from '../db/pool.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors/AppError.js';
import { assertIsoDate, assertUuid, compareAmounts, formatDateOnly } from '../utils/helpers.js';
import { recalculateTotalTx } from './requisition.js';

function checkVersion(reqRow, expectedVersion) {
  if (expectedVersion !== undefined && Number(expectedVersion) !== reqRow.version) {
    throw new ConflictError('Requisition was modified concurrently; please refresh and retry');
  }
}

function assertNotArchived(reqRow) {
  if (reqRow.is_archived) {
    throw new ValidationError('Archived requisitions cannot be transitioned; restore it first');
  }
}

export async function submitRequisition(user, requisitionId, expectedVersion) {
  assertUuid(requisitionId, 'requisitionId');
  if (user.role !== 'requester') {
    throw new ForbiddenError('Only the requisition owner (requester) can submit a requisition');
  }

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    if (reqRow.owner_id !== user.id) {
      throw new ForbiddenError('Only the requisition owner may submit this requisition');
    }
    checkVersion(reqRow, expectedVersion);
    assertNotArchived(reqRow);

    const oldStatus = reqRow.status;
    if (oldStatus !== 'Draft' && oldStatus !== 'Rejected') {
      throw new ValidationError(
        `Cannot submit requisition from status ${oldStatus}; only Draft or Rejected requisitions can be submitted`
      );
    }

    const { rows: lineCountRows } = await client.query(
      'SELECT COUNT(*)::INT AS cnt FROM requisition_lines WHERE requisition_id = $1',
      [requisitionId]
    );
    if (lineCountRows[0].cnt === 0) {
      throw new ValidationError('Requisition must have at least one line item before submission');
    }

    await recalculateTotalTx(client, requisitionId);

    const { rows: updated } = await client.query(
      `UPDATE requisitions
       SET status = 'Submitted', version = version + 1
       WHERE id = $1
       RETURNING *`,
      [requisitionId]
    );

    await client.query(
      `INSERT INTO requisition_timeline (requisition_id, actor_id, event_type, old_status, new_status)
       VALUES ($1, $2, 'status_change', $3, 'Submitted')`,
      [requisitionId, user.id, oldStatus]
    );

    return updated[0];
  });
}

async function escalateToHigherApprover(requisitionId, currentApproverId, totalAmount) {
  // Check if a capable approver is already assigned before auto-assigning a new one
  const { rows: existingCapable } = await pool.query(
    `SELECT u.id, u.name, u.approval_limit
     FROM requisition_approvers ra
     JOIN users u ON u.id = ra.approver_id
     WHERE ra.requisition_id = $1 AND u.role = 'approver' AND u.approval_limit >= $2
     ORDER BY u.approval_limit ASC
     LIMIT 1`,
    [requisitionId, totalAmount]
  );
  if (existingCapable.length > 0) {
    return existingCapable[0];
  }

  const { rows: higher } = await pool.query(
    `SELECT id, name, approval_limit
     FROM users
     WHERE role = 'approver' AND approval_limit >= $1 AND id <> $2
     ORDER BY approval_limit ASC
     LIMIT 1`,
    [totalAmount, currentApproverId]
  );
  if (higher.length === 0) {
    return null;
  }

  await pool.query(
    `INSERT INTO requisition_approvers (requisition_id, approver_id, assigned_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (requisition_id, approver_id) DO NOTHING`,
    [requisitionId, higher[0].id, currentApproverId]
  );
  return higher[0];
}

export async function approveRequisition(user, requisitionId, expectedVersion) {
  assertUuid(requisitionId, 'requisitionId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can approve requisitions');
  }

  let escalationInfo = null;

  try {
    return await withTransaction(async (client) => {
      const { rows } = await client.query(
        'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
        [requisitionId]
      );
      if (rows.length === 0) {
        throw new NotFoundError('Requisition not found');
      }

      const reqRow = rows[0];
      checkVersion(reqRow, expectedVersion);
      assertNotArchived(reqRow);

      if (reqRow.status !== 'Submitted') {
        throw new ValidationError(
          `Cannot approve requisition from status ${reqRow.status}; only Submitted requisitions can be approved`
        );
      }

      const { rows: assignedRows } = await client.query(
        'SELECT 1 FROM requisition_approvers WHERE requisition_id = $1 AND approver_id = $2',
        [requisitionId, user.id]
      );
      if (assignedRows.length === 0) {
        throw new ForbiddenError(
          'You must be assigned as an eligible approver on this requisition before approving it'
        );
      }

      if (compareAmounts(reqRow.total_amount, user.approval_limit) > 0) {
        escalationInfo = { total: reqRow.total_amount, limit: user.approval_limit };
        throw new ForbiddenError(
          `Approval failed: requisition total (${reqRow.total_amount}) exceeds your approval limit (${user.approval_limit})`
        );
      }

      const { rows: updated } = await client.query(
        `UPDATE requisitions
         SET status = 'Approved', version = version + 1
         WHERE id = $1
         RETURNING *`,
        [requisitionId]
      );

      await client.query(
        `INSERT INTO requisition_timeline (requisition_id, actor_id, event_type, old_status, new_status)
         VALUES ($1, $2, 'status_change', 'Submitted', 'Approved')`,
        [requisitionId, user.id]
      );

      return updated[0];
    });
  } catch (err) {
    if (escalationInfo) {
      const escalated = await escalateToHigherApprover(
        requisitionId,
        user.id,
        escalationInfo.total
      );
      if (escalated) {
        throw new ForbiddenError(
          `Approval failed: total (${escalationInfo.total}) exceeds your limit (${escalationInfo.limit}); routed to higher approver ${escalated.name} (limit ${escalated.approval_limit})`
        );
      }
    }
    throw err;
  }
}

export async function rejectRequisition(user, requisitionId, reason, expectedVersion) {
  assertUuid(requisitionId, 'requisitionId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can reject requisitions');
  }

  const trimmedReason = String(reason || '').trim();
  if (!trimmedReason) {
    throw new ValidationError('A rejection reason is required');
  }

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    checkVersion(reqRow, expectedVersion);
    assertNotArchived(reqRow);

    if (reqRow.status !== 'Submitted') {
      throw new ValidationError(
        `Cannot reject requisition from status ${reqRow.status}; only Submitted requisitions can be rejected`
      );
    }

    // Rejection logs Submitted -> Rejected with reason and keeps status 'Rejected' (editable like Draft)
    const { rows: updated } = await client.query(
      `UPDATE requisitions
       SET status = 'Rejected', version = version + 1
       WHERE id = $1
       RETURNING *`,
      [requisitionId]
    );

    await client.query(
      `INSERT INTO requisition_timeline (requisition_id, actor_id, event_type, old_status, new_status, reason)
       VALUES ($1, $2, 'status_change', 'Submitted', 'Rejected', $3)`,
      [requisitionId, user.id, trimmedReason]
    );

    return updated[0];
  });
}

export async function bulkApproveRequisitions(user, requisitionIds) {
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can bulk-approve requisitions');
  }
  if (!Array.isArray(requisitionIds) || requisitionIds.length === 0) {
    throw new ValidationError('Provide at least one requisition ID to bulk-approve');
  }

  const uniqueIds = [...new Set(requisitionIds)];
  const approved = [];
  const refused = [];

  for (const id of uniqueIds) {
    try {
      const updated = await approveRequisition(user, id);
      approved.push({
        id: updated.id,
        title: updated.title,
        total_amount: updated.total_amount,
      });
    } catch (err) {
      let title = id;
      let totalAmount = null;
      try {
        assertUuid(id, 'requisitionId');
        const { rows } = await pool.query(
          'SELECT title, total_amount FROM requisitions WHERE id = $1',
          [id]
        );
        if (rows.length > 0) {
          title = rows[0].title;
          totalAmount = rows[0].total_amount;
        }
      } catch {
        // Ignore lookup error for malformed UUID
      }
      refused.push({
        id,
        title,
        total_amount: totalAmount,
        reason: err.message,
      });
    }
  }

  return {
    approved,
    refused,
    summary: {
      totalRequested: uniqueIds.length,
      approvedCount: approved.length,
      refusedCount: refused.length,
    },
  };
}

export async function listApprovers() {
  const { rows } = await pool.query(
    `SELECT id, name, email, approval_limit
     FROM users
     WHERE role = 'approver'
     ORDER BY approval_limit ASC, name ASC`
  );
  return rows;
}

export async function addEligibleApprover(user, requisitionId, approverId) {
  assertUuid(requisitionId, 'requisitionId');
  assertUuid(approverId, 'approverId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can manage eligible approvers');
  }

  const [reqRes, targetRes] = await Promise.all([
    pool.query('SELECT id, is_archived FROM requisitions WHERE id = $1', [requisitionId]),
    pool.query('SELECT id, role, name, email, approval_limit FROM users WHERE id = $1', [approverId]),
  ]);

  if (reqRes.rows.length === 0) {
    throw new NotFoundError('Requisition not found');
  }
  assertNotArchived(reqRes.rows[0]);
  if (targetRes.rows.length === 0 || targetRes.rows[0].role !== 'approver') {
    throw new ValidationError('Target user must be a valid approver account');
  }

  await pool.query(
    `INSERT INTO requisition_approvers (requisition_id, approver_id, assigned_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (requisition_id, approver_id) DO NOTHING`,
    [requisitionId, approverId, user.id]
  );

  return targetRes.rows[0];
}

export async function removeEligibleApprover(user, requisitionId, approverId) {
  assertUuid(requisitionId, 'requisitionId');
  assertUuid(approverId, 'approverId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can manage eligible approvers');
  }

  const { rowCount } = await pool.query(
    'DELETE FROM requisition_approvers WHERE requisition_id = $1 AND approver_id = $2',
    [requisitionId, approverId]
  );
  if (rowCount === 0) {
    throw new NotFoundError('Approver is not assigned to this requisition');
  }
  return { removed: true };
}

export async function markOrdered(user, requisitionId, expectedVersion) {
  assertUuid(requisitionId, 'requisitionId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can mark requisitions as Ordered');
  }

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    checkVersion(reqRow, expectedVersion);
    assertNotArchived(reqRow);

    if (reqRow.status !== 'Approved') {
      throw new ValidationError(
        `Cannot mark Ordered from status ${reqRow.status}; requisition must be Approved first`
      );
    }

    const { rows: updated } = await client.query(
      `UPDATE requisitions
       SET status = 'Ordered', version = version + 1
       WHERE id = $1
       RETURNING *`,
      [requisitionId]
    );

    await client.query(
      `INSERT INTO requisition_timeline (requisition_id, actor_id, event_type, old_status, new_status)
       VALUES ($1, $2, 'status_change', 'Approved', 'Ordered')`,
      [requisitionId, user.id]
    );

    return updated[0];
  });
}

export async function extendNeededByDate(user, requisitionId, neededByDate, expectedVersion) {
  assertUuid(requisitionId, 'requisitionId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can extend the needed-by date');
  }
  const newDate = assertIsoDate(neededByDate, 'needed_by_date');

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    checkVersion(reqRow, expectedVersion);
    assertNotArchived(reqRow);

    if (reqRow.status !== 'Ordered') {
      throw new ValidationError(
        `Needed-by date can only be extended when status is Ordered (current status: ${reqRow.status})`
      );
    }

    const currentDate = formatDateOnly(reqRow.needed_by_date);
    if (newDate <= currentDate) {
      throw new ValidationError(
        `New needed-by date (${newDate}) must be later than current needed-by date (${currentDate})`
      );
    }

    const { rows: updated } = await client.query(
      `UPDATE requisitions
       SET needed_by_date = $1, version = version + 1
       WHERE id = $2
       RETURNING *`,
      [newDate, requisitionId]
    );

    await client.query(
      `INSERT INTO requisition_comments (requisition_id, author_id, body)
       VALUES ($1, $2, $3)`,
      [requisitionId, user.id, `Extended needed-by date from ${currentDate} to ${newDate}`]
    );

    return updated[0];
  });
}

export async function recordReceipt(user, requisitionId, payload) {
  assertUuid(requisitionId, 'requisitionId');
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can record receipts');
  }

  if (!Array.isArray(payload.lines) || payload.lines.length === 0) {
    throw new ValidationError('Provide at least one line item receipt quantity');
  }

  return withTransaction(async (client) => {
    const { rows: reqRows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (reqRows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = reqRows[0];
    checkVersion(reqRow, payload.version);
    assertNotArchived(reqRow);

    if (reqRow.status !== 'Ordered') {
      throw new ValidationError(
        `Cannot record receipt while status is ${reqRow.status}; requisition must be Ordered`
      );
    }

    const { rows: lineRows } = await client.query(
      'SELECT * FROM requisition_lines WHERE requisition_id = $1 FOR UPDATE',
      [requisitionId]
    );
    const lineMap = new Map(lineRows.map((l) => [l.id, l]));

    const notes = payload.notes ? String(payload.notes).trim() : null;
    const { rows: receiptRows } = await client.query(
      `INSERT INTO receipts (requisition_id, received_by, notes)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [requisitionId, user.id, notes]
    );
    const receipt = receiptRows[0];

    for (const entry of payload.lines) {
      assertUuid(entry.requisition_line_id, 'requisition_line_id');
      const qty = Number(entry.quantity_received);
      if (!Number.isInteger(qty) || qty <= 0) {
        throw new ValidationError('quantity_received must be a positive integer');
      }

      const line = lineMap.get(entry.requisition_line_id);
      if (!line) {
        throw new NotFoundError(`Line item ${entry.requisition_line_id} does not belong to this requisition`);
      }

      const nextReceived = line.received_qty + qty;
      if (nextReceived > line.ordered_qty) {
        throw new ValidationError(
          `Cannot receive ${qty} for "${line.description}": would exceed ordered quantity (${line.ordered_qty}, already received ${line.received_qty})`
        );
      }

      await client.query(
        `INSERT INTO receipt_lines (receipt_id, requisition_line_id, quantity_received)
         VALUES ($1, $2, $3)`,
        [receipt.id, line.id, qty]
      );
      await client.query(
        'UPDATE requisition_lines SET received_qty = $1 WHERE id = $2',
        [nextReceived, line.id]
      );
      line.received_qty = nextReceived;
    }

    const allReceived = lineRows.every((l) => l.received_qty === l.ordered_qty);
    let updatedReq;

    if (allReceived) {
      const { rows: completed } = await client.query(
        `UPDATE requisitions
         SET status = 'Received', version = version + 1
         WHERE id = $1
         RETURNING *`,
        [requisitionId]
      );
      updatedReq = completed[0];

      await client.query(
        `INSERT INTO requisition_timeline (requisition_id, actor_id, event_type, old_status, new_status)
         VALUES ($1, $2, 'status_change', 'Ordered', 'Received')`,
        [requisitionId, user.id]
      );
    } else {
      const { rows: bumped } = await client.query(
        `UPDATE requisitions
         SET version = version + 1
         WHERE id = $1
         RETURNING *`,
        [requisitionId]
      );
      updatedReq = bumped[0];
    }

    return {
      requisition: updatedReq,
      receipt,
      lines: lineRows,
    };
  });
}
