# Architecture

- **Moving pieces & how they talk:**
  - **Frontend (`React + Vite + Material UI + Recharts + CSS`):** SPA routing all HTTP calls and file exports through `frontend/src/api/routes.js` (`API_BASE_URL` normalized from `import.meta.env.VITE_API_URL`) and `apiRequest` (`Authorization: Bearer <token>` over HTTPS/JSON).
  - **Backend (`Node.js + Express + JWT + ExcelJS`):** Modular `routes → controllers → services` layer enforcing auth, role/limit rules, server totals, filtered CSV/XLSX export, and state transitions.
  - **Backend ↔ Database (`pg.Pool` + PostgreSQL):** `backend/src/db/pool.js` reads `DATABASE_URL`/`DB_SSL` from environment (`SELECT 1` verified on startup & `/api/health`). Reads use parameterized `pool.query`; writes use `withTransaction` (`BEGIN`/`COMMIT`/`ROLLBACK`) with `SELECT ... FOR UPDATE` + `version` checks. DB `CHECK`/`ON DELETE RESTRICT` and `prevent_history_mutation` triggers enforce constraints and append-only history, mapped to HTTP `400`/`403`/`409` by `AppError.js`.
- **Where each piece runs:**
  - **Frontend:** Vercel (`https://busyinfotech-frontend.vercel.app`) static SPA with `VITE_API_URL` pointing to the Render backend.
  - **Backend API:** Render Web Service (`PORT=3000`, `CORS_ORIGIN`, `JWT_SECRET`, `DATABASE_URL`, `DB_SSL=true`).
  - **Database:** Supabase managed PostgreSQL connected over the IPv4 Session Pooler URI with SSL enabled.
- **Representative request path (`POST /api/workflow/:id/approve`):**
  1. Client sends `POST <VITE_API_URL>/workflow/:id/approve` with Bearer JWT and optional `{ version }`.
  2. `requireAuth` (`middleware/auth.js`) verifies JWT and loads live `role`/`approval_limit` from `users`; `requireRole('approver')` checks role.
  3. `controllers/workflow.js` invokes `services/workflow.js#approveRequisition` inside `asyncHandler`.
  4. `withTransaction` locks `requisitions` (`FOR UPDATE`), verifies `version`, `is_archived = false`, `status = 'Submitted'`, `requisition_approvers` assignment, and integer-cent `total_amount <= approval_limit`.
  5. On pass: updates `status = 'Approved'`, increments `version`, appends `requisition_timeline`, commits, and returns `200 { requisition }`. On limit exceeded: rolls back, routes to a higher approver, and throws `403` handled by `errorHandler`.
- **Decided *not* to build & why:**
  - **ORM:** Raw parameterized `pg` keeps `FOR UPDATE` locking, exact `NUMERIC` aggregations, and server-side filtering explicit without abstraction overhead.
  - **Excluded stretch items (#1, #3, #5, #6, #7, #9):** Deferred to protect quality on the 10 core goals and Stretch #2, #4, #8.
