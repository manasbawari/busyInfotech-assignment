# Postman Testing Guide

- **Base URL:** `http://localhost:3000/api` *(local)* or `https://<your-backend>.onrender.com/api` *(Render deployment)*; frontend reads `VITE_API_URL` via `frontend/src/api/routes.js`.
- **Headers:** `Content-Type: application/json` (for JSON bodies), `Authorization: Bearer <token>` (where JWT is required)
- **Error Responses:** `{ "error": "<message>" }` (`400` validation, `401` invalid/missing JWT, `403` role/limit/immutability, `404` not found, `409` duplicate/stale `version`)

---

## 1. Health & Auth

### 1.1 `GET /api/health`
- **Auth:** None
- **Payload:** None
- **Returns (`200`):**
```json
{ "status": "ok", "database": "connected" }
```

### 1.2 `POST /api/auth/register`
- **Auth:** None
- **Payload:** (`role`: `"requester"` or `"approver"`; `approval_limit` ignored/0 for requesters)
```json
{ "email": "requester@company.com", "password": "password123", "name": "Alex", "role": "requester", "approval_limit": "0.00" }
```
- **Returns (`201`):**
```json
{
  "token": "<jwt>",
  "user": { "id": "<uuid>", "email": "requester@company.com", "name": "Alex", "role": "requester", "approval_limit": "0.00", "created_at": "..." }
}
```

### 1.3 `POST /api/auth/login`
- **Auth:** None
- **Payload:**
```json
{ "email": "requester@company.com", "password": "password123" }
```
- **Returns (`200`):**
```json
{
  "token": "<jwt>",
  "user": { "id": "<uuid>", "email": "requester@company.com", "name": "Alex", "role": "requester", "approval_limit": "0.00" }
}
```

### 1.3 `GET /api/auth/me`
- **Auth:** Bearer JWT (Any role)
- **Payload:** None
- **Returns (`200`):**
```json
{
  "user": { "id": "<uuid>", "email": "requester@company.com", "name": "Alex", "role": "requester", "approval_limit": "0.00", "created_at": "2026-12-07T..." }
}
```

### 1.4 `GET /api/auth/owners`
- **Auth:** Bearer JWT (`approver` only; `403` for `requester`)
- **Payload:** None
- **Returns (`200`):**
```json
{
  "owners": [{ "id": "<uuid>", "name": "Alex", "email": "requester@company.com" }]
}
```

---

## 2. Catalog, Departments & Budgets (`/api/catalog`)

### 2.1 `GET /api/catalog/departments`
- **Auth:** Bearer JWT (Any role)
- **Payload:** None
- **Returns (`200`):**
```json
{ "departments": [{ "id": "<uuid>", "name": "Engineering" }] }
```

### 2.2 `POST /api/catalog/departments`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:**
```json
{ "name": "Engineering" }
```
- **Returns (`201`):**
```json
{ "department": { "id": "<uuid>", "name": "Engineering" } }
```

### 2.3 `GET /api/catalog/vendors`
- **Auth:** Bearer JWT (Any role)
- **Query (optional):** `?activeOnly=true`
- **Returns (`200`):**
```json
{ "vendors": [{ "id": "<uuid>", "name": "Acme Industrial", "is_active": true }] }
```

### 2.4 `POST /api/catalog/vendors`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:**
```json
{ "name": "Acme Industrial" }
```
- **Returns (`201`):**
```json
{ "vendor": { "id": "<uuid>", "name": "Acme Industrial", "is_active": true } }
```

### 2.5 `GET /api/catalog/items`
- **Auth:** Bearer JWT (Any role)
- **Query (optional):** `?vendorId=<uuid>&activeOnly=true`
- **Returns (`200`):**
```json
{
  "items": [{ "id": "<uuid>", "vendor_id": "<uuid>", "vendor_name": "Acme Industrial", "item_description": "Carbide Drill Bit", "negotiated_unit_price": "24.50", "is_active": true }]
}
```

### 2.6 `POST /api/catalog/items`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:**
```json
{ "vendor_id": "<vendor_uuid>", "item_description": "Carbide Drill Bit", "negotiated_unit_price": "24.50" }
```
- **Returns (`201`):**
```json
{
  "item": { "id": "<uuid>", "vendor_id": "<vendor_uuid>", "vendor_name": "Acme Industrial", "item_description": "Carbide Drill Bit", "negotiated_unit_price": "24.50", "is_active": true }
}
```

### 2.7 `PATCH /api/catalog/items/:id/active`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:**
```json
{ "is_active": false }
```
- **Returns (`200`):**
```json
{
  "item": { "id": "<item_uuid>", "vendor_id": "<vendor_uuid>", "item_description": "Carbide Drill Bit", "negotiated_unit_price": "24.50", "is_active": false }
}
```

### 2.8 `GET /api/catalog/budgets`
- **Auth:** Bearer JWT (Any role)
- **Query (optional):** `?quarter=2026-Q4` (defaults to current quarter)
- **Returns (`200`):**
```json
{
  "quarter": "2026-Q4",
  "budgets": [{ "department_id": "<uuid>", "department_name": "Engineering", "fiscal_quarter": "2026-Q4", "allocated_amount": "50000.00", "utilized_amount": "12500.00" }]
}
```

### 2.9 `PUT /api/catalog/budgets`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:**
```json
{ "department_id": "<dept_uuid>", "fiscal_quarter": "2026-Q4", "allocated_amount": "50000.00" }
```
- **Returns (`200`):**
```json
{
  "budget": { "id": "<uuid>", "department_id": "<dept_uuid>", "fiscal_quarter": "2026-Q4", "allocated_amount": "50000.00" }
}
```

---

## 3. Requisitions, Line Items & Comments (`/api/requisitions`)

### 3.1 `GET /api/requisitions`
- **Auth:** Bearer JWT (Any role; `requester` automatically scoped to own)
- **Query (all optional):** `?q=drill&status=Submitted&departmentId=<uuid>&ownerId=<uuid>&overdue=true&assignedToMe=true&archived=false&sortBy=needed_by_date&sortOrder=asc&page=1&limit=20`
- **Returns (`200`):**
```json
{
  "items": [{ "id": "<uuid>", "owner_id": "<uuid>", "owner_name": "Alex", "owner_email": "...", "department_id": "<uuid>", "department_name": "Engineering", "vendor_id": "<uuid>", "vendor_name": "Acme Industrial", "title": "Q4 Tooling", "needed_by_date": "2026-12-20", "status": "Draft", "total_amount": "245.00", "is_archived": false, "is_overdue": false, "version": 2 }],
  "totalCount": 1, "page": 1, "limit": 20, "totalPages": 1
}
```

### 3.2 `POST /api/requisitions`
- **Auth:** Bearer JWT (`requester` only; `403` for `approver`)
- **Payload:** (`lines` optional; provide `vendor_id` or `vendor_name`)
```json
{
  "title": "Q4 Tooling",
  "department_id": "<dept_uuid>",
  "vendor_id": "<vendor_uuid>",
  "needed_by_date": "2026-12-20",
  "lines": [{ "catalog_item_id": "<item_uuid>", "ordered_qty": 10 }]
}
```
- **Returns (`201`):**
```json
{
  "requisition": {
    "id": "<req_uuid>", "status": "Draft", "total_amount": "245.00", "version": 2,
    "lines": [{ "id": "<line_uuid>", "description": "Carbide Drill Bit", "ordered_qty": 10, "unit_price": "24.50", "received_qty": 0 }]
  }
}
```

### 3.3 `GET /api/requisitions/:id`
- **Auth:** Bearer JWT (`requester` owner or any `approver`)
- **Payload:** None
- **Returns (`200`):**
```json
{
  "requisition": {
    "id": "<req_uuid>", "title": "Q4 Tooling", "status": "Ordered", "total_amount": "245.00", "is_overdue": false, "version": 5,
    "lines": [{ "id": "<line_uuid>", "description": "Carbide Drill Bit", "ordered_qty": 10, "unit_price": "24.50", "received_qty": 4 }],
    "eligibleApprovers": [{ "id": "<app_uuid>", "name": "Dana", "email": "...", "approval_limit": "5000.00" }],
    "timeline": [
      { "kind": "created", "timestamp": "...", "actor_name": "Alex", "new_status": "Draft" },
      { "kind": "status_change", "timestamp": "...", "actor_name": "Dana", "old_status": "Submitted", "new_status": "Approved", "reason": null },
      { "kind": "receipt", "timestamp": "...", "actor_name": "Dana", "notes": "Box 1", "lines": [{ "description": "Carbide Drill Bit", "quantity_received": 4 }] },
      { "kind": "comment", "timestamp": "...", "actor_name": "Alex", "body": "Urgent" }
    ]
  }
}
```

### 3.4 `PATCH /api/requisitions/:id`
- **Auth:** Bearer JWT (`requester` owner only; `Draft` or `Rejected` & unarchived only)
- **Payload:** (all fields optional)
```json
{ "title": "Q4 Carbide Tooling", "needed_by_date": "2026-12-25", "version": 2 }
```
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "title": "Q4 Carbide Tooling", "needed_by_date": "2026-12-25", "version": 3 } }
```

### 3.5 `POST /api/requisitions/:id/archive`
- **Auth:** Bearer JWT (`requester` owner only)
- **Payload:** None
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "is_archived": true, "version": 4 } }
```

### 3.6 `POST /api/requisitions/:id/restore`
- **Auth:** Bearer JWT (`requester` owner only)
- **Payload:** None
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "is_archived": false, "version": 5 } }
```

### 3.7 `POST /api/requisitions/:id/lines`
- **Auth:** Bearer JWT (`requester` owner only; `Draft` or `Rejected` & unarchived only)
- **Payload:** (`catalog_item_id` or manual `description` + `unit_price`)
```json
{ "description": "Safety Goggles", "ordered_qty": 5, "unit_price": "15.00" }
```
- **Returns (`201`):**
```json
{
  "line": { "id": "<line_uuid>", "description": "Safety Goggles", "ordered_qty": 5, "unit_price": "15.00", "received_qty": 0 },
  "total_amount": "320.00", "version": 6
}
```

### 3.8 `PATCH /api/requisitions/:id/lines/:lineId`
- **Auth:** Bearer JWT (`requester` owner only; `Draft` or `Rejected` & unarchived only)
- **Payload:**
```json
{ "ordered_qty": 8, "unit_price": "14.00" }
```
- **Returns (`200`):**
```json
{
  "line": { "id": "<line_uuid>", "description": "Safety Goggles", "ordered_qty": 8, "unit_price": "14.00", "received_qty": 0 },
  "total_amount": "357.00", "version": 7
}
```

### 3.9 `DELETE /api/requisitions/:id/lines/:lineId`
- **Auth:** Bearer JWT (`requester` owner only; `Draft` or `Rejected` & unarchived only)
- **Payload:** None
- **Returns (`200`):**
```json
{ "total_amount": "245.00", "version": 8 }
```

### 3.10 `POST /api/requisitions/:id/comments`
- **Auth:** Bearer JWT (`requester` owner or any `approver`)
- **Payload:**
```json
{ "body": "Please prioritize delivery before shutdown." }
```
- **Returns (`201`):**
```json
{ "comment": { "id": "<uuid>", "requisition_id": "<req_uuid>", "author_id": "<uuid>", "author_name": "Alex", "author_role": "requester", "body": "Please prioritize delivery before shutdown.", "created_at": "..." } }
```

### 3.11 `GET /api/requisitions/export/open-commitments`
- **Auth:** None (synchronous `<10k rows` export)
- **Query (optional):** `?scope=filtered&q=&status=&departmentId=&ownerId=&overdue=&archived=&sortBy=&sortOrder=&format=xlsx` (defaults to `Ordered` open commitments if no filters passed; `?format=xlsx` returns `.xlsx`, default returns UTF-8 BOM `.csv`)
- **Returns (`200` `text/csv` attachment `requisitions-export.csv`):**
```csv
ID,Title,Vendor,Department,Owner Name,Owner Role,Status,Overdue,Remaining Qty,Total,Remaining Commitment,Currency,Needed By Date
<uuid>,Q4 Tooling,Acme Industrial,Engineering,Alex,requester,Ordered,No,6,245.00,147.00,INR,2026-12-20
```

---

## 4. Workflow, Approvers & Receipts (`/api/workflow`)

### 4.1 `GET /api/workflow/approvers`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:** None
- **Returns (`200`):**
```json
{ "approvers": [{ "id": "<app_uuid>", "name": "Dana", "email": "approver1@company.com", "approval_limit": "500.00" }] }
```

### 4.2 `POST /api/workflow/:id/approvers`
- **Auth:** Bearer JWT (`approver` only; unarchived requisition)
- **Payload:**
```json
{ "approver_id": "<app_uuid>" }
```
- **Returns (`201`):**
```json
{ "approver": { "id": "<app_uuid>", "role": "approver", "name": "Dana", "email": "approver1@company.com", "approval_limit": "500.00" } }
```

### 4.3 `DELETE /api/workflow/:id/approvers/:approverId`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:** None
- **Returns (`200`):**
```json
{ "removed": true }
```

### 4.4 `POST /api/workflow/:id/submit`
- **Auth:** Bearer JWT (`requester` owner only; `Draft` or `Rejected` with ≥1 line)
- **Payload:**
```json
{ "version": 8 }
```
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "status": "Submitted", "total_amount": "245.00", "version": 10 } }
```

### 4.5 `POST /api/workflow/:id/approve`
- **Auth:** Bearer JWT (Assigned `approver` with `approval_limit >= total_amount`; `Submitted` only)
- **Payload:**
```json
{ "version": 10 }
```
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "status": "Approved", "version": 11 } }
```
- **Failure (`403` over limit):** `{ "error": "Approval failed: total (...) exceeds your limit (...); routed to higher approver ..." }`

### 4.6 `POST /api/workflow/:id/reject`
- **Auth:** Bearer JWT (`approver` only; `Submitted` only)
- **Payload:**
```json
{ "reason": "Unit price exceeds vendor quote", "version": 10 }
```
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "status": "Rejected", "version": 11 } }
```

### 4.7 `POST /api/workflow/bulk-approve`
- **Auth:** Bearer JWT (`approver` only)
- **Payload:**
```json
{ "requisition_ids": ["<req_uuid_1>", "<req_uuid_2>"] }
```
- **Returns (`200`):**
```json
{
  "approved": [{ "id": "<req_uuid_1>", "title": "Q4 Tooling", "total_amount": "245.00" }],
  "refused": [{ "id": "<req_uuid_2>", "title": "CNC Lathe", "total_amount": "8500.00", "reason": "Approval failed: total (8500.00) exceeds your limit (500.00); routed to higher approver ..." }],
  "summary": { "totalRequested": 2, "approvedCount": 1, "refusedCount": 1 }
}
```

### 4.8 `POST /api/workflow/:id/order`
- **Auth:** Bearer JWT (`approver` only; `Approved` only)
- **Payload:**
```json
{ "version": 11 }
```
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "status": "Ordered", "version": 12 } }
```

### 4.9 `PATCH /api/workflow/:id/needed-by-date`
- **Auth:** Bearer JWT (`approver` only; `Ordered` only; `newDate > current`)
- **Payload:**
```json
{ "needed_by_date": "2026-12-30", "version": 12 }
```
- **Returns (`200`):**
```json
{ "requisition": { "id": "<req_uuid>", "needed_by_date": "2026-12-30", "version": 13 } }
```

### 4.10 `POST /api/workflow/:id/receipts`
- **Auth:** Bearer JWT (`approver` only; `Ordered` only; `received_qty + quantity_received <= ordered_qty`)
- **Payload:**
```json
{
  "lines": [{ "requisition_line_id": "<line_uuid>", "quantity_received": 4 }],
  "notes": "Partial shipment box 1",
  "version": 13
}
```
- **Returns (`201`):** (`status` stays `"Ordered"` on partial, becomes `"Received"` once all lines reach `ordered_qty`)
```json
{
  "requisition": { "id": "<req_uuid>", "status": "Ordered", "version": 14 },
  "receipt": { "id": "<receipt_uuid>", "requisition_id": "<req_uuid>", "received_by": "<app_uuid>", "notes": "Partial shipment box 1", "received_at": "..." },
  "lines": [{ "id": "<line_uuid>", "ordered_qty": 10, "received_qty": 4 }]
}
```

---

## 5. Dashboard & Overdue Alerts (`/api/dashboard`)

### 5.1 `GET /api/dashboard`
- **Auth:** Bearer JWT (Any role; `requester` scoped to own)
- **Query (optional):** `?quarter=2026-Q4`
- **Returns (`200`):**
```json
{
  "headline": { "awaitingApproval": 2, "openCommitmentsValue": "4250.00", "overdueCount": 1, "receivedThisWeek": 1 },
  "byStatus": [{ "status": "Draft", "count": 1, "total_amount": "245.00" }],
  "byDepartment": [{ "department_id": "<uuid>", "department_name": "Engineering", "count": 3, "total_amount": "4495.00" }],
  "receivedPerWeek": [{ "week_start": "2026-10-19", "count": 0 }],
  "quarter": "2026-Q4",
  "departmentBudgets": [{ "department_id": "<uuid>", "department_name": "Engineering", "fiscal_quarter": "2026-Q4", "allocated_amount": "50000.00", "utilized_amount": "4250.00" }]
}
```

### 5.2 `GET /api/dashboard/alerts`
- **Auth:** Bearer JWT (Any role; `requester` gets own with `can_dismiss: false`)
- **Payload:** None
- **Returns (`200`):**
```json
{
  "count": 1,
  "alerts": [{ "id": "<req_uuid>", "title": "Q4 Tooling", "vendor_name": "Acme Industrial", "needed_by_date": "2026-12-01", "total_amount": "245.00", "department_name": "Engineering", "owner_name": "Alex", "can_dismiss": true }]
}
```

### 5.3 `POST /api/dashboard/alerts/:id/dismiss`
- **Auth:** Bearer JWT (Assigned `approver` only; requisition must be overdue)
- **Payload:** None
- **Returns (`200`):**
```json
{ "dismissed": true, "requisitionId": "<req_uuid>", "dismissedForNeededBy": "2026-12-01" }
```
