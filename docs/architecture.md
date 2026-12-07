# Architecture

- **Moving pieces & how they talk:**
  - **Frontend (`React + Vite + CSS`):** SPA calling Express REST endpoints over HTTPS/JSON with `Authorization: Bearer <token>`.
  - **Backend (`Node.js + Express + JWT`):** Modular `routes → controllers → services` layer enforcing auth, role/limit rules, server totals, CSV export, and state transitions.
  - **Backend ↔ Database (`pg.Pool` + PostgreSQL):** `backend/src/db/pool.js` reads `DATABASE_URL`/`DB_SSL` from `.env` (`SELECT 1` verified on startup & `/api/health`). Reads use parameterized `pool.query`; writes use `withTransaction` (`BEGIN`/`COMMIT`/`ROLLBACK`) with `SELECT ... FOR UPDATE` + `version` checks. DB `CHECK`/`ON DELETE RESTRICT` and `prevent_history_mutation` triggers enforce constraints and append-only history, mapped to HTTP `400`/`403`/`409` by `AppError.js`.
- **Where each piece runs:**
  - Frontend in browser (static/SPA host); Express API on Node.js host (`PORT=3000`); PostgreSQL on managed DB host.
- **Representative request path (`POST /api/workflow/:id/approve`):**
  1. Client sends `POST /api/workflow/:id/approve` with Bearer JWT and optional `{ version }`.
  2. `requireAuth` (`middleware/auth.js`) verifies JWT and loads live `role`/`approval_limit` from `users`; `requireRole('approver')` checks role.
  3. `controllers/workflow.js` invokes `services/workflow.js#approveRequisition` inside `asyncHandler`.
  4. `withTransaction` locks `requisitions` (`FOR UPDATE`), verifies `version`, `is_archived = false`, `status = 'Submitted'`, `requisition_approvers` assignment, and integer-cent `total_amount <= approval_limit`.
  5. On pass: updates `status = 'Approved'`, increments `version`, appends `requisition_timeline`, commits, and returns `200 { requisition }`. On limit exceeded: rolls back, routes to a higher approver, and throws `403` handled by `errorHandler`.
- **Decided *not* to build & why:**
  - **ORM:** Raw parameterized `pg` keeps `FOR UPDATE` locking, exact `NUMERIC` aggregations, and server-side filtering explicit without abstraction overhead.
  - **Excluded stretch items (#1, #3, #5, #6, #7, #9):** Deferred to protect quality on the 10 core goals and Stretch #2, #4, #8.
