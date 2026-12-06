import { pool } from '../db/pool.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError.js';
import {
  assertUuid,
  formatCents,
  getFiscalQuarter,
  getQuarterDateRange,
  toCents,
} from '../utils/helpers.js';

export async function listDepartments() {
  const { rows } = await pool.query('SELECT id, name FROM departments ORDER BY name ASC');
  return rows;
}

export async function createDepartment(user, name) {
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can add departments');
  }
  const trimmed = String(name || '').trim();
  if (!trimmed) {
    throw new ValidationError('Department name is required');
  }
  const { rows } = await pool.query(
    'INSERT INTO departments (name) VALUES ($1) RETURNING id, name',
    [trimmed]
  );
  return rows[0];
}

export async function listVendors({ activeOnly = false } = {}) {
  const where = activeOnly ? 'WHERE is_active = true' : '';
  const { rows } = await pool.query(
    `SELECT id, name, is_active FROM vendors ${where} ORDER BY name ASC`
  );
  return rows;
}

export async function createVendor(user, name) {
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can add vendors');
  }
  const trimmed = String(name || '').trim();
  if (!trimmed) {
    throw new ValidationError('Vendor name is required');
  }
  const { rows } = await pool.query(
    'INSERT INTO vendors (name) VALUES ($1) RETURNING id, name, is_active',
    [trimmed]
  );
  return rows[0];
}

export async function listCatalogItems({ vendorId, activeOnly = false } = {}) {
  const params = [];
  const conditions = [];

  if (vendorId) {
    assertUuid(vendorId, 'vendorId');
    params.push(vendorId);
    conditions.push(`ci.vendor_id = $${params.length}`);
  }
  if (activeOnly) {
    conditions.push('ci.is_active = true AND v.is_active = true');
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT ci.id, ci.vendor_id, v.name AS vendor_name, ci.item_description, ci.negotiated_unit_price, ci.is_active
     FROM vendor_catalog_items ci
     JOIN vendors v ON v.id = ci.vendor_id
     ${where}
     ORDER BY v.name ASC, ci.item_description ASC`,
    params
  );
  return rows;
}

export async function createCatalogItem(user, { vendor_id, item_description, negotiated_unit_price }) {
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can manage the vendor catalog');
  }
  assertUuid(vendor_id, 'vendor_id');
  const description = String(item_description || '').trim();
  if (!description) {
    throw new ValidationError('item_description is required');
  }
  const priceCents = toCents(negotiated_unit_price, 'negotiated_unit_price');

  const vendorCheck = await pool.query('SELECT id, name FROM vendors WHERE id = $1', [vendor_id]);
  if (vendorCheck.rows.length === 0) {
    throw new NotFoundError('Vendor not found');
  }

  const { rows } = await pool.query(
    `INSERT INTO vendor_catalog_items (vendor_id, item_description, negotiated_unit_price)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [vendor_id, description, formatCents(priceCents)]
  );
  return { ...rows[0], vendor_name: vendorCheck.rows[0].name };
}

export async function setCatalogItemActive(user, itemId, isActive) {
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can update catalog items');
  }
  assertUuid(itemId, 'itemId');

  const { rows } = await pool.query(
    'UPDATE vendor_catalog_items SET is_active = $1 WHERE id = $2 RETURNING *',
    [Boolean(isActive), itemId]
  );
  if (rows.length === 0) {
    throw new NotFoundError('Catalog item not found');
  }
  return rows[0];
}

/**
 * Stretch #4: Sums Approved, Ordered, and Received requisitions once per quarter
 * (never double-counting as a requisition progresses across those states).
 */
export async function listBudgets(requestedQuarter) {
  const quarter = requestedQuarter || getFiscalQuarter(new Date());
  const { startDate, endDate } = getQuarterDateRange(quarter);

  const { rows } = await pool.query(
    `SELECT
       d.id AS department_id,
       d.name AS department_name,
       $1::TEXT AS fiscal_quarter,
       COALESCE(db.allocated_amount, 0)::NUMERIC(14, 2) AS allocated_amount,
       COALESCE((
         SELECT SUM(r.total_amount)
         FROM requisitions r
         WHERE r.department_id = d.id
           AND r.is_archived = false
           AND r.status IN ('Approved', 'Ordered', 'Received')
           AND r.needed_by_date BETWEEN $2::DATE AND $3::DATE
       ), 0)::NUMERIC(14, 2) AS utilized_amount
     FROM departments d
     LEFT JOIN department_budgets db
       ON db.department_id = d.id AND db.fiscal_quarter = $1
     ORDER BY d.name ASC`,
    [quarter, startDate, endDate]
  );

  return { quarter, budgets: rows };
}

export async function upsertBudget(user, { department_id, fiscal_quarter, allocated_amount }) {
  if (user.role !== 'approver') {
    throw new ForbiddenError('Only approvers can configure department budgets');
  }
  assertUuid(department_id, 'department_id');
  getQuarterDateRange(fiscal_quarter);
  const amountCents = toCents(allocated_amount, 'allocated_amount');

  const deptCheck = await pool.query('SELECT id FROM departments WHERE id = $1', [department_id]);
  if (deptCheck.rows.length === 0) {
    throw new NotFoundError('Department not found');
  }

  const { rows } = await pool.query(
    `INSERT INTO department_budgets (department_id, fiscal_quarter, allocated_amount)
     VALUES ($1, $2, $3)
     ON CONFLICT (department_id, fiscal_quarter)
     DO UPDATE SET allocated_amount = EXCLUDED.allocated_amount
     RETURNING *`,
    [department_id, fiscal_quarter, formatCents(amountCents)]
  );
  return rows[0];
}
