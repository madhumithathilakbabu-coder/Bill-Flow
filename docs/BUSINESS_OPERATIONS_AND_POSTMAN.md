# Workspace branding and business operations

## What the application does

The platform Super Admin creates a workspace and configures its branding. Workspace branding is stored per `workspace_id` in `workspace_branding`. Once a user selects a workspace and signs in, the frontend requests that workspace's branding and applies its logo, primary/secondary/accent colors, page/surface/text colors, font, navigation style, theme mode, and corner radius across the workspace UI. Different workspaces therefore receive separate themes.

The Super Admin configures branding from **Super Admin → Workspaces → Workspace Details → Configure workspace brand**. Workspace members can view their active branding in **Branding & Appearance**, but cannot change the platform-managed theme. Logo and favicon are supplied as hosted URLs; this implementation does not upload image files.

Business records are tenant-scoped: all business API requests include a workspace ID, a JWT, and an active workspace membership is checked on the server. Invoice and payment writes use database transactions. A payment cannot exceed an invoice's outstanding balance. Reports are calculated from workspace invoices and payments.

## Setup

1. Make sure the existing platform tables are installed, including `users`, `workspaces`, `workspace_memberships`, `roles`, `workspace_settings`, and `workspace_branding`.
2. Select the backend database and run [`backend/database/001_business_operations.sql`](../backend/database/001_business_operations.sql), then [`backend/database/002_dynamic_modules_audit.sql`](../backend/database/002_dynamic_modules_audit.sql), once and in that order. If migration 001 was already installed, run only migration 002.
3. Start the API from `backend` with `npm run dev`, and start the frontend from `frontend` with `npm run dev`.
4. Sign in, select an active workspace, then use Customers / Products / Invoices / Payments / Reports.
5. To set a company's branding, sign in as a Super Admin and use the workspace branding editor. Re-entering the workspace fetches the latest saved theme.

## End-to-end flow

1. **Tenant setup:** Super Admin creates a workspace, sets company details and branding, and invites its Workspace Admin.
2. **Branding:** Workspace selection stores the selected workspace ID locally. The frontend fetches `/api/workspace-branding/:workspaceId`; the backend checks membership and returns the workspace theme. The theme is provided to workspace pages as CSS variables.
3. **Business setup:** Add customers and products/services. Customer email and product SKU are unique within a workspace when supplied.
4. **Billing:** Create an invoice for an active customer, add custom or saved-product line items, and let the API calculate subtotal, tax and total. New invoices start as drafts. Issue the draft before recording a payment.
5. **Collections:** Record one or more partial payments against an issued invoice. The backend updates the paid amount and marks the invoice paid when the balance reaches zero. Invoice/payment activity creates notifications.
6. **Follow-up:** Invoice details show line items, payment history, balance and a print/save-as-PDF action. Reports summarize billed, collected and outstanding amounts. Users can mark notifications read and update their profile name.

## Postman collection setup

Create these environment values:

| Variable | Example |
|---|---|
| `baseUrl` | `http://localhost:5000` |
| `token` | JWT returned by Login |
| `workspaceId` | ID returned by workspace selection |
| `customerId` | ID returned by Create customer |
| `productId` | ID returned by Create product |
| `invoiceId` | ID returned by Create invoice |
| `paymentId` | ID returned by Record payment |
| `notificationId` | ID returned by List notifications |

For all protected requests, set **Authorization → Bearer Token** to `{{token}}` and **Content-Type** to `application/json`. Unless noted, successful reads/updates return HTTP 200 and creations return HTTP 201. Error responses use `{ "success": false, "message": "..." }`.

### Authentication and workspace

**Login** — `POST {{baseUrl}}/api/auth/login`

```json
{ "email": "admin@example.com", "password": "your-password" }
```

Example response:

```json
{
  "success": true,
  "message": "Login successful",
  "token": "<jwt>",
  "user": { "id": 7, "name": "Workspace Admin", "email": "admin@example.com", "is_super_admin": 0 }
}
```

**List my workspaces** — `GET {{baseUrl}}/api/workspace-selection`

Body: none.

Example response:

```json
{
  "success": true,
  "count": 1,
  "workspaces": [
    { "workspace_id": 12, "workspace_name": "Mad House", "business_type": "Construction", "role_name": "Workspace Admin" }
  ]
}
```

**Get active workspace theme** — `GET {{baseUrl}}/api/workspace-branding/{{workspaceId}}`

Body: none. Requires an active member of the workspace (or a Super Admin).

Example response:

```json
{
  "success": true,
  "branding": {
    "workspace_id": 12,
    "workspace_name": "Mad House",
    "logo_url": "https://example.com/mad-house-logo.png",
    "primary_color": "#5B50D6",
    "secondary_color": "#4338CA",
    "accent_color": "#F59E0B",
    "background_color": "#F8FAFC",
    "surface_color": "#FFFFFF",
    "text_color": "#1E293B",
    "font_family": "Inter",
    "theme_mode": "light",
    "sidebar_style": "dark",
    "border_radius": "8px"
  }
}
```

**Get/edit workspace theme (Super Admin only)** — `GET` / `PUT {{baseUrl}}/api/branding/{{workspaceId}}`

GET body: none. PUT body:

```json
{
  "logo_url": "https://example.com/company-logo.png",
  "favicon_url": "https://example.com/favicon.ico",
  "primary_color": "#E85D04",
  "secondary_color": "#233044",
  "accent_color": "#FFB703",
  "background_color": "#F6F7F9",
  "surface_color": "#FFFFFF",
  "text_color": "#182230",
  "font_family": "Inter",
  "theme_mode": "light",
  "sidebar_style": "brand",
  "welcome_message": "Welcome to Mad House",
  "border_radius": "10px"
}
```

Example PUT response:

```json
{ "success": true, "message": "Workspace branding updated successfully" }
```

### Customers

**List/search/filter** — `GET {{baseUrl}}/api/business/{{workspaceId}}/customers?search=acme&status=active`

Body: none. `search` and `status` are optional; status can be `all`, `active`, or `inactive`.

Example response:

```json
{
  "success": true,
  "count": 1,
  "customers": [{ "id": 31, "name": "Asha Patel", "company_name": "Acme Works", "email": "asha@example.com", "phone": "+91 9876543210", "status": "active" }]
}
```

**Create customer** — `POST {{baseUrl}}/api/business/{{workspaceId}}/customers`

```json
{
  "name": "Asha Patel",
  "company_name": "Acme Works",
  "email": "asha@example.com",
  "phone": "+91 9876543210",
  "tax_number": "GSTIN-EXAMPLE",
  "billing_address": "12 Market Road, Pune"
}
```

Example response (201):

```json
{ "success": true, "customer": { "id": 31, "workspace_id": 12, "name": "Asha Patel", "company_name": "Acme Works", "email": "asha@example.com", "status": "active" } }
```

**Get customer** — `GET {{baseUrl}}/api/business/{{workspaceId}}/customers/{{customerId}}`; body: none.

**Edit customer** — `PUT {{baseUrl}}/api/business/{{workspaceId}}/customers/{{customerId}}`

Body uses the same fields as Create customer and may also include `"status": "inactive"`. Example response:

```json
{ "success": true, "customer": { "id": 31, "name": "Asha Patel", "email": "asha@example.com", "status": "active" } }
```

### Products and services

**List/search/filter** — `GET {{baseUrl}}/api/business/{{workspaceId}}/products?search=design&status=active`; body: none.

**Create product/service** — `POST {{baseUrl}}/api/business/{{workspaceId}}/products`

```json
{ "name": "Design consultation", "sku": "CONSULT-01", "description": "One-hour consultation", "unit": "hour", "price": 2500, "tax_rate": 18 }
```

Example response (201):

```json
{ "success": true, "product": { "id": 44, "workspace_id": 12, "name": "Design consultation", "sku": "CONSULT-01", "unit": "hour", "price": "2500.00", "tax_rate": "18.00", "status": "active" } }
```

**Get product** — `GET {{baseUrl}}/api/business/{{workspaceId}}/products/{{productId}}`; body: none.

**Edit product/service** — `PUT {{baseUrl}}/api/business/{{workspaceId}}/products/{{productId}}`

Body uses the same fields as Create product and may include `"status": "inactive"`. Example response:

```json
{ "success": true, "product": { "id": 44, "name": "Design consultation", "price": "2500.00", "status": "active" } }
```

### Invoices

**List/filter invoices** — `GET {{baseUrl}}/api/business/{{workspaceId}}/invoices?status=issued`; body: none. Status values: `all`, `draft`, `pending_approval`, `approved`, `issued`, `partially_paid`, `paid`, `overdue`, `cancelled`, `void`.

**Create draft invoice** — `POST {{baseUrl}}/api/business/{{workspaceId}}/invoices`

```json
{
  "customer_id": 31,
  "due_date": "2026-12-30",
  "notes": "Thank you for your business.",
  "items": [
    { "product_id": 44, "description": "Design consultation", "quantity": 2, "unit_price": 2500, "discount_amount": 250, "tax_rate": 18 },
    { "description": "Project setup", "quantity": 1, "unit_price": 1000, "tax_rate": 0 }
  ]
}
```

Example response (201):

```json
{ "success": true, "invoice": { "id": 52, "workspace_id": 12, "invoice_number": "INV-202612-000052", "customer_id": 31, "status": "draft", "subtotal": "6000.00", "discount_amount": "250.00", "tax_amount": "855.00", "total": "6605.00", "paid_amount": "0.00" } }
```

**Get invoice with items and payments** — `GET {{baseUrl}}/api/business/{{workspaceId}}/invoices/{{invoiceId}}`; body: none.

Example response:

```json
{ "success": true, "invoice": { "id": 52, "invoice_number": "INV-202612-000052", "customer_name": "Asha Patel", "status": "draft", "total": "6605.00", "paid_amount": "0.00", "items": [{ "description": "Design consultation", "quantity": "2.000", "discount_amount": "250.00", "line_total": "5605.00" }], "payments": [] } }
```

**Issue draft invoice** — `PATCH {{baseUrl}}/api/business/{{workspaceId}}/invoices/{{invoiceId}}/issue`

Body: none.

```json
{ "success": true, "message": "Invoice issued successfully" }
```

Use the browser's invoice **Print / save PDF** action to print or save a PDF from the invoice details screen.

### Payments

**List payments** — `GET {{baseUrl}}/api/business/{{workspaceId}}/payments`; body: none.

**Record payment** — `POST {{baseUrl}}/api/business/{{workspaceId}}/payments`

```json
{
  "invoice_id": 52,
  "amount": 2000,
  "payment_method": "upi",
  "payment_date": "2026-12-08",
  "reference_number": "UPI-REF-001",
  "note": "Advance payment"
}
```

Example response (201):

```json
{ "success": true, "payment": { "id": 72, "invoice_id": 52, "amount": "2000.00", "payment_method": "upi", "reference_number": "UPI-REF-001" }, "outstanding_balance": 4605 }
```

Methods: `cash`, `bank_transfer`, `card`, `upi`, `other`. **Payment details** — `GET {{baseUrl}}/api/business/{{workspaceId}}/payments/{{paymentId}}`; body: none.

### Reports, notifications and profile

| Postman request name | Request | Body / query | Success response example |
|---|---|---|---|
| Reports dashboard | `GET /api/business/{{workspaceId}}/reports` | None | `{ "success": true, "summary": { "customers": 1, "products": 1, "invoices": 1, "billed": "6605.00", "collected": "2000.00", "outstanding": "4605.00" }, "monthly": [] }` |
| Sales report | `GET /api/business/{{workspaceId}}/reports/sales?from=2026-12-01&to=2026-12-31` | Optional `from`, `to`; body none | `{ "success": true, "sales": [{ "invoice_number": "INV-202612-000052", "total": "6605.00", "paid_amount": "2000.00" }], "totals": { "billed": 6605, "collected": 2000, "outstanding": 4605 } }` |
| Payment report | `GET /api/business/{{workspaceId}}/reports/payments?from=2026-12-01&to=2026-12-31` | Optional `from`, `to`; body none | `{ "success": true, "payments": [], "total_collected": 2000 }` |
| List notifications | `GET /api/business/{{workspaceId}}/notifications` | None | `{ "success": true, "count": 1, "notifications": [{ "id": 81, "title": "Payment recorded", "message": "A payment was recorded.", "type": "payment", "read_at": null }] }` |
| Mark notification read | `PATCH /api/business/{{workspaceId}}/notifications/{{notificationId}}/read` | None | `{ "success": true, "message": "Notification marked as read" }` |
| Get my profile | `GET /api/business/{{workspaceId}}/profile` | None | `{ "success": true, "profile": { "id": 7, "full_name": "Workspace Admin", "email": "admin@example.com" } }` |
| Update my profile | `PUT /api/business/{{workspaceId}}/profile` | `{ "full_name": "Asha Patel" }` | `{ "success": true, "message": "Profile updated successfully", "profile": { "id": 7, "full_name": "Asha Patel" } }` |

## Frontend entry points

- Workspace brand loading and CSS variables: `frontend/src/components/workspace/WorkspaceThemeLayout.jsx`
- Tenant business navigation: `frontend/src/components/workspace/WorkspaceBusinessLayout.jsx`
- Business lists, forms, invoice/payment details, reports, notifications and profile: `frontend/src/pages/workspace/BusinessPage.jsx`
- Super Admin brand editor: `frontend/src/pages/super-admin/WorkspaceBrandingEditor.jsx`
- API handlers and routes: `backend/src/controllers/businessController.js`, `backend/src/routes/businessRoutes.js`
- Tenant membership authorization: `backend/src/middleware/workspaceAccess.js`

## SRS review and implementation status

| Screen / capability | Status | Notes |
|---|---|---|
| 28 Customer List | Implemented | Search, active/inactive filter, workspace isolation. |
| 29 Customer Create/Edit | Implemented | Email validation and workspace-unique email. Deactivate rather than delete referenced customers. |
| 30 Product/Service List | Implemented | Search, status filter and pricing. |
| 31 Product/Service Create/Edit | Implemented | SKU, unit, price, tax and active/inactive state. |
| 32 Invoice List | Implemented | Search and lifecycle-status filter. |
| 33 Create Invoice | Implemented | Drafts, line items, tax and fixed-amount line discounts. |
| 34 Invoice Details | Implemented | Issue draft, edit draft, cancel unpaid invoice, inspect payment history, browser print/save as PDF. |
| 35 Payment List | Implemented | Workspace-scoped payment records. |
| 36 Record Payment | Implemented | Multiple/partial payments allowed; overpayment and non-issuable invoice statuses rejected. |
| 37 Payment Details | Implemented | Receipt details and browser print/save as PDF. |
| 38 Reports Dashboard | Implemented | Summary and monthly sales/collection visualization. |
| 39 Sales Reports | Implemented | Date-filtered invoice totals and outstanding balances. |
| 40 Payment Reports | Implemented | Date-filtered receipts and collection total. |
| 41 Notifications | Implemented | Business notifications and mark-as-read. |
| 42 My Profile | Partial | Update account name and view email; email/password security changes are outside this screen. |
| Per-workspace branding | Implemented | Super Admin-managed logo URL, colors, font and theme variables. No binary image upload. |
| Configurable module records | Implemented | JSON-backed CRUD, metadata-driven forms/tables, permission checks, archive and tenant scoping for supported field types. |
| Workspace custom fields | Implemented | Workspace Admin can add/deactivate fields for enabled modules. Global fields remain Super Admin-managed. |
| Workspace navigation | Implemented | Active configured menu links are rendered for enabled/readable modules. Routes must be valid `/workspace/...` application paths. |
| Audit activity | Implemented with limited coverage | Logs invoice create/update/issue/cancel, payment creation and generic record create/update/archive. Other profile/customer/product edits are not yet logged. |
| Configured approval workflows | Partial | Workflow configuration screens exist, but the invoice state machine does not yet execute arbitrary configured approval steps. `pending_approval` / `approved` are reserved status values. |
| Export | Partial | Invoice/receipt/report screens use browser print/save-to-PDF; CSV/XLSX export is not implemented. |
| File fields | Partial | Dynamic `file` fields store a URL string; direct upload/storage is not configured. |

### How new features are configured

1. A Super Admin creates or configures a module in **Module Builder**, enables the supported capabilities, and defines global fields in **Form Builder**.
2. A Workspace Admin enables that module for a workspace in **Workspace → Modules**, adds tenant-specific fields in **Custom fields**, and configures menu entries in **Workspace → Menus**.
3. Members see only active modules enabled for their workspace and permitted by their role. Generic record reads/writes additionally verify capability flags and validate values against the active field definitions.
4. Generic records are stored in `dynamic_records.data` as JSON with both `workspace_id` and `module_id`. Built-in accounting entities remain relational in the `business_*` tables.
5. To add genuinely new behavior (for example approval calculations, email delivery, or an external integration), configuration alone is not sufficient; the API/business logic and tests must also be implemented in source.

### Role permissions

Workspace Admins have a workspace-scoped administration bypass. Other members need matching `permissions` and `role_permissions` rows for each module/action. Configure the relevant module keys and actions in Super Admin → Permissions, then assign them under Workspace → Permissions. Typical access:

| Module key | Actions used by the API |
|---|---|
| `customers` | `read`, `create`, `update` |
| `products` | `read`, `create`, `update` |
| `invoices` | `read`, `create`, `update`, `approve`, `archive` |
| `payments` | `read`, `create` |
| `reports` | `read` |
| `notifications` | `read`, `update` (members can only access their own notifications) |
| `profile` | `read`, `update` (members can only access their own profile) |

Custom module endpoints also enforce the module's create/read/update/archive capability flags in addition to the member's role permissions. The migrations in this repository assume the platform's existing permission tables are already installed.

## Additional API requests and examples

Import [`docs/postman/Dynamic-Billing-API.postman_collection.json`](./postman/Dynamic-Billing-API.postman_collection.json) into Postman. Set its `baseUrl`, authenticate with Login, copy the returned token to `token`, and set the IDs after creating the corresponding records. All these requests use Bearer authentication unless the Login request is being run.

### Invoice lifecycle updates

**Edit a draft** — `PUT {{baseUrl}}/api/business/{{workspaceId}}/invoices/{{invoiceId}}`

```json
{
  "customer_id": 31,
  "issue_date": "2026-12-08",
  "due_date": "2026-12-30",
  "notes": "Updated draft",
  "items": [
    { "product_id": 44, "description": "Design consultation", "quantity": 2, "unit_price": 2500, "discount_amount": 250, "tax_rate": 18 }
  ]
}
```

Only a draft can be edited. A line `discount_amount` is a fixed currency amount and cannot exceed `quantity × unit_price`. Tax is calculated on the discounted line amount. A successful response is `{ "success": true, "invoice": { "id": 52, "status": "draft", "discount_amount": "250.00", "total": "..." } }`.

**Cancel an unpaid invoice** — `PATCH {{baseUrl}}/api/business/{{workspaceId}}/invoices/{{invoiceId}}/cancel`; no body. Only an unpaid draft/issued/overdue invoice with no payment history can be cancelled. Response: `{ "success": true, "message": "Invoice cancelled" }`. Cancelling preserves the invoice and its audit history.

### Generic configurable modules

| Request name | Method and URL | Body | Success shape |
|---|---|---|---|
| List enabled modules | `GET /api/dynamic/{{workspaceId}}/modules` | None | `{ "success": true, "count": 1, "modules": [{ "module_name": "Assets", "module_key": "assets" }] }` |
| Get module and field metadata | `GET /api/dynamic/{{workspaceId}}/modules/{{moduleKey}}` | None | `{ "success": true, "module": { "module_key": "assets" }, "fields": [{ "field_key": "name", "field_type": "text" }] }` |
| List/search records | `GET /api/dynamic/{{workspaceId}}/modules/{{moduleKey}}/records?search=warehouse` | None | `{ "success": true, "count": 1, "records": [{ "id": 101, "data": { "name": "Warehouse west" } }] }` |
| Create record | `POST /api/dynamic/{{workspaceId}}/modules/{{moduleKey}}/records` | `{ "data": { "name": "Warehouse west", "location": "Pune", "capacity": 120 } }` | HTTP 201: `{ "success": true, "record": { "id": 101, "module_id": 4, "data": { "name": "Warehouse west", "location": "Pune", "capacity": 120 } } }` |
| Get record | `GET /api/dynamic/{{workspaceId}}/modules/{{moduleKey}}/records/{{recordId}}` | None | `{ "success": true, "record": { "id": 101, "data": { "name": "Warehouse west" } } }` |
| Update record | `PUT /api/dynamic/{{workspaceId}}/modules/{{moduleKey}}/records/{{recordId}}` | `{ "data": { "name": "Warehouse west", "location": "Pune", "capacity": 135 } }` | `{ "success": true, "record": { "id": 101, "data": { "capacity": 135 } } }` |
| Archive record | `PATCH /api/dynamic/{{workspaceId}}/modules/{{moduleKey}}/records/{{recordId}}/archive` | None | `{ "success": true, "message": "Record archived" }` |

The `data` object may contain only active, visible field keys. Required fields, number bounds, text lengths, email/URL formats and selection options are validated. The record limit is 500 per module list request; search is applied to those returned records.

### Workspace custom fields and audit logs

**List module fields** — `GET {{baseUrl}}/api/workspace-fields/{{workspaceId}}/{{moduleId}}` (Workspace Admin; no body). Example:

```json
{
  "success": true,
  "fields": [
    { "id": 15, "field_label": "Site location", "field_key": "site_location", "field_type": "dropdown", "workspace_custom": 1, "options": ["Pune", "Mumbai"], "status": "active" }
  ]
}
```

**Create a workspace field** — `POST {{baseUrl}}/api/workspace-fields/{{workspaceId}}/{{moduleId}}`:

```json
{
  "field_label": "Site location",
  "field_key": "site_location",
  "field_type": "dropdown",
  "placeholder": "Choose a location",
  "is_required": true,
  "is_visible": true,
  "display_order": 10,
  "options": ["Pune", "Mumbai"],
  "validation_rules": {}
}
```

Success response (201): `{ "success": true, "message": "Workspace custom field created", "fieldId": 15 }`. Field keys are unique across global and workspace fields for that module.

**Deactivate/reactivate a workspace field** — `PATCH {{baseUrl}}/api/workspace-fields/{{workspaceId}}/{{moduleId}}/{{fieldId}}/status`; body: `{ "status": "inactive" }` or `{ "status": "active" }`.

**List audit activity** — `GET {{baseUrl}}/api/business/{{workspaceId}}/audit-logs?limit=100`; Workspace Admin only. Response: `{ "success": true, "count": 1, "logs": [{ "actor_user_id": 7, "action": "invoice.issued", "entity_type": "invoice", "entity_id": 52, "summary": {}, "created_at": "..." }] }`.

## Database operations and data safety

Run SQL against the same MySQL database used by the API. Always include a workspace predicate. Prefer the API for writes because API mutations validate permissions, write audit activity where supported, and maintain transactions.

```sql
-- Inspect workspace data
SELECT id, name, email, status
FROM business_customers
WHERE workspace_id = ?;

-- Insert a simple customer for local development only
INSERT INTO business_customers (workspace_id, name, email, phone)
VALUES (?, 'Test Customer', 'test-customer@example.com', '+91 9000000000');

-- Deactivate rather than delete a customer that may be referenced
UPDATE business_customers
SET status = 'inactive'
WHERE id = ? AND workspace_id = ?;

-- Delete an unreferenced test customer only
START TRANSACTION;
DELETE c FROM business_customers c
WHERE c.id = ? AND c.workspace_id = ?
  AND NOT EXISTS (
    SELECT 1 FROM business_invoices i
    WHERE i.customer_id = c.id AND i.workspace_id = c.workspace_id
  );
SELECT ROW_COUNT() AS deleted_rows;
COMMIT;

-- Inspect and archive a generic record. Prefer the archive API for audit logging.
SELECT id, data, archived_at
FROM dynamic_records
WHERE workspace_id = ? AND module_id = ?;

UPDATE dynamic_records
SET archived_at = NOW(), updated_by = ?
WHERE id = ? AND workspace_id = ? AND module_id = ? AND archived_at IS NULL;
```

Do not hard-delete invoices or payments in production. Cancel eligible unpaid invoices through the API. Payments are financial history and must not be deleted to correct a mistake; implement a reversal/credit-note workflow before production use. SQL writes bypass application permissions, notifications and audit logging.

## Error response conventions

| HTTP status | Meaning | Example |
|---|---|---|
| 400 | Invalid input or validation failure | `{ "success": false, "message": "Customer and at least one invoice item are required" }` |
| 401 | Missing/expired JWT | `{ "success": false, "message": "Unauthorized" }` |
| 403 | Not a workspace member or missing role permission | `{ "success": false, "message": "You do not have access to this workspace" }` |
| 404 | Workspace-scoped record/module not found or disabled | `{ "success": false, "message": "Invoice not found" }` |
| 409 | Duplicate key or lifecycle conflict | `{ "success": false, "message": "Only draft invoices can be edited" }` |
| 500 | Unexpected database/server failure | `{ "success": false, "message": "Unable to update draft invoice" }` |
