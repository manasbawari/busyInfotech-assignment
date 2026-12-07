# Frontend UI Specification (`ui.md`)

## 1. Visual Theme, Component Library, Colors & Styling Rules
- **Component & Icon Libraries:** **Material UI (`@mui/material`)** via a shared `ThemeProvider` + **Flaticon** (`@flaticon/flaticon-uicons`) icons across navigation, tables, forms, modals, and cards.
- **Design Direction:** Clean sage-and-charcoal procurement UI—crisp tabular hierarchy, `1px solid` borders, zero clutter.
- **Color Palette (CSS Variables & MUI Theme):**
  - **Swatches:** `#F0F4E1` (cream-ivory), `#E0E4D7` (warm sage-stone), `#C4D6C1` (light sage), `#B2C8B4` (medium sage), `#A1B2A8` (muted slate-sage), `#111613` (charcoal black).
  - **Surfaces & Borders:** `--bg: #F0F4E1`, `--surface: #FFFFFF`, `--surface-muted: #E0E4D7`, `--sage-light: #C4D6C1`, `--sage-mid: #B2C8B4`, `--border: #A1B2A8`.
  - **Text & Actions:** `--black: #111613`, `--text-muted: #424B45`, `--primary: #111613` (`#F0F4E1` text), `--danger: #B91C1C`, `--success: #047857`, `--warning: #B45309`.
  - **Status Badges:** `Draft` (`#424B45`/`#E0E4D7`), `Submitted` (`#B45309`/`#FEF3C7`), `Approved` (`#047857`/`#C4D6C1`), `Rejected` (`#B91C1C`/`#FEE2E2`), `Ordered` (`#111613`/`#B2C8B4`), `Received` (`#0F766E`/`#CCFBF1`), `Overdue` (`#DC2626`/`#FEE2E2` + solid border).

## 2. Typography & Spacing Consistency (Root `rem` Scaling)
- **Single Root Font-Size Rule:** Set `html { font-size: 16px; }` in one CSS rule; define **all** CSS and MUI `theme.typography` sizes strictly in `rem` so changing that single field scales the entire app uniformly.
- **Font Family:** `'Inter', system-ui, -apple-system, sans-serif` (`tabular-nums` on prices, limits, totals, quantities, and `YYYY-MM-DD` dates).
- **Scale (`rem`):** `h1` `1.5rem` (`700`) · `h2` `1.125rem` (`600`) · `h3` `0.95rem` (`600`) · Body/Table/Inputs `0.875rem` (`400`/`500`) · Meta/Badges `0.75rem` (`500–600`).
- **Layout:** Max container `77.5rem`, `1rem–1.5rem` page padding, `0.5rem` card radius, `0.375rem` input/button radius.

## 3. Enforced Mobile Responsive Rules (`< 768px`, Stretch #8)
- **Breakpoints:** Mobile `< 768px` · Tablet `768px–1023px` · Desktop `>= 1024px` (use MUI `Grid` / `useMediaQuery`).
- **Zero Horizontal Overflow:** `overflow-x: hidden` on root shell; every `< 768px` table (`RequisitionsPage`, `ApprovalsQueuePage`, `LineItemsEditor`, `CatalogBudgetsPage`) **must** render as stacked MUI `<Card>` items instead of wide scrolling tables.
- **Touch Targets & Controls:** Minimum `2.75rem` (`44px`) height on all buttons, checkboxes, selects, and inputs on mobile.
- **Collapsible Filters & Full-Screen Modals:** Search/filter bars collapse into an expandable `Filters` panel on mobile; `ReceiptModal` and Reject dialogs use MUI `fullScreen` below `768px`.
- **Sticky Mobile Action Bars:** `ApprovalsQueuePage` (`Bulk Approve`) and `RequisitionDetailPage` (`Approve`/`Reject`/`Submit`) pin a sticky bottom action bar (`position: sticky; bottom: 0`) with full-width or 50/50 split buttons on mobile.
- **Responsive Charts:** Dashboard 8-week bar chart uses `100%` flex width with compact `MM-DD` labels so `360px` screens never clip.
- **Buttons:** Primary (`--black`), Secondary (`#E0E4D7`/`#C4D6C1` + `--border`), Danger (`--danger`).

## 4. Navigation Bar (`Navbar.jsx`)
- **Desktop Bar / Mobile `< 768px` Drawer:** Brand `ProcureFlow` (`/dashboard`) · `Dashboard` (`/dashboard`) · `Requisitions` (`/requisitions`) · `Alerts` (`/alerts`, live red badge from `GET /api/dashboard/alerts` `count > 0`, refreshed after dismissals/date edits/receipts) · `Catalog & Budgets` (`/catalog`) · `Approvals` (`/approvals`, **Approver only**).
- **User Area:** Name, role pill (`Requester` or `Approver · Limit $X`), `Logout`.

## 5. Pages, Sub-Pages, Role Behavior & API Alignment

### 5.1 Login & Register (`LoginPage` — `/login`)
- Centered `26.25rem` (`420px`) MUI card with Sign In (`POST /api/auth/login`) and Register tab (`POST /api/auth/register` with role & approval limit for demo accounts).

### 5.2 Dashboard (`DashboardPage` — `/dashboard`)
- Consumes `GET /api/dashboard?quarter=YYYY-Q#`.
- Renders 4 KPI cards (`awaitingApproval`, `openCommitmentsValue`, `overdueCount`, `receivedThisWeek`), `byStatus` & `byDepartment` breakdowns, CSS 8-week bar chart (`receivedPerWeek`), and `departmentBudgets` progress bars (Stretch #4).
- **Roles:** **Requester** sees own requisition metrics + department budget utilization; **Approver** sees company-wide metrics.

### 5.3 Requisitions List (`RequisitionsPage` — `/requisitions`)
- Consumes `GET /api/requisitions` (100% server-side search `q`, `status`, `departmentId`, `ownerId`, `overdue`, `assignedToMe`, `archived`, `sortBy`, `sortOrder`, `page`, `limit`).
- **API Alignment Notes:**
  - `ownerId` dropdown populated via `GET /api/auth/owners` (**Approver only**).
  - `status=Rejected` natively returns requisitions in `Rejected` status (editable/resubmittable like `Draft`).
- **Roles:** **Requester** sees own rows, `+ New Requisition`, and row `Archive`/`Restore`; **Approver** sees all accessible rows, Owner filter, and `Export Open Commitments CSV` (`GET /api/requisitions/export/open-commitments`).

### 5.4 Create / Detail Requisition (`RequisitionDetailPage` — `/requisitions/new`, `/requisitions/:id`)
- Consumes `GET /api/requisitions/:id`, sending `requisition.version` on mutations (handling `409 Conflict` with a reload prompt).
- **Header & Vendor:** Title, Department (`GET /api/catalog/departments`), Vendor picker (`GET /api/catalog/vendors`) **or** free-text `vendor_name` toggle, `needed_by_date` (`YYYY-MM-DD`), Status/Overdue badges, server `total_amount`. When `status === 'Rejected'`, displays a rejection banner with the latest `reason` from `timeline` above the editable form.
- **Line Items (`LineItemsEditor`):** Renders `description`, `ordered_qty`, `unit_price`, `received_qty`, and client-multiplied row subtotal (`ordered_qty × unit_price` in cents; server `total_amount` is authoritative).
  - **Requester (`Draft` or `Rejected`):** Add/Edit/Delete lines (`POST/PATCH/DELETE /api/requisitions/:id/lines...`), optional catalog item picker (`GET /api/catalog/items?activeOnly=true`, Stretch #2).
  - **Approver / Submitted+:** Strictly read-only lines.
- **Role Action Bar:**
  - **Requester (Owner):** Save edits (`PATCH` on `Draft`/`Rejected`), `Submit`/`Resubmit` (`POST /workflow/:id/submit`), `Archive`/`Restore`.
  - **Approver:** Eligible Approvers panel (`GET /workflow/approvers`, `POST/DELETE /workflow/:id/approvers`), `Approve`/`Reject` (mandatory reason) on `Submitted`, `Mark Ordered` on `Approved`, `Extend Needed-By Date` & `Record Receipt` (`ReceiptModal`) on `Ordered`.
- **Immutable Timeline (`TimelinePanel`):** Read-only feed (`created`, `status_change`, `receipt`, `comment`) + `POST /api/requisitions/:id/comments` box.

### 5.5 Approvals Queue (`ApprovalsQueuePage` — `/approvals`, Approver Only)
- Tabs: `All Submitted` (`?status=Submitted`) and `Assigned to Me` (`?status=Submitted&assignedToMe=true`).
- Cross-references `assignedToMe` IDs so `All Submitted` shows an `Assign to Me` button (`POST /workflow/:id/approvers`) for unassigned items (since backend requires assignment before approval).
- Desktop table / mobile cards (`Stretch #8`) with multi-select checkboxes and sticky `Bulk Approve` bar (`POST /workflow/bulk-approve`) displaying per-item `approved` vs `refused` limit/assignment reasons.

### 5.6 Overdue Alerts (`AlertsPage` — `/alerts`)
- Consumes `GET /api/dashboard/alerts`.
- **Approver:** Shows `Dismiss` button (`POST /dashboard/alerts/:id/dismiss`) when `can_dismiss === true`; refreshes Navbar badge count on dismiss.
- **Requester:** Read-only list of own overdue orders (`can_dismiss: false`).

### 5.7 Catalog & Budgets (`CatalogBudgetsPage` — `/catalog`)
- Sub-tabs: `Vendor Catalog` (Stretch #2: `GET/POST /catalog/vendors`, `GET/POST /catalog/items`, `PATCH /catalog/items/:id/active`, `GET/POST /catalog/departments`) and `Department Budgets` (Stretch #4: `GET /catalog/budgets?quarter=...`, `PUT /catalog/budgets`).
- **Roles:** **Requester** read-only; **Approver** full create/toggle/budget-update controls.
