# AI prompts

The prompts you actually used, in the order you used them, grouped by what you were trying to achieve. For each significant one: what you asked, what you got back, and what you had to correct.

Include at least one prompt that produced something wrong, and what you did about it.

If you did not use AI at all, say so here, and describe your process instead.

## Project Scoping & Creating `brief.md`

### Prompt 1
> the readme file describes the problem and the project that i have to build. It describes the expected features and rules that i must implement. i want you to go throught the readme and understand the requirements.
> the project will be built into phases and incrementally. firstly i want you to create a brief.md which will describe what is to be built, what are to be the roles along side the duties and the initial stretch ideas that are to implemnted along side all in very brief.
>
> strictly do not commit or revert on git/github by yourself.

### What you got
An initial `brief.md` summarizing the core capabilities, Requester/Approver roles and duties, and the three selected stretch ideas (#2 Vendor Catalog, #4 Department Quarterly Budget Tracking, #8 Mobile-Friendly Approval Flow).

### What you corrected
The first draft of `brief.md` was too compressed in a few areas and omitted/blurred several strict `README.md` rules (e.g., server-side enforcement of auth/limits, exact decimal pricing, `Rejected → Draft` return path, server-side search/pagination, CSV export columns, and timeline immutability).

---

### Prompt 2
> double check the readme and the brief.md to identify any discrepencies and fix them by describing the part in 10 more words where neccessary. Read the other files in /docs and submission folder, add the text in those file along side the build as and when required and stated by the docs.
>
> also add rules section in short in the brief.md for the ai agent which would review the brief.md before and after major excecution and refactoring.

### What you got
An audited `brief.md` with all discrepancies against `README.md` resolved, a **Documentation & Submission Sync** section summarizing when to update `docs/*.md` and `SUBMISSION.md`, and a **Rules for AI Agent** section for pre/post-execution and refactoring checks.

### What you corrected
No structural issues; followed up by specifying the exact tech stack and requesting prompt/doc logging.

---

## Recording Prompts & Locking In the Tech Stack

### Prompt 3
> add my these all previous prompts in the ai-prompt.md.
>
> also populate the respective .md file with details of the porject as follows,
>
> react/vite, css, express, node, postres, jwt

### What you got
Populated `docs/ai-prompts.md` with the prompt history so far, updated `SUBMISSION.md` (Stack table), `docs/architecture.md` (initial moving pieces and runtime layout), `docs/decisions.md` (Decision 1 for stack choice), and `brief.md` (Tech Stack summary).

### Prompt 4
> minimise the words written into the .md files to less to conserve write tokens

### What you got
Added rule #7 to `brief.md` to keep `.md` updates terse and bulleted.

### Prompt 5
> always keep adding my prompts in the ai-prmpt.md file parallely

### What you got
Logged Prompts 4–5 in `docs/ai-prompts.md` and updated `brief.md` rule #4 to log prompts in parallel.

### Prompt 6
> create a preferred schema for the system based on the requirments. you are a database specialist so design the schema for it to be acid complient and with normalisation/denormalisation tradeoffs, log into respecive .md files. write in brief what the schema is and what are the nromalisation/denormalisations tradeoffs.

### What you got
Designed ACID PostgreSQL schema in `docs/schema.md` (9 tables, `NUMERIC` decimals, DB vs app constraints, denormalization tradeoffs, 100x bottlenecks) and logged Decision 2 in `docs/decisions.md`.

### Prompt 7
> Review and fix the following issues in my Procurement & Purchase Requisitions database schema: [receipts/receipt_lines, approval assignment+limit, append-only timeline without JSONB, transactional total_amount, vendors+catalog normalization, budget non-double-counting, business rules, no hard deletes, optimistic locking/SELECT FOR UPDATE, overdue alert reappearance].

### What you got
Updated `docs/schema.md` (13 tables: added `vendors`, `requisition_comments`, `receipts`, `receipt_lines`; `ON DELETE RESTRICT`; `version` + `SELECT FOR UPDATE`; DB immutability triggers; budget utilization rule) and logged Decision 3 in `docs/decisions.md`.

### Prompt 8
> create an implementation plan for the project with file structure (backend frontedn schema, env etc). do not write any code in the implementation plan. write the filenames and a single line description as to what will be in the particular file

### What you got
Created the 6-session build plan and complete root/`server/`/`client/` file structure (filenames + 1-line descriptions, no code) in `docs/plan.md`.

### Prompt 9
> rename the files as backend/.. and frontend/.. etc and remove unneccesary complexity while maintaining the structure and functions

### What you got
Renamed directories in `docs/plan.md` to `backend/` and `frontend/`, removed redundant root `.env.example` and thin wrapper/route files (consolidated into 5 cohesive backend route modules and core frontend components), preserving all 10 core + 3 stretch features.

### Prompt 10
> you did not wrote /contoller, /services, / error folder

### What you got
Added `backend/src/controllers/`, `backend/src/services/`, and `backend/src/errors/` layers to `docs/plan.md` matching the 5 domain modules (`auth`, `requisition`, `workflow`, `dashboard`, `catalog`).

### Prompt 11
> create backend folder and write the sql comommands according to the plan.md and schema.md

### What you got
Created `backend/src/db/schema.sql` with all 13 PostgreSQL tables, exact `NUMERIC` types, `CHECK` constraints, `ON DELETE RESTRICT` protections, indexes, `updated_at` trigger, and `BEFORE UPDATE OR DELETE` immutability triggers.

### Prompt 12
> donwload the required libraries and create the middlewares and initialise gitignore

### What you got
Initialized `.gitignore`, `backend/package.json` + installed npm packages (`express`, `pg`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`), `backend/.env.example`, `backend/src/db/pool.js`, `backend/src/errors/AppError.js` (error classes + `errorHandler`), and `backend/src/middleware/auth.js` (`requireAuth`, `requireRole`).

### Prompt 13
> create entry file in backend with db connection check

### What you got
Created `backend/src/index.js` with CORS, JSON parsing, `/api/health` DB check, startup `SELECT 1` PostgreSQL verification, 404 fallback, and centralized `errorHandler`.

### Prompt 14
> ive changed the port to 3000 by default, also the index.js file is inside src, but it should be under backend, change the nsame to server.js

### What you got
Moved entry point to `backend/server.js` with default port `3000`, removed `backend/src/index.js`, and updated `backend/package.json`, `backend/.env.example`, and `docs/plan.md`.

### Prompt 15
> ERROR: relation "receipt_lines" does not exist SQL state: 42P01 this error shown when running the queries in pgadmin

### What you got
Explained that `42P01` in pgAdmin happens when only part of `schema.sql` is highlighted/executed (specifically `CREATE INDEX` or `DROP TRIGGER ... ON receipt_lines` before `CREATE TABLE receipt_lines` runs) or an earlier statement wasn't committed; added `backend/src/db/migrate.js` to run the full schema transactionally via `npm run migrate`.

### Prompt 16
> NOTICE: trigger ... does not exist, skipping ... Query returned successfully in 664 msec. check the queries and remoce the migrate.js file

### What you got
Verified `schema.sql` queries and confirmed the `DROP TRIGGER IF EXISTS` notices are normal on initial creation (all 13 tables, constraints, indexes, and triggers succeeded). Removed `backend/src/db/migrate.js` and updated `backend/package.json` and `docs/plan.md`.

### Prompt 17
> no tables are made inside postgres

### What you got
Queried PostgreSQL via `backend/src/db/pool.js` and verified all 13 tables already exist in database `busyinfotech` under schema `public` (likely viewing the `postgres` DB instead of `busyinfotech`, or pgAdmin tree needs Refresh).

### Prompt 18
> showing now upon refresh, check the schema again againts the requirement and plan

### What you got
Audited `backend/src/db/schema.sql` against `README.md`, `brief.md`, `docs/schema.md`, and `docs/plan.md`; confirmed 1:1 coverage across all 13 tables, constraints, triggers, and indexes.

### Prompt 19
> reject the seed file concept for now and proceed to write the services. double check the services commands and the expected outcomes as per the project plan and brief. do not make changes to postgres by simulating queries on it. write the services into exportable components covering for all the features

### What you got
Deferred `seed.js` and created `backend/src/utils/helpers.js` plus all 5 exportable service modules (`auth`, `requisition`, `workflow`, `dashboard`, `catalog`) covering all 10 core goals and Stretch #2/#4 without querying or mutating PostgreSQL.

### Prompt 20
> the files are already segregated under respective folders so remove the .service convention
> also check the services code for discrepencies, naming convention and relavance and consistency and logic.

### What you got
Renamed `services/*.service.js` → `services/*.js` (and aligned `controllers/`/`routes/` naming in `docs/plan.md`). Fixed 6 logic/consistency issues: UTC date-shift bug on `DATE` formatting (`formatDateOnly`), archived-requisition transition/edit guards, catalog swap/inactive-item line edit edge cases, redundant budget SQL deduplication across `dashboard`/`catalog`, `lines` type validation, and smarter higher-approver escalation lookup.

### Prompt 21
> what is the need for helper.js since postgres alreayd check these, ans in thoery only dont change code

### What you got
Theoretical explanation of `helpers.js` (strict >2 decimal rejection vs PG silent rounding, float-safe integer cents vs PG string `NUMERIC`, fail-fast field validation, local `Date` timezone driver quirk, and CSV/quarter formatting).

### Prompt 22
> create the controller for the services now. check for naming consistencies and logical correctness

### What you got
Added `asyncHandler` to `backend/src/errors/AppError.js` and created all 5 controllers (`auth`, `requisition`, `workflow`, `dashboard`, `catalog`) under `backend/src/controllers/` matching service signatures, consistent HTTP status codes, and safe request parameter parsing.

### Prompt 23
> create the routes check for naming consistencies and logical correctness

### What you got
Created all 5 routers under `backend/src/routes/` (`auth`, `requisition`, `workflow`, `dashboard`, `catalog`) with static-before-param ordering, `requireAuth`/`requireRole` guards, and wired them into `backend/server.js`. Aligned `requisition.js` naming in `docs/plan.md`.

### Prompt 24
> review the code till now and its connectedness and correctness. also recommend the step by step module creation order

### What you got
Verified ESM import connectedness across all 5 backend route/controller/service trees (`exit code 0`), audited logic/edge cases (noted `status=Rejected` filter behavior and missing demo users until `seed.js`), and laid out the remaining 6-step build order for backend verification and frontend modules.

### Prompt 25
> check for any remaining files in the backend folder before we more to frontend except seed file

### What you got
Audited `backend/` against `docs/plan.md`: all planned `src/` files exist except `seed.js` (deferred). Created missing `backend/.env.example` and flagged one backend API gap needed by frontend Goal #6 (an endpoint to list requisition owners for the Owner filter dropdown).

### Prompt 26
> deffer the use of env.example and use .env iitself. fill the architecture for the communication btw backend and db

### What you got
Removed `backend/.env.example`, updated `docs/plan.md` to use `.env` directly, and filled `docs/architecture.md` with the backend↔PostgreSQL communication model (`pg.Pool`, `withTransaction`, `SELECT FOR UPDATE`, `version`, PG error mapping) and the end-to-end `POST /api/workflow/:id/approve` request path.

### Prompt 27
> create a postman testing guide .md file which will show the urls, get/post, expected request response format and token required or not , accoriding to the backend structure and all the files communication

### What you got
Created `docs/postman-guide.md` covering all endpoints across `/api/health`, `/api/auth`, `/api/catalog`, `/api/requisitions`, `/api/workflow`, and `/api/dashboard` with HTTP methods, JWT/role requirements, query/body formats, expected responses, and an E2E test sequence.

### Prompt 28
> the postman testing gide must have all the routes individual testing route, it should show what does each route is sent with payload or json and what is returned. focus thoroughly on the results and simultaneioulsy check that all the feature logic are implemented in the backend code

### What you got
Expanded `docs/postman-guide.md` with dedicated request/response JSON sections for all 37 individual endpoints, and audited every core + stretch requirement against backend code—adding `GET /api/auth/owners` (for Goal #6 Owner filter dropdown) and updating `GET /api/requisitions?status=Rejected` to match requisitions whose latest status transition was `Rejected` (returned to `Draft`).

### Prompt 29
> verify the results from the postman testing guide docs with the expected results according to the project, check if all the requests are returning the intended response.

### What you got
Audited all 37 documented endpoints in `docs/postman-guide.md` against the backend controllers/services and `README.md`/`brief.md` specs. Caught and fixed a `node-postgres` DATE serialization bug in `backend/src/db/pool.js` (`types.setTypeParser(1082, (val) => val)`) so `needed_by_date` and `week_start` serialize as exact `'YYYY-MM-DD'` strings matching the guide instead of UTC-shifted timestamps.

### Prompt 30
> test the backend routes by creating demo users in the db using routes and performing the operation from both "requester" and "approver" from the console. use the backend routes and perform and check the operations and features

### What you got
Added `POST /api/auth/register` (`services/auth.js`, `controllers/auth.js`, `routes/auth.js`, `docs/postman-guide.md`), started the Express server, and ran an end-to-end console test script exercising all requester and approver routes and features against live PostgreSQL.

### Prompt 31
> initialise frontend folder with react vite. do not start code for the frontend ui of the project yet, instead, create a ui.md in the frontend folder describing the pages, sub pages, navbar option, buttons, styling, font (size and style consistency rules), color theme, etc.
> the ui.md file must define how will the screen look and feature for particular role according to the requirements stated in the project brief.

### What you got
Initialized `frontend/` (`package.json`, `vite.config.js` with `/api` proxy, `index.html`, installed React/Router/Vite dependencies) without writing UI components yet, and created `frontend/ui.md` specifying theme colors, font scale, button/mobile rules, navbar options, and role-specific behavior across all 7 screens.

### Prompt 32
> use this color theme (add a black color as well )and use icons from flaticons and material ui librarry for components. also to maintain font size uniformity, use a standard font size and then use rem to increase of decrease the font size according to that font size, this also allows to increase the font size of whole document at once by just increasing th font of a single field. do not code anything yet just add these rules in ui.md

### What you got
Updated `frontend/ui.md` (without writing UI code) with the sage/ivory palette (`#F0F4E1`, `#E0E4D7`, `#C4D6C1`, `#B2C8B4`, `#A1B2A8`) + charcoal black (`#111613`), Material UI (`@mui/material`) + Flaticon (`@flaticon/flaticon-uicons`) rules, and root `html` `font-size` + strict `rem` scaling rules.

### Prompt 33
> enforce a mobile responsive ui rules in the ui.md file, verify the features and components according to the backend responses that are going to be renered and according to the readme.md project requirements. tell me if there are any discrepencies and backend-forntend-project conflict that you finds

### What you got
Enforced strict mobile responsive rules (`< 768px` card views instead of wide tables, `2.75rem` touch targets, sticky action bars, full-screen modals, compact charts) in `frontend/ui.md` and audited all screens against backend APIs and `README.md`—documenting and resolving 6 backend-frontend alignment edge cases (e.g., `status=Rejected` returning `Draft` rows, client-side line subtotals, vendor free-text vs catalog toggle, `All Submitted` assignment lookup, optimistic `version` `409` handling, and alert badge refresh).

### Prompt 34
> make such that when an item is rejected, then it is shown to the requester as rejected and the user can edit these value like he can edit if the request is in draft. fundamentally, rejected and draft will tags but will do the same purpose, allow the user oto edit and resubmit. change the code accoringly cascading where the changes ripple down

### What you got
Updated `workflow.js` (`rejectRequisition` sets `status = 'Rejected'`, `submitRequisition` accepts `Draft` or `Rejected` and logs actual `old_status`), `requisition.js` (`assertEditableAndUnarchived` allows `Draft`/`Rejected` edits/lines; simplified `listRequisitions` status filter), `docs/postman-guide.md`, `frontend/ui.md`, `brief.md`, and logged Decision 4 (`Later reversed`) in `docs/decisions.md`.

### Prompt 35
> thoroughly re check the ui.md for both role based screensaccording to the features as per project details and ui rules like a professonal ui/ux developer focusing on easy identificationa and segregation/ clumping together of features that relate together only

### What you got
Refined `frontend/ui.md` from a UI/UX standpoint: grouped Navbar into 3 role-aware clusters (with `My Requisitions` vs `All Requisitions` labels and high-contrast role chips), organized `RequisitionDetailPage` into 4 segregated functional zones (Header/Actions, Metadata+Lines, Governance/Approvers with limit-fit hint, Filterable Immutable Timeline), added `Within Limit`/`Over Limit` + `Assigned`/`Unassigned` triage badges on `ApprovalsQueuePage`, separated Catalog vs Quarterly Budgets cleanly, and linked Dashboard KPIs to filtered targets.

### Prompt 36
> create the step by step ui screens now breaking each screens into components, segregate the components if they are usuable, if they are specific to a requeseter or approver, if they are individual pages, etc create the fronednf code and structure like a professional frontend deveoper

### What you got
Installed `@mui/material`, `@emotion/react`, `@emotion/styled`, and `@flaticon/flaticon-uicons`, and built the complete segregated React frontend (`theme/`, `styles/global.css`, `utils/format.js`, `api/client.js`, `context/AuthContext.jsx`, `components/common/`, `components/requester/`, `components/approver/`, and all 7 `pages/`), plus updated `docs/plan.md` and Decision 5 in `docs/decisions.md`.

### Prompt 37
> put the demo credentials that you had initially setup in the submission.md

### What you got
Populated the **Demo credentials** table in `SUBMISSION.md` with the 4 demo accounts (`demo.req1@company.com`, `demo.req2@company.com`, `demo.app1@company.com`, `demo.app2@company.com`) and updated the Frontend stack row to include Material UI and Flaticon.

### Prompt 38
> chanage the color pallete to be this, use a light background with color filled cards to make it look professional, also use standard colors like red for any critical operational button
> also optimise the react code to use useeffect, useref etc to optimse for query fetching.
> also change to charts to use from recharts.

### What you got
Installed `recharts` (`2.13.3`), updated the theme to Limestone (`#EFE8DD`), Clay (`#B8775A`), Olive (`#5F6B4E`), Ink (`#1F2326`), Brass (`#B08D57`) on a `#FAF8F4` light canvas with color-filled cards and `#DC2626` red critical buttons, switched `DashboardPage` charts to Recharts, and optimized query fetching across all pages using `AbortController`, `useRef` caches, 300ms search debouncing, and separated static vs dynamic `useEffect` hooks.

### Prompt 39
> ID Title Vendor Department Total Needed By Date ...
> the excel that i download is comming in this format which is wrong and unfilled also change the currency to rupees

### What you got
Switched currency formatting across frontend (`formatCurrency` `en-IN`/`INR` `₹`, form labels, `ui.md`) and exports to Indian Rupees (`₹`). Fixed CSV export (added UTF-8 BOM, `Owner`, `Status`, `Remaining Qty`, and `₹` Total) and added `?format=xlsx` Excel export via `exceljs` with auto-sized column widths, styled headers, and `₹#,##0.00` number formatting so Excel never clips text or shows `#########`.

### Prompt 40
> this is the issue, also the csv file is still showing the same, remove the dead code along side if you change the feature

### What you got
Diagnosed why `.xlsx` failed to open and `.csv` stayed unchanged: the user's running `node server.js` (PID `12936`, started at `11:21 AM`) was serving old code before `exceljs` and the new export endpoints were added, while our live module check confirmed `exportOpenCommitmentsXlsx` emits valid `PK` (`504b0304`, 7071 bytes) `.xlsx` and `exportOpenCommitmentsCsv` emits the updated UTF-8 BOM CSV. Removed dead `raw` option from `frontend/src/api/client.js`.

### Prompt 41
> check the requirements and data needed in the downloadable excel file according to the project readme.md

### What you got
Checked Goal #7 and the scenario in `README.md`: added `Remaining Commitment (INR)` (`SUM((ordered_qty - received_qty) * unit_price)` for partial receipts), `Overdue` (`Yes`/`No`), and dynamic column auto-fit in `exportOpenCommitmentsXlsx` alongside `Vendor`, `Total (INR)`, `Needed By Date`, `Department`, `Owner`, `Status`, and `Remaining Qty`; updated `docs/postman-guide.md`.

### Prompt 42
> recommend me how should i implement this excel/csv download technique and how it is done in established softwrres and firms

### What you got
Explained industry-standard export architecture (server-side full-dataset generation, CSV vs XLSX separation, UTF-8 BOM + formula-injection safety, typed Excel formatting, streaming vs async job queues for scale, and `fetch` + `Blob` JWT downloads).

### Prompt 43
> download the data which is shown on the face. currently the excel a dn csv only download the 4 same fields, i want that if the filter is all then all the data is downloaded in csv and if the filter is overdue then only overdue datarows are downloaded from the backend
> implement the recommended architechture for downloading csv and excel for <10k rows without auth and do not implement 3rd option
> also write in the rule in brief.md to remove the deadcode after a feature change or removal

### What you got
Extracted shared `buildRequisitionFilterClause` so `/api/requisitions/export/open-commitments` exports the exact filtered rows shown on `RequisitionsPage` (while still defaulting to `Ordered` if called with no filters), moved the export route before `requireAuth` for direct `<a href>` downloads without auth, added CSV formula-injection escaping + numeric `Total`/`Currency: INR` in CSV + frozen-header `₹#,##0.00` `.xlsx`, removed dead `blob` code from `client.js`, and added Rule #8 (Dead-Code Cleanup) to `brief.md`.

### Prompt 44
> add label in the graph x and y axis and individual bar graph value must be written just above the bar

### What you got
Added X/Y axis labels and `<LabelList position="top">` value labels above every bar across all 3 Recharts `<BarChart>` graphs in `frontend/src/pages/DashboardPage.jsx`.

### Prompt 45
> the middle bar in by departmament doesnt have an x label like other two have like "operations 43131"

### What you got
Set `interval={0}` across all 3 `<XAxis>` components (and angled `-15°` ticks with `height={48}` on By Department) in `frontend/src/pages/DashboardPage.jsx` so Recharts never auto-skips middle tick labels.

### Prompt 46
> create a user profile icon for both the roles upon click will open the user profile which will show the user details, this will allow us to refrain the explicit mention of requester and approver on the navbar

### What you got
Replaced the explicit role chip and name text on `Navbar.jsx` with a clickable User Profile avatar/icon that opens a Profile popover displaying name, email, role, approval limit (for approvers), member-since date, and Sign Out; updated `frontend/ui.md`.

### Prompt 47
> when i download csv, the owner tab shows Sam Requester break it into role and name

### What you got
Split the `Owner` column in both `exportOpenCommitmentsCsv` and `exportOpenCommitmentsXlsx` (`backend/src/services/requisition.js`) into `Owner Name` (`u.name`) and `Owner Role` (`u.role`), and updated `docs/postman-guide.md`.

### Prompt 48
> some button and role tags have very prominent boundary and border, make them a little soft.

### What you got
Softened borders across `muiTheme.js` (outlined buttons, papers, cards, tables), `StatusBadge.jsx`, `Navbar.jsx`, `RequisitionsPage.jsx`, and `ApprovalsQueuePage.jsx` using subtle translucent `rgba(...)` hairline borders.

### Prompt 49
> thoroughly check the readme requirements of the project and check both logically and by checking the screens on google chrome by running yourself and verify that all the features are built both ui wise and backend logic wise. also check the db schema and check for any discrepencies and issues all according to the current scope of the project.
> after the thorough check up, list the must have features and stretch ideas that i ave implemented with tag as strongly implemented, partially implemented, barely implemented, not implemented at all

### What you got
Audited live PostgreSQL schema (all 13 tables, 72 columns, 9 triggers, 20 FKs, 5 `NUMERIC` columns, 16 `CHECK` constraints, 27 indexes) and Vite/API runtime (`/api/health` 200 via `5173`), attempted Chrome inspection via `browser` subagent (blocked on missing `DevToolsActivePort` remote debugging), documented schema/code discrepancies, and rated all 10 must-have goals and 9 stretch ideas.

### Prompt 50
> add a spinner in the login page and write a imformart text saying that the server may be on sleep due to inactivity in the free tier, please wait or try again in 5 muintes, show this when the spinner icon is being shown

### What you got
Added `<CircularProgress>` spinner inside `LoginPage.jsx` submit buttons and an informative loading banner displaying the free-tier sleep message whenever `busy` is true during sign-in or account creation.

### Prompt 51
> add this spinner in the register page and write a dummy delay of 10 sec for simulation

### What you got
Added a 10-second `setTimeout` simulation delay inside `handleRegister` in `LoginPage.jsx` so the spinner and free-tier sleep notice can be previewed on the Create Account tab.

### Prompt 52
> add the delay in login page aswell

### What you got
Added the 10-second `setTimeout` simulation delay inside `handleLogin` in `LoginPage.jsx` as well.

### Prompt 53
> increase the border radius of the login register card so it looks little rounded

### What you got
Increased `borderRadius` to `1rem` on the `Paper` card in `LoginPage.jsx`.

### Prompt 54
> nice, remove the explicit time delay ive done the testing

### What you got
Removed both 10-second simulation `setTimeout` delays from `handleLogin` and `handleRegister` in `LoginPage.jsx`, keeping the spinner and free-tier sleep message active for real network latency.


### Prompt 55
> i have created the queries in the supabse, now give me sql queries that i will run in the sql eitor which will input lots of demo demo data containning multiple variety
> use only 2 requester and 2 approvers

### What you got
Generated an idempotent PostgreSQL seed SQL script for the Supabase SQL Editor with exactly 2 requesters and 2 approvers (`Password123!`), 4 departments, quarterly budgets, 4 vendors, 10 catalog items, and 14 varied requisitions spanning all 6 statuses, partial/overdue/dismissed/archived cases, receipts, comments, and multi-week received history.

### Prompt 57
> verify that my code is using db url from env only and not using something hardcoded unless it is not defined in env
- Verified `backend/src/db/pool.js` uses `process.env.DATABASE_URL` with no hardcoded fallback; noted that `@` in the password must be URL-encoded as `%40`.

### Prompt 58
> create an env file for the frontend and all the routes must be imported from the env so that when i change the env url, everything changes together
- Created `frontend/.env` and `frontend/.env.example` with `VITE_API_URL`, centralized all backend endpoints in `frontend/src/api/routes.js` (`API_BASE_URL` and `API_ROUTES`), updated `frontend/src/api/client.js`, `frontend/vite.config.js`, `AuthContext.jsx`, and all pages to consume routes exclusively from `API_ROUTES`, and verified with `vite build`.

### Prompt 59
> https://busyinfotech-frontend.vercel.app
> this is the deployed link, populate the submission.md and other md filed
- Populated `SUBMISSION.md` with the GitHub repository link, Vercel live URL (`https://busyinfotech-frontend.vercel.app`), hosting stack, demo credentials, cold-start notes, honest goal checklist (`1–10`), actual time spent, next steps, and reflection; synced `docs/architecture.md`, `docs/plan.md`, `docs/decisions.md`, `docs/schema.md`, `docs/postman-guide.md`, and `frontend/ui.md`.
