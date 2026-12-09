# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and
you picked one. At least five entries. For each: what you chose, what you rejected, and why. At least
one entry must be a decision you later reversed — say what changed your mind. It can be any entry
below, not necessarily the last one; add a **Later reversed:** line to whichever one it is.

## Decision 1

- **Chose:** React + Vite + plain CSS (frontend), Node.js + Express + JWT (backend), and PostgreSQL (database).
- **Rejected:** Next.js full-stack monolith, ORM-heavy abstractions with SQLite/NoSQL, and heavy CSS component frameworks.
- **Why:** Keeps frontend and backend cleanly separated for independent free-tier deployment, gives full control over exact `NUMERIC` decimal arithmetic and SQL-level filtering/pagination in PostgreSQL, and avoids framework/styling overhead within the 12-hour budget.

## Decision 2

- **Chose:** Denormalize `requisitions.total_amount` (updated transactionally on line changes) and snapshot `unit_price`/`description` on `requisition_lines`.
- **Rejected:** Computing `SUM(ordered_qty * unit_price)` dynamically on every list/sort/dashboard query, or referencing live catalog prices.
- **Why:** Enables fast server-side sorting/filtering by total and dashboard commitment sums, while preserving historical line prices if catalog items change.

## Decision 3

- **Chose:** Dedicated `receipts`, `receipt_lines`, and `requisition_comments` tables + `ON DELETE RESTRICT` + `version` column (`SELECT FOR UPDATE`), instead of `JSONB` timeline blobs.
- **Rejected:** Storing comments/receipts as `JSONB` in `requisition_timeline` or allowing `CASCADE` deletes.
- **Why:** Enforces relational integrity, preserves individual partial deliveries, prevents hard deletion of audited history, and prevents concurrent state/receipt races.

## Decision 4

- **Chose:** Persist `requisitions.status = 'Rejected'` upon rejection and allow both `Draft` and `Rejected` statuses identical edit, line-item, and submit/resubmit rights.
- **Rejected:** Resetting `requisitions.status` immediately back to `'Draft'` on rejection.
- **Why / Later reversed:** Initially reset status to `'Draft'` on rejection per Goal #4 phrasing ("returns the requisition to Draft"), which hid the `Rejected` badge from requesters and required a timeline subquery for `?status=Rejected`. Reversed so `Rejected` stays visible as an actionable editable state alongside `Draft`.

## Decision 5

- **Chose:** Material UI (`@mui/material`) + Flaticon (`@flaticon/flaticon-uicons`) + segregated `components/{common,requester,approver}/` architecture with root `rem` scaling.
- **Rejected:** Unstyled raw CSS-only components or mixing requester/approver action logic inside monolithic pages.
- **Why:** Delivers responsive dialogs/drawers/cards quickly for mobile approvals (Stretch #8), enforces uniform typography via one `html` root `font-size`, and cleanly separates role-specific UI controls.

## Decision 6

- **Chose:** Server-side filtered CSV & `.xlsx` (`exceljs`) export at `/api/requisitions/export/open-commitments` (before `requireAuth` for `<a href download>` `<10k` rows) and centralized `API_ROUTES` built from `VITE_API_URL`.
- **Rejected:** Client-side CSV generation from paginated tables or scattering relative `/api` strings across page components.
- **Why:** Ensures exports reflect the full server-filtered dataset with formatted INR numeric cells, and guarantees switching `VITE_API_URL` updates every frontend request and export link together.
