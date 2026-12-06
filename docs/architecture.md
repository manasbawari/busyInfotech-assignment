# Architecture

Answer each of these, in your own words, once the system has taken real shape. *(Initial stack baseline recorded below; expand with exact routes, request path, and omissions as the build progresses.)*

- **What are the moving pieces, and how do they talk to each other?**
  - **Frontend (`React + Vite + CSS`):** Single-page web application communicating with the backend over HTTPS/JSON REST endpoints, sending a JWT `Authorization: Bearer <token>` header on authenticated requests.
  - **Backend (`Node.js + Express + JWT`):** REST API server enforcing authentication, role/ownership checks, exact decimal approval limits, lifecycle state transitions, server-side search/filter/pagination, CSV generation, and immutable timeline writes.
  - **Database (`PostgreSQL`):** Primary relational store holding users, requisitions, line items, assigned approvers, immutable timeline events, overdue alert dismissals, vendor catalog items, and quarterly department budgets.
- **Where does each piece run?**
  - Frontend runs in the user's browser (to be hosted on a static/SPA free-tier host).
  - Backend Express API runs on a Node.js server (to be hosted on a free-tier web service).
  - PostgreSQL runs on a managed database service (connected via environment variable `DATABASE_URL`).
- **What is the request path for one representative user action, end to end?**
  - *(To be documented once core endpoints are implemented.)*
- **What did you decide *not* to build, and why?**
  - *(To be documented as scope trade-offs are made during implementation.)*
