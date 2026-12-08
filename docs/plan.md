# Plan

## Build Sessions & Order
1. **Session 1 — DB, Seed & Auth Bootstrap (~2h):** Build PostgreSQL schema, triggers, seed data, and JWT auth first so every endpoint enforces real DB constraints and roles.
2. **Session 2 — Requisitions, Lines & Catalog API (~2.5h):** Implement Draft CRUD, transactional `total_amount`, comments/timeline, server-side search/pagination, and vendor catalog/budgets.
3. **Session 3 — Workflow, Receipts, Alerts, CSV & Dashboard API (~2.5h):** Add state transitions (`version` + `SELECT FOR UPDATE`), approver assignment, bulk-approve report, partial receipts, overdue alerts, CSV export, and dashboard metrics.
4. **Session 4 — Frontend Shell, Auth, Dashboard & List UI (~2.5h):** Scaffold React/Vite app, responsive CSS, nav alerts badge, login, dashboard/budgets, and server-backed requisitions list.
5. **Session 5 — Detail View, Mobile Approval Queue, Receipts & Alerts UI (~2h):** Build detail/line-item/timeline/receipt views, mobile-friendly approval queue with bulk actions, alerts, and catalog/budgets pages.
6. **Session 6 — Verification, Docs & Deployment (~1.5h):** Verify edge cases, finalize `docs/*.md` and `SUBMISSION.md`, and deploy PostgreSQL, Express API, and React SPA.

- **Estimated vs Actual:** ~13h planned across 6 sessions; *(actuals to be logged per session)*.
- **Scope Cuts:** *(None planned; stretch items #1, #3, #5, #6, #7, #9 excluded per `brief.md`.)*

## File Structure

### Root
- `.gitignore` — Excludes `node_modules`, `.env`, `dist`, and OS/editor temp files from git.

### Backend (`backend/`)
- `backend/package.json` — Dependencies (`express`, `pg`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`) and run scripts.
- `backend/.env` — Gitignored local backend environment config (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`; `.env.example` deferred).
- `backend/server.js` — Express entry point configuring CORS, JSON parsing, routes, and centralized error handling.
- `backend/src/db/pool.js` — PostgreSQL connection pool and shared transactional execution helper.
- `backend/src/db/schema.sql` — DDL for all 13 tables, `CHECK` constraints, indexes, and append-only triggers.
- `backend/src/db/seed.js` — *(Deferred per user request; to be added before deployment/verification.)*
- `backend/src/middleware/auth.js` — JWT verification and server-side role (`requester`/`approver`) guard middleware.
- `backend/src/errors/AppError.js` — Custom HTTP/domain error classes (`400`, `401`, `403`, `404`, `409`) and centralized Express error handler.
- `backend/src/utils/helpers.js` — Exact decimal currency math/comparison helpers and RFC-4180 CSV serializer.
- `backend/src/services/auth.js` — Password verification, user lookup, and JWT token issuance logic.
- `backend/src/services/requisition.js` — Requisition CRUD, Draft line-item edits (transactional `total_amount`), archive/restore, server-side search/filter/sort/pagination, timeline/comments, and CSV export.
- `backend/src/services/workflow.js` — Transactional lifecycle transitions (`version` + `SELECT FOR UPDATE`), limit/assignment checks, bulk-approve report, approver assignment, date extension, and receipt recording.
- `backend/src/services/dashboard.js` — Dashboard KPIs, status/department breakdowns, 8-week trend, quarterly budget utilization, and overdue alerts/dismissals.
- `backend/src/services/catalog.js` — Vendors, catalog items (Stretch #2), and department quarterly budgets (Stretch #4) logic.
- `backend/src/controllers/auth.js` — Handles login and profile HTTP requests via `services/auth.js`.
- `backend/src/controllers/requisition.js` — Handles requisition, line-item, comment, timeline, and CSV HTTP requests via `services/requisition.js`.
- `backend/src/controllers/workflow.js` — Handles lifecycle transitions, bulk-approve, approver eligibility, and receipt HTTP requests via `services/workflow.js`.
- `backend/src/controllers/dashboard.js` — Handles dashboard analytics and overdue alert HTTP requests via `services/dashboard.js`.
- `backend/src/controllers/catalog.js` — Handles vendor, catalog item, and quarterly budget HTTP requests via `services/catalog.js`.
- `backend/src/routes/auth.js` — Mounts auth endpoints (`/api/auth/*`) to `controllers/auth.js`.
- `backend/src/routes/requisition.js` — Mounts requisition, line-item, comment, timeline, and CSV endpoints to `controllers/requisition.js`.
- `backend/src/routes/workflow.js` — Mounts lifecycle, bulk-approve, approver assignment, and receipt endpoints to `controllers/workflow.js`.
- `backend/src/routes/dashboard.js` — Mounts dashboard KPI/chart and overdue alert endpoints to `controllers/dashboard.js`.
- `backend/src/routes/catalog.js` — Mounts vendor catalog and quarterly budget endpoints to `controllers/catalog.js`.

### Frontend (`frontend/`)
- `frontend/package.json` — Dependencies (`react`, `react-dom`, `react-router-dom`, `@mui/material`, `@emotion/*`, `@flaticon/flaticon-uicons`) and Vite scripts.
- `frontend/vite.config.js` — Vite configuration including local `/api` proxy to backend port `3000`.
- `frontend/index.html` — Root HTML document with mobile viewport and `Inter` font.
- `frontend/ui.md` — UI specification defining palette, root `rem` scaling, mobile `< 768px` rules, and role-segregated screen layouts.
- `frontend/src/main.jsx` — React DOM entry point importing Flaticon CSS and `global.css`.
- `frontend/src/App.jsx` — ThemeProvider, AuthProvider, router, and role-guarded routes.
- `frontend/src/theme/muiTheme.js` — Material UI theme matching sage/charcoal palette and `rem` typography scale.
- `frontend/src/styles/global.css` — Single root `html { font-size: 16px }`, CSS variables, `tabular-nums`, and sticky mobile bar rules.
- `frontend/src/utils/format.js` — Currency formatting, exact cent line multiplication, and fiscal quarter helpers.
- `frontend/src/api/client.js` — Fetch wrapper attaching JWT bearer tokens and normalizing API/CSV responses.
- `frontend/src/context/AuthContext.jsx` — Auth state, login/register/logout handlers, and live overdue alert count state.
- `frontend/src/components/common/` — Shared reusable UI: `Icon.jsx`, `StatusBadge.jsx`, `Navbar.jsx`, `LineItemsEditor.jsx`, `TimelinePanel.jsx`.
- `frontend/src/components/requester/` — Requester-only controls: `RequesterActionsBar.jsx`.
- `frontend/src/components/approver/` — Approver-only controls: `EligibleApproversPanel.jsx`, `ApproverActionsBar.jsx`, `RejectDialog.jsx`, `ExtendDateDialog.jsx`, `ReceiptModal.jsx`, `BulkApproveBar.jsx`.
- `frontend/src/pages/` — 7 individual route screens (`LoginPage.jsx`, `DashboardPage.jsx`, `RequisitionsPage.jsx`, `RequisitionDetailPage.jsx`, `ApprovalsQueuePage.jsx`, `AlertsPage.jsx`, `CatalogBudgetsPage.jsx`).
