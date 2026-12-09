# Schema (PostgreSQL — ACID)

## Tables & Columns
- `users`: `id` (UUID PK), `email` (TEXT UNIQUE), `password_hash` (TEXT), `name` (TEXT), `role` (`'requester'|'approver'`), `approval_limit` (`NUMERIC(12,2) >= 0`), `created_at` (TIMESTAMPTZ).
- `departments`: `id` (UUID PK), `name` (TEXT UNIQUE).
- `department_budgets` *(Stretch #4)*: `id` (UUID PK), `department_id` (FK → `departments`), `fiscal_quarter` (TEXT), `allocated_amount` (`NUMERIC(14,2) >= 0`), `UNIQUE(department_id, fiscal_quarter)`.
- `vendors` *(Stretch #2)*: `id` (UUID PK), `name` (TEXT UNIQUE), `is_active` (BOOLEAN DEFAULT true).
- `vendor_catalog_items` *(Stretch #2)*: `id` (UUID PK), `vendor_id` (FK → `vendors`), `item_description` (TEXT), `negotiated_unit_price` (`NUMERIC(12,2) >= 0`), `is_active` (BOOLEAN DEFAULT true).
- `requisitions`: `id` (UUID PK), `owner_id` (FK → `users`), `department_id` (FK → `departments`), `vendor_id` (FK → `vendors` NULL), `vendor_name` (TEXT), `title` (TEXT), `needed_by_date` (DATE), `status` (`'Draft'|'Submitted'|'Approved'|'Rejected'|'Ordered'|'Received'`), `total_amount` (`NUMERIC(14,2) DEFAULT 0`), `is_archived` (BOOLEAN DEFAULT false), `version` (`INT NOT NULL DEFAULT 1`), `created_at`, `updated_at` (TIMESTAMPTZ).
- `requisition_lines`: `id` (UUID PK), `requisition_id` (FK → `requisitions` RESTRICT), `catalog_item_id` (FK → `vendor_catalog_items` NULL), `description` (TEXT), `ordered_qty` (`INT > 0`), `unit_price` (`NUMERIC(12,2) >= 0`), `received_qty` (`INT DEFAULT 0`, `0 <= received_qty <= ordered_qty`).
- `requisition_approvers`: `requisition_id` (FK → `requisitions`), `approver_id` (FK → `users`), `assigned_by` (FK → `users`), `created_at` (TIMESTAMPTZ), `PK(requisition_id, approver_id)`.
- `requisition_timeline` *(append-only)*: `id` (UUID PK), `requisition_id` (FK → `requisitions` RESTRICT), `actor_id` (FK → `users`), `event_type` (`'created'|'status_change'`), `old_status`, `new_status`, `reason` (TEXT), `created_at` (TIMESTAMPTZ DEFAULT now()).
- `requisition_comments` *(append-only)*: `id` (UUID PK), `requisition_id` (FK → `requisitions` RESTRICT), `author_id` (FK → `users`), `body` (TEXT NOT NULL), `created_at` (TIMESTAMPTZ DEFAULT now()).
- `receipts` *(append-only)*: `id` (UUID PK), `requisition_id` (FK → `requisitions` RESTRICT), `received_by` (FK → `users`), `notes` (TEXT NULL), `received_at` (TIMESTAMPTZ DEFAULT now()).
- `receipt_lines` *(append-only)*: `id` (UUID PK), `receipt_id` (FK → `receipts` RESTRICT), `requisition_line_id` (FK → `requisition_lines` RESTRICT), `quantity_received` (`INT > 0`).
- `overdue_alert_dismissals`: `id` (UUID PK), `requisition_id` (FK → `requisitions`), `approver_id` (FK → `users`), `dismissed_for_needed_by` (DATE), `dismissed_at` (TIMESTAMPTZ), `UNIQUE(requisition_id, approver_id, dismissed_for_needed_by)`.

## Relationships
- **1:N:** `users → requisitions`, `departments → requisitions/department_budgets`, `vendors → vendor_catalog_items`, `requisitions → requisition_lines/requisition_timeline/requisition_comments/receipts/overdue_alert_dismissals`, `receipts → receipt_lines`, `requisition_lines → receipt_lines`.
- **M:N:** `requisitions ↔ users` (eligible approvers via `requisition_approvers`).

## DB vs App Constraints
- **DB:** PKs, FKs (`ON DELETE RESTRICT` on historical/core tables; `ON DELETE CASCADE` on `requisition_approvers` and `overdue_alert_dismissals`), `UNIQUE`, `NOT NULL`, `NUMERIC(12,2)`/`(14,2)`, `CHECK` (`ordered_qty > 0`, `0 <= received_qty <= ordered_qty`, `quantity_received > 0`, valid `status`/`role`), and `BEFORE UPDATE OR DELETE` trigger blocking mutations on `requisition_timeline`, `requisition_comments`, `receipts`, `receipt_lines`.
- **App (in DB transactions with `SELECT ... FOR UPDATE` + `version` check):**
  - Approver must be assigned in `requisition_approvers` AND have `approval_limit >= total_amount` to approve.
  - Valid status transitions, mandatory rejection reason, no line edits after submission, no over-receiving, `Received` only when all lines have `received_qty = ordered_qty`.
  - Server-only `total_amount` recalculation on every line change.
  - **Budget utilization:** Sum `total_amount` of non-archived requisitions in `Approved`, `Ordered`, or `Received` per `(department_id, fiscal_quarter)`—never double-counting across stages.

## Deliberate Denormalisation & Tradeoffs
- `requisitions.total_amount` & `requisition_lines.received_qty`: Updated transactionally for fast sorting/filtering/dashboard queries without repeated `SUM` joins.
- `requisitions.vendor_name` & `requisition_lines.(description, unit_price)`: Historical snapshots preserved if `vendors`/`vendor_catalog_items` change.
- `overdue_alert_dismissals.dismissed_for_needed_by`: Resurfaces alerts automatically if `needed_by_date` changes and passes again.

## 100x Scale Bottlenecks
- `requisitions` search (`ILIKE` on `title`, `vendor_name`) → `pg_trgm` GIN indexes + composite `(status, is_archived, needed_by_date)`.
- Timeline union (`requisition_timeline` + `requisition_comments` + `receipts`) → index `(requisition_id, created_at)` / `(requisition_id, received_at)`.
