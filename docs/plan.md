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
- `backend/.env.example` — Backend env template (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`).
- `backend/src/index.js` — Express entry point configuring CORS, JSON parsing, routes, and centralized error handling.
- `backend/src/db/pool.js` — PostgreSQL connection pool and shared transactional execution helper.
- `backend/src/db/schema.sql` — DDL for all 13 tables, `CHECK` constraints, indexes, and append-only triggers.
- `backend/src/db/migrate.js` — Script applying `schema.sql` to the configured PostgreSQL database.
- `backend/src/db/seed.js` — Idempotent seed script creating demo users, departments, budgets, catalog, and requisitions.
- `backend/src/middleware/auth.js` — JWT verification and server-side role (`requester`/`approver`) guard middleware.
- `backend/src/errors/AppError.js` — Custom HTTP/domain error classes (`400`, `401`, `403`, `404`, `409`) and centralized Express error handler.
- `backend/src/utils/helpers.js` — Exact decimal currency math/comparison helpers and RFC-4180 CSV serializer.
- `backend/src/services/auth.service.js` — Password verification, user lookup, and JWT token issuance logic.
- `backend/src/services/requisition.service.js` — Requisition CRUD, Draft line-item edits (transactional `total_amount`), archive/restore, server-side search/filter/sort/pagination, timeline/comments, and CSV export.
- `backend/src/services/workflow.service.js` — Transactional lifecycle transitions (`version` + `SELECT FOR UPDATE`), limit/assignment checks, bulk-approve report, approver assignment, date extension, and receipt recording.
- `backend/src/services/dashboard.service.js` — Dashboard KPIs, status/department breakdowns, 8-week trend, quarterly budget utilization, and overdue alerts/dismissals.
- `backend/src/services/catalog.service.js` — Vendors, catalog items (Stretch #2), and department quarterly budgets (Stretch #4) logic.
- `backend/src/controllers/auth.controller.js` — Handles login and profile HTTP requests via `auth.service`.
- `backend/src/controllers/requisition.controller.js` — Handles requisition, line-item, comment, timeline, and CSV HTTP requests via `requisition.service`.
- `backend/src/controllers/workflow.controller.js` — Handles lifecycle transitions, bulk-approve, approver eligibility, and receipt HTTP requests via `workflow.service`.
- `backend/src/controllers/dashboard.controller.js` — Handles dashboard analytics and overdue alert HTTP requests via `dashboard.service`.
- `backend/src/controllers/catalog.controller.js` — Handles vendor, catalog item, and quarterly budget HTTP requests via `catalog.service`.
- `backend/src/routes/auth.routes.js` — Mounts auth endpoints (`/api/auth/*`) to `auth.controller`.
- `backend/src/routes/requisitions.routes.js` — Mounts requisition, line-item, comment, timeline, and CSV endpoints to `requisition.controller`.
- `backend/src/routes/workflow.routes.js` — Mounts lifecycle, bulk-approve, approver assignment, and receipt endpoints to `workflow.controller`.
- `backend/src/routes/dashboard.routes.js` — Mounts dashboard KPI/chart and overdue alert endpoints to `dashboard.controller`.
- `backend/src/routes/catalog.routes.js` — Mounts vendor catalog and quarterly budget endpoints to `catalog.controller`.

### Frontend (`frontend/`)
- `frontend/package.json` — Frontend dependencies (`react`, `react-dom`, `react-router-dom`) and Vite scripts.
- `frontend/vite.config.js` — Vite configuration including local `/api` proxy to the backend.
- `frontend/.env.example` — Frontend env template (`VITE_API_URL`).
- `frontend/index.html` — Root HTML document with mobile viewport configuration.
- `frontend/src/main.jsx` — React DOM entry point wrapping the app with router and auth provider.
- `frontend/src/App.jsx` — Application routes, role-aware guards, and main layout shell.
- `frontend/src/api/client.js` — Fetch wrapper attaching JWT bearer tokens and normalizing API errors.
- `frontend/src/context/AuthContext.jsx` — Auth state, login/logout persistence, and current user role/limit context.
- `frontend/src/styles/global.css` — Design tokens, tables, badges, forms, and mobile-responsive approval styles (Stretch #8).
- `frontend/src/components/Navbar.jsx` — Responsive navigation bar displaying the live overdue alert count badge.
- `frontend/src/components/LineItemsEditor.jsx` — Line-item table with vendor catalog picker (Stretch #2) and post-submit read-only lock.
- `frontend/src/components/TimelinePanel.jsx` — Chronological immutable feed of status changes, receipts, and comments with comment input.
- `frontend/src/components/ReceiptModal.jsx` — Modal to record per-line delivery quantities without exceeding ordered quantities.
- `frontend/src/pages/LoginPage.jsx` — Email/password sign-in view with demo account reference.
- `frontend/src/pages/DashboardPage.jsx` — Headline metrics, status/department breakdowns, 8-week chart, and quarterly budget progress (Stretch #4).
- `frontend/src/pages/RequisitionsPage.jsx` — Unified list with server-side search, filters, sorting, pagination, and open-commitments CSV export.
- `frontend/src/pages/ApprovalsQueuePage.jsx` — Approver queues (all Submitted vs assigned) with mobile approval cards (Stretch #8) and bulk-approve bar/report.
- `frontend/src/pages/RequisitionDetailPage.jsx` — Single requisition view handling Draft edits, eligible approvers, lifecycle actions, date extension, receipts, and timeline.
- `frontend/src/pages/AlertsPage.jsx` — Overdue requisitions alert list with per-approver dismiss controls.
- `frontend/src/pages/CatalogBudgetsPage.jsx` — Vendor catalog management (Stretch #2) and quarterly department budget view (Stretch #4).
