# Project Brief — Procurement & Purchase Requisitions

## What Is to Be Built
A web-based **Procurement & Purchase Requisitions** system replacing paper forms and untracked vendor orders. It tracks requests from creation through approval, vendor ordering, and receiving while enforcing server-side role/limit rules, maintaining an immutable timeline, and surfacing open commitments and overdue deliveries.

**Tech Stack:** `React` + `Vite` + `CSS` (Frontend) · `Node.js` + `Express` + `JWT` (Backend) · `PostgreSQL` (Database)

### Core Capabilities (10 Required Goals)
1. **Accounts & Server Auth:** Email/password sign-in with **Requester** and **Approver** roles. Every approver carries an exact decimal approval limit (higher limit = higher approver); all role and limit differences are enforced on the server, never just hidden in the UI.
2. **Requisitions:** Belongs to exactly one requester (owner); includes title, vendor name, department, and needed-by date, editable before submission. Once Ordered, an approver may extend the needed-by date. Archivable/restorable (hidden from default views without destroying line items or history).
3. **Line Items & Server Totals:** Belongs to one requisition with item description, ordered quantity, exact decimal unit price, and received quantity starting at zero; editable/removable until submission and visible when opening a requisition. Total is always server-computed (`sum(ordered_qty × unit_price)`), never client-set.
4. **Lifecycle Enforcement:** *Draft → Submitted → Approved → Ordered → Received*, or *Submitted → Rejected* (with mandatory rejection reason; `Rejected` remains visible and shares `Draft` edit/resubmit capability for its owner). Only the owner submits; only approvers approve/reject Submitted requisitions. Exceeding an approver's limit fails approval and sends it to a higher approver. Approvers move Approved → Ordered and record per-line receipts without exceeding ordered quantity; partial receipt stays Ordered until all lines match ordered quantity. Ordered past needed-by date with any short line counts as overdue while staying Ordered. Any illegal move is rejected by the server with an explanatory message.
5. **Assigned Approvers & Queues:** Many-to-many eligible approvers per requisition; any approver can add or remove another approver's eligibility. Approvers see both the full Submitted queue and a filtered list assigned to them.
6. **Server-Side Finding:** Single list of all viewer-accessible requisitions with server-side search (title, vendor name), filters (status, department, owner, overdue), sorting (needed-by date, total, status), and pagination showing total match count—never load all records into the browser.
7. **Bulk Approval & CSV Export:** Bulk-approve Submitted requisitions in one action; server checks each against the approver's limit, approving those at/below and refusing those above, returning a per-requisition report naming successes and limit failures. Export open commitments (`Ordered`) as CSV with vendor, total, and needed-by date.
8. **Dashboard:** Landing view with headline metrics (awaiting approval, open commitments value, overdue, received this week), breakdowns by status and department, and an 8-week received-per-week chart.
9. **Immutable Timeline:** Append-only history per requisition: creation time, every status change (old/new status, actor, rejection reason), every line receipt, and comments by requester or approver. Cannot be edited or deleted by anyone, including approvers.
10. **Overdue Alerts:** Navigation count badge and alerts list for overdue requisitions. An assigned approver can dismiss an alert for their requisition; it returns if the needed-by date later changes and passes again before receiving completes.

---

## Roles & Duties

| Role | Duties & Permissions |
| :--- | :--- |
| **Requester** | • Sign in with email/password; view only their own requisitions, lines, timelines, and comments.<br>• Create, edit, and add/edit/remove line items on their own Draft or Rejected requisitions, then submit/resubmit them.<br>• Amend and resubmit Rejected requisitions with full Draft capabilities; add comments.<br>• Archive and restore requisitions (hiding from default views without destroying lines or history).<br>• **Cannot** approve, reject, order, or receive any requisition. |
| **Approver** | • Sign in with email/password; carries an exact decimal **approval limit** (higher limit = higher approver).<br>• View all accessible requisitions, the full Submitted queue, and their assigned-to-me queue.<br>• Approve (at/below own limit) or Reject (with mandatory reason, returning to Draft) Submitted requisitions, individually or in bulk.<br>• Add or remove any approver's eligibility on a requisition; add comments.<br>• Move Approved requisitions to **Ordered**, extend needed-by dates on Ordered requisitions, and record line-item receipts up to ordered quantities.<br>• Dismiss overdue alerts for requisitions assigned to them; export open commitments CSV.<br>• **Cannot** create requisitions, edit requisition details/lines (except extending needed-by date once Ordered), or edit/delete timeline entries. |

---

## Initial Stretch Ideas (To Implement Alongside)
1. **Vendor Catalog (#2):** Preferred items and negotiated pricing to streamline line-item entry while preserving exact decimal pricing.
2. **Department Quarterly Budget Tracking (#4):** Track department spend and open commitments against each department's quarterly allocation.
3. **Mobile-Friendly Approval Flow (#8):** Responsive mobile UI optimized for reviewing and approving/rejecting requests on the go.

---

## Documentation & Submission Sync (Update Alongside Build)
Fill these files incrementally as each milestone takes shape—never reconstruct from memory at the end:
- `docs/architecture.md`: Update once system components take shape (moving pieces, runtime locations, one end-to-end request path, and intentional omissions).
- `docs/schema.md`: Update with database evolution (every table/column/type, 1:N vs M:N relations, DB vs app constraints, intentional denormalizations, and 100x scale bottlenecks).
- `docs/plan.md`: Update per build session (session breakdown, build order/rationale, estimated vs actual time, and any scope cuts).
- `docs/decisions.md`: Log real architectural/design trade-offs as made (at least 5 entries with chose/rejected/why, including at least 1 marked `**Later reversed:**`).
- `docs/ai-prompts.md`: Log AI prompts in chronological order grouped by goal (prompt, output, and corrections—including at least 1 flawed output and fix).
- `SUBMISSION.md`: Keep updated with stack choices, goal checklist status, demo credentials for every role, live/repo URLs, host notes (e.g., cold-start sleep), and final reflection.

---

## Rules for AI Agent (Review Before & After Major Execution / Refactoring)
1. **Pre/Post Brief Check:** Re-read `brief.md` before starting and after completing any major feature, phase, or refactor to verify strict alignment with all 10 core goals and the 3 stretch goals.
2. **Server Authority:** Enforce all auth, role restrictions, approval limits, state transitions (with explanatory error messages), line-item totals, and search/filter/pagination on the server—never rely solely on client UI checks.
3. **Data Integrity:** Use exact decimal types for currency/limits, keep timelines strictly append-only, and never lose line items or history on archive.
4. **Incremental Docs Sync:** Update `docs/*.md` and `SUBMISSION.md` alongside code changes, and log user prompts in `docs/ai-prompts.md` in parallel.
5. **No Autonomous Git Actions:** Strictly **never** commit, push, or revert on Git/GitHub automatically unless explicitly instructed by the user.
6. **Secrets & Seed Discipline:** Keep DB URLs, keys, and passwords in environment variables only; seed realistic demo data matching `SUBMISSION.md` credentials.
7. **Concise Docs:** Keep all `.md` updates terse and bulleted to minimize write tokens.
8. **Dead-Code Cleanup:** After any feature change or removal, immediately delete unused imports, helpers, routes, or dead branches.
