-- Procurement & Purchase Requisitions — PostgreSQL Schema (ACID)
-- Matches docs/schema.md and docs/plan.md

-- 1. Users (Requesters & Approvers)
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    name            TEXT NOT NULL,
    role            TEXT NOT NULL CHECK (role IN ('requester', 'approver')),
    approval_limit  NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (approval_limit >= 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Departments & Quarterly Budgets (Stretch #4)
CREATE TABLE IF NOT EXISTS departments (
    id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name    TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS department_budgets (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id     UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    fiscal_quarter    TEXT NOT NULL CHECK (fiscal_quarter ~ '^[0-9]{4}-Q[1-4]$'),
    allocated_amount  NUMERIC(14, 2) NOT NULL CHECK (allocated_amount >= 0),
    UNIQUE (department_id, fiscal_quarter)
);

-- 3. Vendors & Catalog Items (Stretch #2)
CREATE TABLE IF NOT EXISTS vendors (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name       TEXT NOT NULL UNIQUE,
    is_active  BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS vendor_catalog_items (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id              UUID NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
    item_description       TEXT NOT NULL,
    negotiated_unit_price  NUMERIC(12, 2) NOT NULL CHECK (negotiated_unit_price >= 0),
    is_active              BOOLEAN NOT NULL DEFAULT true
);

-- 4. Requisitions (with optimistic locking version & server-computed total_amount)
CREATE TABLE IF NOT EXISTS requisitions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    vendor_id       UUID REFERENCES vendors(id) ON DELETE RESTRICT,
    vendor_name     TEXT NOT NULL,
    title           TEXT NOT NULL,
    needed_by_date  DATE NOT NULL,
    status          TEXT NOT NULL DEFAULT 'Draft'
                    CHECK (status IN ('Draft', 'Submitted', 'Approved', 'Rejected', 'Ordered', 'Received')),
    total_amount    NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    is_archived     BOOLEAN NOT NULL DEFAULT false,
    version         INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Requisition Line Items (historical snapshot of description & unit_price)
CREATE TABLE IF NOT EXISTS requisition_lines (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requisition_id   UUID NOT NULL REFERENCES requisitions(id) ON DELETE RESTRICT,
    catalog_item_id  UUID REFERENCES vendor_catalog_items(id) ON DELETE RESTRICT,
    description      TEXT NOT NULL,
    ordered_qty      INTEGER NOT NULL CHECK (ordered_qty > 0),
    unit_price       NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    received_qty     INTEGER NOT NULL DEFAULT 0 CHECK (received_qty >= 0 AND received_qty <= ordered_qty)
);

-- 6. Eligible Approvers (M:N)
CREATE TABLE IF NOT EXISTS requisition_approvers (
    requisition_id  UUID NOT NULL REFERENCES requisitions(id) ON DELETE CASCADE,
    approver_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_by     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (requisition_id, approver_id)
);

-- 7. Immutable History: Timeline, Comments, Receipts, Receipt Lines
CREATE TABLE IF NOT EXISTS requisition_timeline (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requisition_id  UUID NOT NULL REFERENCES requisitions(id) ON DELETE RESTRICT,
    actor_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    event_type      TEXT NOT NULL CHECK (event_type IN ('created', 'status_change')),
    old_status      TEXT CHECK (old_status IS NULL OR old_status IN ('Draft', 'Submitted', 'Approved', 'Rejected', 'Ordered', 'Received')),
    new_status      TEXT CHECK (new_status IN ('Draft', 'Submitted', 'Approved', 'Rejected', 'Ordered', 'Received')),
    reason          TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requisition_comments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requisition_id  UUID NOT NULL REFERENCES requisitions(id) ON DELETE RESTRICT,
    author_id       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body            TEXT NOT NULL CHECK (length(trim(body)) > 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS receipts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requisition_id  UUID NOT NULL REFERENCES requisitions(id) ON DELETE RESTRICT,
    received_by     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    notes           TEXT,
    received_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS receipt_lines (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_id           UUID NOT NULL REFERENCES receipts(id) ON DELETE RESTRICT,
    requisition_line_id  UUID NOT NULL REFERENCES requisition_lines(id) ON DELETE RESTRICT,
    quantity_received    INTEGER NOT NULL CHECK (quantity_received > 0)
);

-- 8. Overdue Alert Dismissals (keyed to needed_by_date so extensions resurface alerts)
CREATE TABLE IF NOT EXISTS overdue_alert_dismissals (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requisition_id           UUID NOT NULL REFERENCES requisitions(id) ON DELETE CASCADE,
    approver_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    dismissed_for_needed_by  DATE NOT NULL,
    dismissed_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (requisition_id, approver_id, dismissed_for_needed_by)
);

-- Indexes for server-side filtering, sorting, and timeline lookups
CREATE INDEX IF NOT EXISTS idx_requisitions_filter
    ON requisitions (status, is_archived, needed_by_date);
CREATE INDEX IF NOT EXISTS idx_requisitions_owner
    ON requisitions (owner_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_requisitions_dept
    ON requisitions (department_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_requisition_lines_req
    ON requisition_lines (requisition_id);
CREATE INDEX IF NOT EXISTS idx_timeline_req_created
    ON requisition_timeline (requisition_id, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_req_created
    ON requisition_comments (requisition_id, created_at);
CREATE INDEX IF NOT EXISTS idx_receipts_req_received
    ON receipts (requisition_id, received_at);
CREATE INDEX IF NOT EXISTS idx_receipt_lines_receipt
    ON receipt_lines (receipt_id);
CREATE INDEX IF NOT EXISTS idx_catalog_vendor
    ON vendor_catalog_items (vendor_id, is_active);

-- Triggers: updated_at maintenance & append-only history enforcement
CREATE OR REPLACE FUNCTION set_requisition_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_requisitions_updated_at ON requisitions;
CREATE TRIGGER trg_requisitions_updated_at
    BEFORE UPDATE ON requisitions
    FOR EACH ROW
    EXECUTE FUNCTION set_requisition_updated_at();

CREATE OR REPLACE FUNCTION prevent_history_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Historical records in % are append-only and cannot be updated or deleted', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_immutable_timeline ON requisition_timeline;
CREATE TRIGGER trg_immutable_timeline
    BEFORE UPDATE OR DELETE ON requisition_timeline
    FOR EACH ROW
    EXECUTE FUNCTION prevent_history_mutation();

DROP TRIGGER IF EXISTS trg_immutable_comments ON requisition_comments;
CREATE TRIGGER trg_immutable_comments
    BEFORE UPDATE OR DELETE ON requisition_comments
    FOR EACH ROW
    EXECUTE FUNCTION prevent_history_mutation();

DROP TRIGGER IF EXISTS trg_immutable_receipts ON receipts;
CREATE TRIGGER trg_immutable_receipts
    BEFORE UPDATE OR DELETE ON receipts
    FOR EACH ROW
    EXECUTE FUNCTION prevent_history_mutation();

DROP TRIGGER IF EXISTS trg_immutable_receipt_lines ON receipt_lines;
CREATE TRIGGER trg_immutable_receipt_lines
    BEFORE UPDATE OR DELETE ON receipt_lines
    FOR EACH ROW
    EXECUTE FUNCTION prevent_history_mutation();
