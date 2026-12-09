# Frontend UI Specification (`ui.md`)

## 1. Visual Theme, Component Library, Colors & Styling Rules
- **Component & Icon Libraries:** **Material UI (`@mui/material`)** via a shared `ThemeProvider`, **Recharts (`recharts`)** for Dashboard charts, and **Flaticon** (`@flaticon/flaticon-uicons`, `fi fi-rr-*`) icons across navigation, buttons, KPIs, badges, modals, and timeline events.
- **Design Direction:** Light `#FAF8F4` canvas with Limestone (`#EFE8DD`) color-filled cards, palette-filled KPI cards, and crisp contrast.
- **Color Palette (CSS Variables & MUI Theme):**
  - **Swatches:** `#EFE8DD` (Limestone), `#B8775A` (Clay), `#5F6B4E` (Olive), `#1F2326` (Ink), `#B08D57` (Brass), plus standard `#DC2626` Red for critical operational buttons.
  - **Surfaces & Contrast:** `--bg: #FAF8F4`, `--surface: #EFE8DD`, `--surface-elevated: #FFFFFF`, `--border: #D5CBBD`. Ink (`#1F2326`) used for primary text and navbar (`#EFE8DD` text + `#B08D57` Brass accent).
  - **KPI Card Fills:** Brass (`#B08D57`), Olive (`#5F6B4E`), Red/Clay (`#DC2626` / `#B8775A`), and Ink (`#1F2326`).
  - **Critical Actions:** Standard Red (`#DC2626`) for `Reject`, `Archive`, `Remove`, `Deactivate`, `Dismiss`, and `Logout`.
  - **Status Badges:** `Draft` (`#545B61`/`#FFFFFF`), `Submitted` (`#7D5E29`/`#F4EBDA`), `Approved` (`#3F4932`/`#E3E9DC`), `Rejected` (`#DC2626`/`#FEE2E2`), `Ordered` (`#EFE8DD`/`#1F2326`), `Received` (`#FAF8F4`/`#5F6B4E`), `Overdue` (`#FFFFFF`/`#DC2626`).

## 2. Typography & Spacing Consistency (Root `rem` Scaling)
- **Single Root Font-Size Rule:** Set `html { font-size: 16px; }` in one CSS rule; define **all** CSS and MUI `theme.typography` sizes strictly in `rem` so changing that single field scales the entire document uniformly.
- **Font Family:** `'Inter', system-ui, -apple-system, sans-serif` (`tabular-nums` on prices, limits, totals, quantities, and `YYYY-MM-DD` dates).
- **Scale (`rem`):** `h1` `1.5rem` (`700`) · `h2` `1.125rem` (`600`) · `h3` `0.95rem` (`600`) · Body/Table/Inputs `0.875rem` (`400`/`500`) · Meta/Badges `0.75rem` (`500–600`).
- **Layout:** Max container `77.5rem`, `1rem–1.5rem` page padding, `0.5rem` card radius, `0.375rem` input/button radius.

## 3. Enforced Mobile Responsive Rules (`< 768px`, Stretch #8)
- **Breakpoints:** Mobile `< 768px` · Tablet `768px–1023px` · Desktop `>= 1024px` (MUI `Grid` + `useMediaQuery`).
- **Zero Horizontal Overflow:** `overflow-x: hidden` on root shell; all `< 768px` data tables (`RequisitionsPage`, `ApprovalsQueuePage`, `LineItemsEditor`, `CatalogBudgetsPage`) **must** render as stacked MUI `<Card>` items.
- **Touch Targets & Controls:** Minimum `2.75rem` (`44px`) height on all buttons, checkboxes, selects, and inputs on mobile.
- **Collapsible Filters & Full-Screen Modals:** Secondary filters collapse into an expandable `Filters` drawer/accordion on mobile; `ReceiptModal` and Reject dialogs use MUI `fullScreen` below `768px`.
- **Sticky Mobile Action Bars:** `ApprovalsQueuePage` (`Bulk Approve`) and `RequisitionDetailPage` (`Approve`/`Reject`/`Submit`) pin a sticky bottom action bar (`position: sticky; bottom: 0`) with full-width or 50/50 split buttons on mobile.
- **Responsive Charts:** 8-week bar chart uses `100%` flex width with `MM-DD` labels so `360px` screens never clip.
- **Buttons & Borders:** Primary (`#1F2326`), Secondary (`#B08D57`/`#5F6B4E`), Critical/Danger (`#DC2626`), with soft translucent `rgba(...)` hairline borders on buttons, status tags, and cards.

## 4. Navigation Bar (`Navbar.jsx`) — 3 Visual Clusters
1. **Brand:** `ProcureFlow` (`fi-rr-shopping-bag`) → `/dashboard`.
2. **Workspace Links (Role-Labeled):**
   - **Requester:** `Dashboard` · `My Requisitions` (`/requisitions`) · `Alerts` (`/alerts` + live red badge when `count > 0`) · `Catalog & Budgets` (`/catalog`).
   - **Approver:** `Dashboard` · `Approvals` (`/approvals`) · `All Requisitions` (`/requisitions`) · `Alerts` (`/alerts` + live red badge) · `Catalog & Budgets` (`/catalog`).
3. **User Profile Trigger:** Circular user avatar/profile icon button opening a Profile popover with full name, email, role, approval limit (`₹`, Approver only), member-since date, and Sign Out button (no explicit role chip on the navbar). Collapses to MUI Drawer `< 768px`.

## 5. Role-Segregated Screens & Feature Clumping

### 5.1 Login & Register (`LoginPage` — `/login`)
- Centered `26.25rem` (`420px`) rounded (`1rem` radius) card on `#FAF8F4` canvas with `Sign In` (`POST /api/auth/login`) and `Create Account` tab (`POST /api/auth/register` with `role` + `approval_limit` for demo testing), plus an active loading spinner and free-tier sleep notice while requests wait.

### 5.2 Dashboard (`DashboardPage` — `/dashboard`)
- Consumes `GET /api/dashboard?quarter=YYYY-Q#`.
- **Clump 1 — Actionable KPI Strip (4 Cards):** `Awaiting Approval` (links → `/approvals` for Approver, `/requisitions?status=Submitted` for Requester), `Open Commitments ₹` (links → `/requisitions?status=Ordered`), `Overdue` (links → `/alerts`), `Received This Week` (links → `/requisitions?status=Received`).
- **Clump 2 — Breakdowns & Trend:** `By Status` + `By Department (₹)` + 8-week `Received Per Week` Recharts bar charts with X/Y axis labels, `interval={0}` tick visibility, and values above each bar.
- **Clump 3 — Department Quarterly Budgets (Stretch #4):** Quarter selector + progress cards (`utilized / allocated`, warning at `>= 85%`, danger `> 100%`).
- **Role Scope:** **Requester** sees own requisition KPIs/charts + department budget headroom; **Approver** sees company-wide totals.

### 5.3 Requisitions List (`RequisitionsPage` — `/requisitions`)
- Consumes `GET /api/requisitions` (100% server-side `q`, `status`, `departmentId`, `ownerId`, `overdue`, `assignedToMe`, `archived`, `sortBy`, `sortOrder`, `page`, `limit`).
- **Clump 1 — Role Action Header:** **Requester** gets `+ New Requisition` (`fi-rr-plus`); both roles get filtered `Export CSV` + `Export Excel (.xlsx)` (`fi-rr-download`, `API_ROUTES.requisitions.exportOpenCommitments`).
- **Clump 2 — Search & Status Quick-Filter Strip:** Instant search (`title`/`vendor`) + status filter chips (`All`, `Draft`, `Rejected`, `Submitted`, `Approved`, `Ordered`, `Received`), plus collapsible `More Filters` (`Department`, `Owner` via `GET /api/auth/owners` *[Approver only]*, `Overdue Only`, `Archived`, `Sort By`).
- **Clump 3 — Results & Pagination:** Rows/mobile cards showing `Title`, `Vendor · Department`, `Needed-By` (highlighted red if `is_overdue`), `Status` pill, `Total`, plus inline `Archive`/`Restore` (Requester only) and server `totalCount` pagination.

### 5.4 Requisition Detail (`RequisitionDetailPage` — `/requisitions/new`, `/requisitions/:id`)
Organized into **4 distinct functional zones** (Desktop `8:4` grid; Mobile single-column stack):
- **Zone A — Header & Primary Actions:** Title, Status + `Overdue`/`Archived` pills, server `total_amount` (`tabular-nums`), `needed_by_date`. If `status === 'Rejected'`, shows a prominent red rejection banner with the latest `reason` from `timeline` above the editable fields. Role-scoped buttons:
  - **Requester (Owner):** `Save` (`Draft`/`Rejected`), `Submit`/`Resubmit` (`POST /workflow/:id/submit`), `Archive`/`Restore`.
  - **Approver:** `Approve`/`Reject` (mandatory reason dialog) on `Submitted`, `Mark Ordered` on `Approved`, `Record Receipt` + `Extend Needed-By Date` on `Ordered`.
- **Zone B — Metadata & Line Items Card (`LineItemsEditor`):** Department (`GET /api/catalog/departments`), Vendor picker (`GET /api/catalog/vendors`) **or** free-text `vendor_name` toggle, and lines table (`Description`, `Ordered Qty`, `Unit Price`, `Received Qty` progress, client row subtotal `ordered_qty × unit_price` in cents; server `total_amount` authoritative).
  - **Requester (`Draft` or `Rejected`):** Full add/edit/delete lines + active catalog item picker (`GET /api/catalog/items?activeOnly=true`, Stretch #2).
  - **Approver / `Submitted+`:** Strictly read-only lines.
- **Zone C — Governance & Eligible Approvers Card:** `eligibleApprovers` chips + `Limit Fit` indicator for signed-in Approver (`Within your ₹X limit` vs `Exceeds limit — requires higher approver`). **Approver** can add/remove approvers (`GET /workflow/approvers`, `POST/DELETE /workflow/:id/approvers`); **Requester** sees assigned approvers read-only.
- **Zone D — Immutable Audit Timeline (`TimelinePanel`):** Read-only chronological feed with filter tabs (`All` | `Status` | `Receipts` | `Comments`), Flaticon event icons, and `POST /api/requisitions/:id/comments` box (Owner & Approvers). Sends `version` on mutations and prompts reload on `409 Conflict`.

### 5.5 Approvals Queue (`ApprovalsQueuePage` — `/approvals`, Approver Only)
- **Clump 1 — Queue Tabs & Triage Badges:** `All Submitted` (`?status=Submitted`) vs `Assigned to Me` (`?status=Submitted&assignedToMe=true`). Cross-references assigned IDs so every row/card displays instant triage pills: **`Within Limit`** (`total <= approval_limit`) vs **`Over Limit`** (`total > approval_limit`), and **`Assigned`** vs **`Unassigned`** (with 1-click `Assign to Me`).
- **Clump 2 — Mobile-First Cards & Sticky Bulk Bar (Stretch #8):** Multi-select checkboxes + per-item `Approve` / `Reject` buttons; sticky `Bulk Approve (N)` bar (`POST /workflow/bulk-approve`) renders a dismissible top report banner naming `approved` vs `refused` items and exact refusal reasons.

### 5.6 Overdue Alerts (`AlertsPage` — `/alerts`)
- Consumes `GET /api/dashboard/alerts`.
- **Approver:** Displays overdue `Ordered` requisitions (`title`, `vendor`, `department`, `needed_by_date`, `total_amount`, `owner_name`) with `Dismiss` button (`POST /dashboard/alerts/:id/dismiss`) when `can_dismiss === true`, refreshing Navbar badge count immediately (and noting alert reappears if `needed_by_date` is extended and passes again).
- **Requester:** Read-only list of own overdue orders (`can_dismiss: false`) with link to inspect detail/timeline.

### 5.7 Catalog & Budgets (`CatalogBudgetsPage` — `/catalog`)
Clumped into **2 cleanly separated domain tabs** (Requester: read-only; Approver: full management):
- **Tab 1 — `Vendor Catalog` (Stretch #2):** Vendor filter/list + `+ Add Vendor` paired with `Negotiated Items` (`item_description`, `negotiated_unit_price`, active/inactive toggle via `PATCH /catalog/items/:id/active`, `+ Add Item`).
- **Tab 2 — `Quarterly Budgets & Departments` (Stretch #4):** Quarter selector (`2026-Q4`) + `+ Add Department` paired with Department Budget cards (`allocated`, `utilized`, `remaining`, utilization progress bar, and Approver `Set Allocation` via `PUT /catalog/budgets`).
