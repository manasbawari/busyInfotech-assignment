import ExcelJS from 'exceljs';
import { pool, withTransaction } from '../db/pool.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors/AppError.js';
import {
  assertIsoDate,
  assertUuid,
  formatCents,
  formatDateOnly,
  toCents,
  toCsv,
} from '../utils/helpers.js';

const SORT_COLUMNS = {
  needed_by_date: 'r.needed_by_date',
  total: 'r.total_amount',
  total_amount: 'r.total_amount',
  status: 'r.status',
  created_at: 'r.created_at',
};

const VALID_STATUSES = ['Draft', 'Submitted', 'Approved', 'Rejected', 'Ordered', 'Received'];

const OVERDUE_SQL = `
  r.status = 'Ordered'
  AND r.needed_by_date < CURRENT_DATE
  AND EXISTS (
    SELECT 1 FROM requisition_lines rl
    WHERE rl.requisition_id = r.id AND rl.received_qty < rl.ordered_qty
  )
`;

function assertRequesterOwner(reqRow, user) {
  if (user.role !== 'requester') {
    throw new ForbiddenError('Approvers cannot create or edit requisitions or line items');
  }
  if (reqRow.owner_id !== user.id) {
    throw new ForbiddenError('Only the requisition owner can modify this requisition');
  }
}

function assertCanView(reqRow, user) {
  if (user.role === 'requester' && reqRow.owner_id !== user.id) {
    throw new ForbiddenError('Requesters can only view their own requisitions');
  }
}

function assertEditableAndUnarchived(reqRow, actionLabel) {
  if (reqRow.is_archived) {
    throw new ValidationError(`Archived requisitions cannot be ${actionLabel}; restore it first`);
  }
  if (reqRow.status !== 'Draft' && reqRow.status !== 'Rejected') {
    throw new ValidationError(
      `Cannot ${actionLabel} while status is ${reqRow.status}; only Draft or Rejected requisitions are editable`
    );
  }
}

async function assertDepartmentExistsTx(client, departmentId) {
  assertUuid(departmentId, 'department_id');
  const { rows } = await client.query('SELECT id FROM departments WHERE id = $1', [departmentId]);
  if (rows.length === 0) {
    throw new NotFoundError('Department not found');
  }
}

async function resolveVendorTx(client, { vendor_id, vendor_name }) {
  if (vendor_id) {
    assertUuid(vendor_id, 'vendor_id');
    const { rows } = await client.query('SELECT id, name FROM vendors WHERE id = $1', [vendor_id]);
    if (rows.length === 0) {
      throw new NotFoundError('Selected vendor does not exist');
    }
    return { vendorId: rows[0].id, vendorName: rows[0].name };
  }
  const trimmed = String(vendor_name || '').trim();
  if (!trimmed) {
    throw new ValidationError('Vendor name is required');
  }
  return { vendorId: null, vendorName: trimmed };
}

async function resolveLinePayloadTx(client, line, { requireActiveCatalog = true } = {}) {
  const qty = Number(line.ordered_qty);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new ValidationError('ordered_qty must be a positive integer');
  }

  let catalogItemId = null;
  let description = String(line.description || '').trim();
  let unitPriceCents;

  if (line.catalog_item_id) {
    assertUuid(line.catalog_item_id, 'catalog_item_id');
    const { rows } = await client.query(
      'SELECT id, item_description, negotiated_unit_price, is_active FROM vendor_catalog_items WHERE id = $1',
      [line.catalog_item_id]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Catalog item not found');
    }
    if (requireActiveCatalog && !rows[0].is_active) {
      throw new ValidationError('Selected catalog item is inactive');
    }
    catalogItemId = rows[0].id;
    description = description || rows[0].item_description;
    unitPriceCents =
      line.unit_price !== undefined && line.unit_price !== null && line.unit_price !== ''
        ? toCents(line.unit_price, 'unit_price')
        : toCents(rows[0].negotiated_unit_price, 'negotiated_unit_price');
  } else {
    if (!description) {
      throw new ValidationError('Line item description is required');
    }
    unitPriceCents = toCents(line.unit_price, 'unit_price');
  }

  return {
    catalogItemId,
    description,
    orderedQty: qty,
    unitPrice: formatCents(unitPriceCents),
  };
}

export async function recalculateTotalTx(client, requisitionId) {
  const { rows: sumRows } = await client.query(
    `SELECT COALESCE(SUM(ordered_qty * unit_price), 0)::NUMERIC(14, 2) AS total
     FROM requisition_lines
     WHERE requisition_id = $1`,
    [requisitionId]
  );
  const { rows: updated } = await client.query(
    `UPDATE requisitions
     SET total_amount = $1, version = version + 1
     WHERE id = $2
     RETURNING total_amount, version`,
    [sumRows[0].total, requisitionId]
  );
  return updated[0];
}

export async function createRequisition(user, payload) {
  if (user.role !== 'requester') {
    throw new ForbiddenError('Only requesters can create requisitions');
  }

  const title = String(payload.title || '').trim();
  if (!title) {
    throw new ValidationError('Requisition title is required');
  }
  const neededBy = assertIsoDate(payload.needed_by_date, 'needed_by_date');

  if (payload.lines !== undefined && !Array.isArray(payload.lines)) {
    throw new ValidationError('lines must be an array');
  }

  return withTransaction(async (client) => {
    await assertDepartmentExistsTx(client, payload.department_id);
    const { vendorId, vendorName } = await resolveVendorTx(client, payload);

    const { rows: reqRows } = await client.query(
      `INSERT INTO requisitions (owner_id, department_id, vendor_id, vendor_name, title, needed_by_date, status, total_amount)
       VALUES ($1, $2, $3, $4, $5, $6, 'Draft', 0)
       RETURNING *`,
      [user.id, payload.department_id, vendorId, vendorName, title, neededBy]
    );
    const reqRow = reqRows[0];

    await client.query(
      `INSERT INTO requisition_timeline (requisition_id, actor_id, event_type, old_status, new_status)
       VALUES ($1, $2, 'created', NULL, 'Draft')`,
      [reqRow.id, user.id]
    );

    const insertedLines = [];
    if (Array.isArray(payload.lines) && payload.lines.length > 0) {
      for (const rawLine of payload.lines) {
        const line = await resolveLinePayloadTx(client, rawLine);
        const { rows: lineRows } = await client.query(
          `INSERT INTO requisition_lines (requisition_id, catalog_item_id, description, ordered_qty, unit_price, received_qty)
           VALUES ($1, $2, $3, $4, $5, 0)
           RETURNING *`,
          [reqRow.id, line.catalogItemId, line.description, line.orderedQty, line.unitPrice]
        );
        insertedLines.push(lineRows[0]);
      }
      const totals = await recalculateTotalTx(client, reqRow.id);
      reqRow.total_amount = totals.total_amount;
      reqRow.version = totals.version;
    }

    return { ...reqRow, lines: insertedLines };
  });
}

export async function updateRequisition(user, requisitionId, payload) {
  assertUuid(requisitionId, 'requisitionId');

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    assertRequesterOwner(reqRow, user);

    if (payload.version !== undefined && Number(payload.version) !== reqRow.version) {
      throw new ConflictError('Requisition was modified by another request; please reload');
    }
    assertEditableAndUnarchived(reqRow, 'edited');

    const title = payload.title !== undefined ? String(payload.title).trim() : reqRow.title;
    if (!title) {
      throw new ValidationError('Requisition title cannot be empty');
    }

    let departmentId = reqRow.department_id;
    if (payload.department_id !== undefined) {
      await assertDepartmentExistsTx(client, payload.department_id);
      departmentId = payload.department_id;
    }

    const neededBy =
      payload.needed_by_date !== undefined
        ? assertIsoDate(payload.needed_by_date, 'needed_by_date')
        : reqRow.needed_by_date;

    let vendorId = reqRow.vendor_id;
    let vendorName = reqRow.vendor_name;
    if (payload.vendor_id !== undefined || payload.vendor_name !== undefined) {
      const resolved = await resolveVendorTx(client, payload);
      vendorId = resolved.vendorId;
      vendorName = resolved.vendorName;
    }

    const { rows: updated } = await client.query(
      `UPDATE requisitions
       SET title = $1, department_id = $2, vendor_id = $3, vendor_name = $4, needed_by_date = $5, version = version + 1
       WHERE id = $6
       RETURNING *`,
      [title, departmentId, vendorId, vendorName, neededBy, requisitionId]
    );

    return updated[0];
  });
}

export async function setArchiveStatus(user, requisitionId, isArchived) {
  assertUuid(requisitionId, 'requisitionId');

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
      throw new ForbiddenError('Only the requisition owner can archive or restore this requisition');
    }

    const { rows: updated } = await client.query(
      'UPDATE requisitions SET is_archived = $1, version = version + 1 WHERE id = $2 RETURNING *',
      [Boolean(isArchived), requisitionId]
    );
    return updated[0];
  });
}

function buildRequisitionFilterClause(user, query = {}) {
  const params = [];
  const conditions = [];

  if (user?.role === 'requester') {
    params.push(user.id);
    conditions.push(`r.owner_id = $${params.length}`);
  } else if (query.ownerId) {
    assertUuid(query.ownerId, 'ownerId');
    params.push(query.ownerId);
    conditions.push(`r.owner_id = $${params.length}`);
  }

  if (query.archived === 'true') {
    conditions.push('r.is_archived = true');
  } else if (query.archived !== 'all') {
    conditions.push('r.is_archived = false');
  }

  if (query.q && String(query.q).trim()) {
    params.push(`%${String(query.q).trim()}%`);
    conditions.push(`(r.title ILIKE $${params.length} OR r.vendor_name ILIKE $${params.length})`);
  }

  if (query.status) {
    if (!VALID_STATUSES.includes(query.status)) {
      throw new ValidationError(`Invalid status filter: ${query.status}`);
    }
    params.push(query.status);
    conditions.push(`r.status = $${params.length}`);
  }

  if (query.departmentId) {
    assertUuid(query.departmentId, 'departmentId');
    params.push(query.departmentId);
    conditions.push(`r.department_id = $${params.length}`);
  }

  if (query.overdue === 'true') {
    conditions.push(`(${OVERDUE_SQL})`);
  } else if (query.overdue === 'false') {
    conditions.push(`NOT (${OVERDUE_SQL})`);
  }

  if (query.assignedToMe === 'true' && user?.id) {
    params.push(user.id);
    conditions.push(
      `EXISTS (SELECT 1 FROM requisition_approvers ra WHERE ra.requisition_id = r.id AND ra.approver_id = $${params.length})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortCol = SORT_COLUMNS[query.sortBy] || 'r.created_at';
  const sortOrder = String(query.sortOrder || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  return { params, whereClause, sortCol, sortOrder };
}

export async function listRequisitions(user, query = {}) {
  const { params, whereClause, sortCol, sortOrder } = buildRequisitionFilterClause(user, query);

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const offset = (page - 1) * limit;

  const countSql = `SELECT COUNT(*)::INT AS total_count FROM requisitions r ${whereClause}`;
  const { rows: countRows } = await pool.query(countSql, params);
  const totalCount = countRows[0].total_count;

  const listParams = [...params, limit, offset];
  const listSql = `
    SELECT
      r.*,
      u.name AS owner_name,
      u.email AS owner_email,
      d.name AS department_name,
      (${OVERDUE_SQL}) AS is_overdue
    FROM requisitions r
    JOIN users u ON u.id = r.owner_id
    JOIN departments d ON d.id = r.department_id
    ${whereClause}
    ORDER BY ${sortCol} ${sortOrder}, r.created_at DESC
    LIMIT $${listParams.length - 1} OFFSET $${listParams.length}
  `;
  const { rows: items } = await pool.query(listSql, listParams);

  return {
    items,
    totalCount,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(totalCount / limit)),
  };
}

export async function getRequisitionById(user, requisitionId) {
  assertUuid(requisitionId, 'requisitionId');

  const { rows: reqRows } = await pool.query(
    `SELECT
       r.*,
       u.name AS owner_name,
       u.email AS owner_email,
       d.name AS department_name,
       (${OVERDUE_SQL}) AS is_overdue
     FROM requisitions r
     JOIN users u ON u.id = r.owner_id
     JOIN departments d ON d.id = r.department_id
     WHERE r.id = $1`,
    [requisitionId]
  );

  if (reqRows.length === 0) {
    throw new NotFoundError('Requisition not found');
  }

  const reqRow = reqRows[0];
  assertCanView(reqRow, user);

  const [linesRes, approversRes, timelineRes, commentsRes, receiptsRes] = await Promise.all([
    pool.query(
      'SELECT * FROM requisition_lines WHERE requisition_id = $1 ORDER BY id ASC',
      [requisitionId]
    ),
    pool.query(
      `SELECT u.id, u.name, u.email, u.approval_limit, ra.assigned_by, ra.created_at
       FROM requisition_approvers ra
       JOIN users u ON u.id = ra.approver_id
       WHERE ra.requisition_id = $1
       ORDER BY u.approval_limit ASC, u.name ASC`,
      [requisitionId]
    ),
    pool.query(
      `SELECT rt.*, u.name AS actor_name, u.role AS actor_role
       FROM requisition_timeline rt
       JOIN users u ON u.id = rt.actor_id
       WHERE rt.requisition_id = $1
       ORDER BY rt.created_at ASC`,
      [requisitionId]
    ),
    pool.query(
      `SELECT rc.*, u.name AS author_name, u.role AS author_role
       FROM requisition_comments rc
       JOIN users u ON u.id = rc.author_id
       WHERE rc.requisition_id = $1
       ORDER BY rc.created_at ASC`,
      [requisitionId]
    ),
    pool.query(
      `SELECT
         rec.id, rec.requisition_id, rec.received_by, rec.notes, rec.received_at,
         u.name AS received_by_name,
         json_agg(
           json_build_object(
             'id', rl_rec.id,
             'requisition_line_id', rl_rec.requisition_line_id,
             'description', req_l.description,
             'quantity_received', rl_rec.quantity_received
           )
           ORDER BY req_l.id ASC
         ) AS lines
       FROM receipts rec
       JOIN users u ON u.id = rec.received_by
       JOIN receipt_lines rl_rec ON rl_rec.receipt_id = rec.id
       JOIN requisition_lines req_l ON req_l.id = rl_rec.requisition_line_id
       WHERE rec.requisition_id = $1
       GROUP BY rec.id, u.name
       ORDER BY rec.received_at ASC`,
      [requisitionId]
    ),
  ]);

  const timeline = [
    ...timelineRes.rows.map((e) => ({
      kind: e.event_type,
      id: e.id,
      timestamp: e.created_at,
      actor_id: e.actor_id,
      actor_name: e.actor_name,
      actor_role: e.actor_role,
      old_status: e.old_status,
      new_status: e.new_status,
      reason: e.reason,
    })),
    ...commentsRes.rows.map((c) => ({
      kind: 'comment',
      id: c.id,
      timestamp: c.created_at,
      actor_id: c.author_id,
      actor_name: c.author_name,
      actor_role: c.author_role,
      body: c.body,
    })),
    ...receiptsRes.rows.map((r) => ({
      kind: 'receipt',
      id: r.id,
      timestamp: r.received_at,
      actor_id: r.received_by,
      actor_name: r.received_by_name,
      actor_role: 'approver',
      notes: r.notes,
      lines: r.lines,
    })),
  ].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  return {
    ...reqRow,
    lines: linesRes.rows,
    eligibleApprovers: approversRes.rows,
    timeline,
  };
}

export async function addLineItem(user, requisitionId, payload) {
  assertUuid(requisitionId, 'requisitionId');

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    assertRequesterOwner(reqRow, user);
    assertEditableAndUnarchived(reqRow, 'modified with new line items');

    const line = await resolveLinePayloadTx(client, payload);
    const { rows: inserted } = await client.query(
      `INSERT INTO requisition_lines (requisition_id, catalog_item_id, description, ordered_qty, unit_price, received_qty)
       VALUES ($1, $2, $3, $4, $5, 0)
       RETURNING *`,
      [requisitionId, line.catalogItemId, line.description, line.orderedQty, line.unitPrice]
    );

    const totals = await recalculateTotalTx(client, requisitionId);
    return { line: inserted[0], ...totals };
  });
}

export async function updateLineItem(user, requisitionId, lineId, payload) {
  assertUuid(requisitionId, 'requisitionId');
  assertUuid(lineId, 'lineId');

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    assertRequesterOwner(reqRow, user);
    assertEditableAndUnarchived(reqRow, 'modified');

    const { rows: existingLines } = await client.query(
      'SELECT * FROM requisition_lines WHERE id = $1 AND requisition_id = $2',
      [lineId, requisitionId]
    );
    if (existingLines.length === 0) {
      throw new NotFoundError('Line item not found on this requisition');
    }

    const current = existingLines[0];
    const catalogChanged =
      payload.catalog_item_id !== undefined && payload.catalog_item_id !== current.catalog_item_id;

    // If catalog_item_id changed without explicit overrides, fall back to the new catalog item's defaults
    const merged = {
      catalog_item_id:
        payload.catalog_item_id !== undefined ? payload.catalog_item_id : current.catalog_item_id,
      description:
        payload.description !== undefined
          ? payload.description
          : catalogChanged
            ? undefined
            : current.description,
      ordered_qty: payload.ordered_qty !== undefined ? payload.ordered_qty : current.ordered_qty,
      unit_price:
        payload.unit_price !== undefined
          ? payload.unit_price
          : catalogChanged
            ? undefined
            : current.unit_price,
    };

    const resolved = await resolveLinePayloadTx(client, merged, {
      requireActiveCatalog: catalogChanged,
    });
    const { rows: updatedLine } = await client.query(
      `UPDATE requisition_lines
       SET catalog_item_id = $1, description = $2, ordered_qty = $3, unit_price = $4
       WHERE id = $5 AND requisition_id = $6
       RETURNING *`,
      [resolved.catalogItemId, resolved.description, resolved.orderedQty, resolved.unitPrice, lineId, requisitionId]
    );

    const totals = await recalculateTotalTx(client, requisitionId);
    return { line: updatedLine[0], ...totals };
  });
}

export async function deleteLineItem(user, requisitionId, lineId) {
  assertUuid(requisitionId, 'requisitionId');
  assertUuid(lineId, 'lineId');

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM requisitions WHERE id = $1 FOR UPDATE',
      [requisitionId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Requisition not found');
    }

    const reqRow = rows[0];
    assertRequesterOwner(reqRow, user);
    assertEditableAndUnarchived(reqRow, 'modified');

    const { rowCount } = await client.query(
      'DELETE FROM requisition_lines WHERE id = $1 AND requisition_id = $2',
      [lineId, requisitionId]
    );
    if (rowCount === 0) {
      throw new NotFoundError('Line item not found on this requisition');
    }

    const totals = await recalculateTotalTx(client, requisitionId);
    return totals;
  });
}

export async function addComment(user, requisitionId, body) {
  assertUuid(requisitionId, 'requisitionId');
  const trimmed = String(body || '').trim();
  if (!trimmed) {
    throw new ValidationError('Comment body cannot be empty');
  }

  const { rows: reqRows } = await pool.query('SELECT id, owner_id FROM requisitions WHERE id = $1', [
    requisitionId,
  ]);
  if (reqRows.length === 0) {
    throw new NotFoundError('Requisition not found');
  }
  assertCanView(reqRows[0], user);

  const { rows } = await pool.query(
    `INSERT INTO requisition_comments (requisition_id, author_id, body)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [requisitionId, user.id, trimmed]
  );

  return {
    ...rows[0],
    author_name: user.name,
    author_role: user.role,
  };
}

async function getExportRows(query = {}) {
  const hasExplicitFilter =
    query.scope === 'filtered' ||
    Boolean(
      query.q ||
        query.status ||
        query.departmentId ||
        query.ownerId ||
        query.overdue ||
        query.archived
    );

  // Default to Ordered (open commitments) when invoked without filters; otherwise match face filters
  const effectiveQuery = hasExplicitFilter ? query : { ...query, status: 'Ordered' };
  const { params, whereClause, sortCol, sortOrder } = buildRequisitionFilterClause(
    null,
    effectiveQuery
  );

  const { rows } = await pool.query(
    `SELECT
       r.id, r.title, r.vendor_name, r.status, r.total_amount, r.needed_by_date,
       d.name AS department_name,
       u.name AS owner_name,
       u.role AS owner_role,
       COALESCE(SUM(rl.ordered_qty - rl.received_qty), 0)::INT AS remaining_qty,
       COALESCE(SUM((rl.ordered_qty - rl.received_qty) * rl.unit_price), 0)::NUMERIC(14, 2) AS remaining_commitment,
       (${OVERDUE_SQL}) AS is_overdue
     FROM requisitions r
     JOIN departments d ON d.id = r.department_id
     JOIN users u ON u.id = r.owner_id
     LEFT JOIN requisition_lines rl ON rl.requisition_id = r.id
     ${whereClause}
     GROUP BY r.id, d.name, u.name, u.role
     ORDER BY ${sortCol} ${sortOrder}, r.created_at DESC`,
    params
  );
  return rows;
}

export async function exportOpenCommitmentsCsv(query = {}) {
  const rows = await getExportRows(query);

  // Numeric Total/Remaining + Currency column so Excel/BI tools can SUM() cleanly
  const headers = [
    'ID',
    'Title',
    'Vendor',
    'Department',
    'Owner Name',
    'Owner Role',
    'Status',
    'Overdue',
    'Remaining Qty',
    'Total',
    'Remaining Commitment',
    'Currency',
    'Needed By Date',
  ];
  const csvRows = rows.map((r) => [
    r.id,
    r.title,
    r.vendor_name,
    r.department_name,
    r.owner_name,
    r.owner_role,
    r.status,
    r.is_overdue ? 'Yes' : 'No',
    r.remaining_qty,
    r.total_amount,
    r.remaining_commitment,
    'INR',
    formatDateOnly(r.needed_by_date),
  ]);

  return `\uFEFF${toCsv(headers, csvRows)}`;
}

export async function exportOpenCommitmentsXlsx(query = {}) {
  const rows = await getExportRows(query);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Requisitions Export', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const cols = [
    { header: 'ID', key: 'id', minWidth: 38 },
    { header: 'Title', key: 'title', minWidth: 24 },
    { header: 'Vendor', key: 'vendor_name', minWidth: 22 },
    { header: 'Department', key: 'department_name', minWidth: 18 },
    { header: 'Owner Name', key: 'owner_name', minWidth: 18 },
    { header: 'Owner Role', key: 'owner_role', minWidth: 14 },
    { header: 'Status', key: 'status', minWidth: 12 },
    { header: 'Overdue', key: 'overdue', minWidth: 11 },
    { header: 'Remaining Qty', key: 'remaining_qty', minWidth: 15 },
    { header: 'Total (INR)', key: 'total_amount', minWidth: 16 },
    { header: 'Remaining Commitment (INR)', key: 'remaining_commitment', minWidth: 26 },
    { header: 'Needed By Date', key: 'needed_by_date', minWidth: 16 },
  ];

  sheet.columns = cols.map((c) => ({ header: c.header, key: c.key, width: c.minWidth }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFEFE8DD' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1F2326' },
  };
  headerRow.alignment = { vertical: 'middle' };

  for (const r of rows) {
    const row = sheet.addRow({
      id: r.id,
      title: r.title,
      vendor_name: r.vendor_name,
      department_name: r.department_name,
      owner_name: r.owner_name,
      owner_role: r.owner_role,
      status: r.status,
      overdue: r.is_overdue ? 'Yes' : 'No',
      remaining_qty: r.remaining_qty,
      total_amount: Number(r.total_amount),
      remaining_commitment: Number(r.remaining_commitment),
      needed_by_date: formatDateOnly(r.needed_by_date),
    });
    row.getCell('total_amount').numFmt = '₹#,##0.00';
    row.getCell('remaining_commitment').numFmt = '₹#,##0.00';
  }

  sheet.columns.forEach((col, i) => {
    let maxLen = cols[i].minWidth;
    col.eachCell({ includeEmpty: true }, (cell) => {
      const len = String(cell.value ?? '').length + 3;
      if (len > maxLen) maxLen = len;
    });
    col.width = Math.min(maxLen, 50);
  });

  return workbook.xlsx.writeBuffer();
}
