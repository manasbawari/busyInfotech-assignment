# Submission

Fill this in and commit it. This is the first file we open.

## Links

- **GitHub repository:** https://github.com/manasbawari/busyInfotech-assignment
- **Live application:** https://busyinfotech-frontend.vercel.app

## Notes for the reviewer

- **Cold-start delay:** The backend runs on Render's free tier and sleeps after inactivity, so the first login or API request can take ~1–3 minutes while waking (the Login/Register card shows a spinner and wake-up notice during cold starts).
- **Currency & precision:** All prices, approval limits, totals, budgets, and CSV/Excel exports use Indian Rupees (`₹` / `INR`) with exact `NUMERIC` arithmetic in PostgreSQL and integer-cent checks on the server.
- **Rejected requisitions visibility:** Per **Decision 4** (`docs/decisions.md`), rejecting a requisition sets `status = 'Rejected'` rather than overwriting it back to `'Draft'`, while granting `Rejected` the exact same owner edit, line-item mutation, and resubmit capabilities as `Draft` so requesters can spot and filter rejections directly.
- **Demo data:** Seeded directly in Supabase PostgreSQL (2 requesters, 2 approvers, 4 departments with quarterly budgets, 4 vendors, 10 catalog items, and 14 requisitions across all statuses, partial receipts, overdue alerts, and dismissals). You can also register new accounts via the **Create Account** tab.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Requester (Alex Requester) | `demo.req1@company.com` | `Password123!` |
| Requester (Sam Requester) | `demo.req2@company.com` | `Password123!` |
| Approver (Dana Junior Approver — ₹500.00 Limit) | `demo.app1@company.com` | `Password123!` |
| Approver (Morgan Senior Approver — ₹5,000.00 Limit) | `demo.app2@company.com` | `Password123!` |

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React, Vite, Material UI, Recharts, Flaticon, CSS | Responsive SPA with role-segregated components, MUI cards/drawers, Recharts visualizations, Flaticon icons, env-driven `API_ROUTES`, and unified `rem` typography |
| Backend | Node.js, Express, JWT, bcryptjs, ExcelJS | Layered `routes → controllers → services` REST API enforcing server-side role/limit checks, optimistic locking, and CSV/`.xlsx` exports |
| Database | PostgreSQL (`pg`) | Relational integrity across requisitions/lines/M:N approvers, exact `NUMERIC(12,2)/(14,2)` types, `SELECT FOR UPDATE`, and trigger-guarded append-only history |
| Hosting | Vercel (Frontend), Render (Backend), Supabase (PostgreSQL) | Free-tier managed stack wired with CORS, Supabase IPv4 Session Pooler (`DB_SSL=true`), and `VITE_API_URL` environment config |

## Goal checklist

Mark each honestly. Partial is fine — say what is partial.

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles (`requester` & `approver` + server-enforced `approval_limit`) | Done | Email/password auth (`bcryptjs` + JWT); `requireAuth`/`requireRole` loads live DB role & `approval_limit`, rejecting unauthorized moves with `403`. |
| 2 | Requisitions (metadata, single owner, Ordered extension, archive/restore) | Done | Single requester ownership; Draft/Rejected editing; approvers can extend `needed_by_date` when `Ordered`; archive/restore hides from defaults without losing lines/history. |
| 3 | Line items & server-computed totals | Done | `NUMERIC(12,2)` prices, `received_qty` starts at `0`, Draft/Rejected-only CRUD, transactional server-calculated `total_amount` (`SUM`), read-only detail view after submit. |
| 4 | Requisition lifecycle & escalation | Done | State machine (`Draft`/`Rejected → Submitted → Approved → Ordered → Received`), mandatory rejection reason, limit escalation to higher approver, partial receipts stay `Ordered`, overdue check. *(Status stays `'Rejected'` per Decision 4.)* |
| 5 | Assigned approvers & approval queues | Done | M:N `requisition_approvers` editable by any approver; Approvals Queue offers `All Submitted` and `Assigned to Me` tabs with `Within/Over Limit` and `Assigned/Unassigned` triage. |
| 6 | Finding requisitions (server-side search, filter, sort, pagination) | Done | PostgreSQL-backed search (`title`, `vendor_name`), filters (`status`, `departmentId`, `ownerId`, `overdue`, `archived`), sorting (`needed_by_date`, `total`, `status`, `created_at`), and `totalCount` pagination. |
| 7 | Acting on many requisitions at once (bulk approve & CSV export) | Done | `POST /api/workflow/bulk-approve` checks each item against the approver's limit and returns a per-requisition `approved`/`refused` report. Filtered CSV & `.xlsx` export defaults to `Ordered`. |
| 8 | Dashboard | Done | Color-filled KPI cards (`Awaiting Approval`, `Open Commitments`, `Overdue`, `Received This Week`), Recharts breakdowns by status & department, and 8-week `Received Per Week` bar chart. |
| 9 | History you cannot rewrite | Done | `requisition_timeline`, `requisition_comments`, `receipts`, and `receipt_lines` protected by PostgreSQL `BEFORE UPDATE OR DELETE` triggers + `ON DELETE RESTRICT`; filterable read-only timeline UI. |
| 10 | Overdue receipt alerts | Done | Live `Navbar` alert badge, `/alerts` list, and assigned-approver dismissal keyed to `dismissed_for_needed_by` so extending `needed_by_date` makes overdue alerts reappear if missed again. |

*Implemented Stretch Ideas:* **#2** Vendor Catalog & negotiated pricing, **#4** Department Quarterly Budget tracking (non-double-counted `Approved + Ordered + Received`), and **#8** Mobile-friendly approval flow (`< 768px` cards, drawer, sticky action bars).

## How much time did you actually spend?

- **~10 hours actual** across December 7–9, 2026 (~3.5h schema, PostgreSQL triggers & Express API; ~4h React/MUI/Recharts frontend & mobile layout; ~2.5h verification, CSV/XLSX export polish, and Supabase/Render/Vercel deployment).

## What would you do next, with another 12 hours?

- Move `/api/requisitions/export/open-commitments` behind `requireAuth` using `fetch` + `Blob` downloads on the client so requester exports are also strictly JWT-scoped on the server.
- Add automated Supertest API integration tests (covering optimistic-locking `409` races, bulk limit partial failures, and alert resurfacing) plus Playwright visual/mobile regression checks.
- Enable `pg_trgm` GIN indexes for fast substring search at higher row counts and add email notifications (Stretch #7) for escalated approvals and overdue orders.

## What are you least happy with in this codebase, and why?

- **Unauthenticated export endpoint:** Placing `GET /api/requisitions/export/open-commitments` ahead of `requireAuth` simplifies direct `<a href download>` links for `<10k` rows, but weakens access control compared to every other endpoint.
- **Implicit catalog-vendor & budget-quarter edge cases:** `requisition_lines.catalog_item_id` does not enforce matching `requisition.vendor_id` at the DB level, `department_budgets` attributes spend via `needed_by_date` (which shifts quarters if extended), and live Chrome DevTools inspection could not run in this environment because local remote debugging was disabled.
