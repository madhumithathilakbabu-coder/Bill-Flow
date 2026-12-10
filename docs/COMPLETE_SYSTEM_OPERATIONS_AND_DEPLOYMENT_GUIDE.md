# Dynamic Billing Software

## Complete system, Postman, database, and deployment guide

This guide describes the application as it is currently implemented. The companion Postman collection is [Dynamic-Billing-API.postman_collection.json](./postman/Dynamic-Billing-API.postman_collection.json).

## 1. System overview

The application is a multi-workspace billing platform:

- **Frontend:** React and Vite.
- **API:** Express and Node.js.
- **Database:** MySQL.
- **Authentication:** JWT bearer tokens.
- **Tenant boundary:** Business records are scoped by `workspace_id`; API middleware and controllers check workspace access and, where configured, module permissions.

Platform settings and each workspace's branding are separate. Platform branding is shown before a workspace is selected (login and workspace selection). After selection, the workspace's saved branding is applied to its pages.

## 2. Roles and access

| Role | Scope | Typical access |
|---|---|---|
| Super Admin | Platform | Creates workspaces; manages platform modules, fields, menus, roles, permissions, workflows, global settings, and platform branding. |
| Workspace Admin | One workspace | Manages workspace users, roles, permissions, enabled modules, custom fields, menus, settings, and workspace records. |
| Workspace Member | One or more workspaces | Uses the modules and actions allowed by their workspace role. |

Protected API calls require `Authorization: Bearer <JWT>`. Workspace business routes also receive a `workspaceId` in the URL. Do not treat a frontend-selected workspace ID as authorization; the backend must enforce access.

## 3. Super Admin control center

The Super Admin sidebar contains the following screens:

| Screen | What it does |
|---|---|
| Dashboard | Platform overview and shortcuts into platform administration. |
| Workspaces | Lists workspaces and their status; opens details, updates, and workspace branding. |
| Create Workspace | Creates tenant details, a Workspace Admin role and membership, and initial workspace branding. A new admin receives an invitation when email delivery is configured. |
| Modules | Manages the platform's module catalog and module status. |
| Module Builder | Defines a module's name, key, description, category, icon, and supported operations. |
| Form Builder | Defines the global fields and validation metadata used by configurable modules. |
| Menu Builder | Configures platform-level menu entries and their paths, ordering, visibility, and module links. |
| Roles | Manages platform-scoped roles. |
| Permissions | Defines permission keys and assigns permissions to platform roles. |
| Workflows | Defines workflow metadata, modules, ordered steps, and assigned roles. Configuration does not currently drive invoice approvals; see Known limitations. |
| Platform Branding | Controls platform name, logo, favicon, tagline, colors, and font used before a tenant is selected. |
| Global Settings | Controls supported platform preferences such as currency, timezone, date format, maintenance mode, registration, and notification settings. |

Platform-level APIs are guarded by `verifyToken` and `verifySuperAdmin`, except the public `GET /api/platform-branding` endpoint.

## 4. Workspace lifecycle and navigation

### 4.1 Workspace creation and onboarding

1. A Super Admin creates a workspace with its name, business type, contact details, and optional branding.
2. The API creates the workspace, its initial branding, a system **Workspace Admin** role, and an active membership for the admin contact.
3. If the admin account is new, the API creates an invitation with a 24-hour expiry. The invitee follows the emailed link and sets a password.
4. The user signs in and selects a workspace. The frontend stores the selected workspace context and opens the workspace dashboard.
5. Workspace screens load the workspace branding and use the shared workspace navigation.
6. Workspace Admins configure users, roles, modules, fields, menus, and business settings. Members use only the workspace modules/actions allowed to their role.

If SMTP is not configured, workspace creation can still succeed, but its response may report `invitation_sent: false`; configure and test email before relying on onboarding.

### 4.2 Workspace selection behavior and current issue

The current `GET /api/workspace-selection` implementation returns workspaces with an **active membership for the signed-in user** and an active workspace. The Super Admin Workspaces screen lists platform workspaces independently of that membership query.

Therefore, a Super Admin may see six active workspaces in the control center but only one in the picker if their account has an active membership in only one. The workspace-access middleware permits a Super Admin through some workspace routes, but the picker itself still uses the membership-only query. If the Super Admin must select every workspace from the picker, this behavior needs a deliberate backend change before relying on it in production. Do not manually add membership rows without confirming the intended roles and database constraints.

### 4.3 Workspace admin screens

| Screen | Main purpose |
|---|---|
| Overview | Workspace summary, customer/product/invoice/payment counts, and quick actions. |
| User Management | Lists workspace members, invites users, changes user roles and membership status. |
| Role Management | Creates and manages workspace-scoped roles; system roles are protected. |
| Permission Management | Assigns platform permission IDs to workspace roles. |
| Module Management | Enables or disables platform modules for this workspace. |
| Menu Management | Creates workspace-specific navigation entries, optionally linked to enabled modules. |
| Branding & Appearance | Displays the workspace theme configured by the Super Admin. |
| Custom Fields | Adds or deactivates workspace-specific fields for enabled modules. |
| Workflow Settings | Defines workspace-specific workflow metadata and steps. |
| Invoice Settings | Stores invoice prefix, numbering, due days, terms, notes, logo, and tax display preferences. |
| Billing Settings | Stores currency, tax, payment, reminder, and late-fee preferences. |
| General Settings | Updates workspace contact details and general preferences. |
| Audit Activity | Shows the audit events that are currently captured. |

Workspace settings and administration endpoints generally require an active **Workspace Admin membership**. Use a Workspace Admin account for those Postman requests; a platform Super Admin token is not automatically equivalent to a membership in every controller.

## 5. Business modules

| Module | Typical flow and behavior |
|---|---|
| Customers | Search/filter, create, view, update, and deactivate workspace-scoped customer records. |
| Products & Services | Manage names, SKU, unit, price, tax rate, and active status. |
| Invoices | Create a draft for an active customer, add saved products or custom lines, review totals, then issue. Drafts can be updated. |
| Invoice Details | View totals, line items, balance, and payment history; issue eligible drafts, cancel eligible unpaid invoices, and print/save as PDF. |
| Payments | Record one or more partial payments against an eligible issued invoice. Overpayments are rejected; the invoice becomes paid when its balance reaches zero. |
| Payment Details | View receipt/payment information and print/save as PDF. |
| Reports | Shows workspace totals and date-filtered sales, payment, and outstanding amounts. |
| Notifications | Lists business notifications and supports marking a notification as read. |
| My Profile | Displays account information and supports updating the user's name. |
| Configurable modules | Super Admin defines module metadata and global fields; Workspace Admin enables modules and may add custom fields. Records are stored as JSON in `dynamic_records` and remain workspace-scoped. |

Invoice and payment records are financial history. Use the application's state transitions rather than deleting them directly in SQL.

## 6. End-to-end user flow

```text
Login
  -> JWT issued
  -> GET /api/workspace-selection
  -> select workspace
  -> GET /api/workspace-branding/:workspaceId
  -> workspace dashboard and shared sidebar
  -> customers/products
  -> create draft invoice
  -> issue invoice
  -> record partial/full payments
  -> reports, notifications, and audit history
```

For configurable modules:

```text
Super Admin creates module and global fields
  -> Workspace Admin enables the module
  -> Workspace Admin adds optional tenant fields and menu entries
  -> role permissions are assigned
  -> members create/read/update/archive permitted records
```

## 7. API route map

The full request list and representative JSON bodies are in the Postman collection.

### Authentication

| Method and route | Purpose |
|---|---|
| `POST /api/auth/login` | Sign in and receive a JWT. |
| `POST /api/auth/forgot-password` | Start password-reset OTP verification. The current implementation logs the OTP for development instead of emailing it. |
| `POST /api/auth/verify-otp` | Verify reset OTP. |
| `POST /api/auth/reset-password` | Set a new password after verification. |
| `POST /api/invitations/accept` | Accept an invitation with token and new password. |
| `GET /api/workspace-selection` | List the signed-in user's active workspace memberships. |

### Super Admin

| Route group | Operations |
|---|---|
| `/api/workspaces` | List, create, get, update, and change workspace status. |
| `/api/modules` | List, get, create, update, and change global module status. |
| `/api/modules/:moduleId/fields` | List/create global module fields; field routes also support update and status changes. |
| `/api/menus` | List/create/update/status/delete platform menu entries. |
| `/api/roles` | List/create/update/status/delete platform roles. |
| `/api/permissions` | List/create/update/delete permission definitions; read/update role assignments under `/role/:roleId`. |
| `/api/workflows` | List/get/create/update/status/delete platform workflow definitions. |
| `/api/global-settings` | Read and save allowlisted platform preferences. |
| `/api/platform-branding` | Public GET; Super Admin PUT for platform appearance. |
| `/api/branding/:workspaceId` | Read/update a tenant's workspace branding. |

### Workspace administration and business

| Route group | Operations |
|---|---|
| `/api/workspace-users/:workspaceId` | List/invite/update workspace users and membership status; list workspace roles. |
| `/api/workspace-roles/:workspaceId` | List/create/update workspace roles and change status. |
| `/api/workspace-permissions/:workspaceId/:roleId` | Read/save permission IDs for a workspace role. |
| `/api/workspace-modules/:workspaceId` | List modules and enable/disable them for a workspace. |
| `/api/workspace-menus/:workspaceId` | List menus/modules and create/update workspace menus. |
| `/api/workspace-workflows/:workspaceId` | List/create workspace workflow definitions and change status. |
| `/api/workspace-general-settings/:workspaceId` | Read/save workspace contact and general preferences. |
| `/api/workspace-invoice-settings/:workspaceId` | Read/save invoice preferences. |
| `/api/workspace-billing-settings/:workspaceId` | Read/save billing preferences. |
| `/api/workspace-branding/:workspaceId` | Read tenant branding for the frontend. |
| `/api/workspace-fields/:workspaceId/:moduleId` | List/create workspace custom fields and change their status. |
| `/api/workspace-navigation/:workspaceId` | Get navigation configured for the selected workspace. |
| `/api/business/:workspaceId/...` | Customers, products, invoices, payments, reports, audit logs, notifications, and profile. |
| `/api/dynamic/:workspaceId/modules/...` | List enabled modules and perform permission-checked dynamic record operations. |

## 8. Import and use the Postman collection

The collection is a request template; it does not start the API, connect the database, create a user, or run migrations.

1. Start the backend and confirm `http://localhost:5000/api/health` responds.
2. In Postman choose **Import → Files**, then select `docs/postman/Dynamic-Billing-API.postman_collection.json`.
3. Open the collection's variables and set `baseUrl` to the backend origin, normally `http://localhost:5000`. Do not use the Vite page URL unless you intentionally proxy API calls through it.
4. Run **Authentication and workspace → Login**. This request is configured without bearer auth.
5. Copy the `token` from the login response into the collection's `token` variable (or a private, local Postman environment variable with the same name). Do not share/export a real token.
6. Run **List my workspaces** and set `workspaceId` to a returned ID. With the current membership-only selector, a Super Admin may need to take an ID from **List all workspaces** instead.
7. For platform administration, authenticate with a Super Admin token. For workspace settings and membership-admin APIs, authenticate with a Workspace Admin account that has an active membership in that workspace.
8. Replace the sample IDs with IDs from your own responses. Keep `platformRoleId` (from `/api/roles`) separate from `workspaceRoleId` (from `/api/workspace-roles/:workspaceId`); they belong to different scopes. Set `moduleId` and `moduleKey` to the created platform module's actual values. Choose a unique module key if creating a module.
9. Run requests in dependency order: create workspace/module/role as needed, enable modules, create customers/products, create an invoice, issue it, then record a payment. To onboard an invitee, use **Accept workspace invitation** with the emailed token and matching passwords; it needs no bearer token.
10. Keep test data in a development or staging database. Some requests create or change persistent records.

The collection uses collection-level Bearer authentication with `{{token}}`; Login, password-reset requests, invitation acceptance, and public platform-branding GET are configured without bearer auth. Requests with JSON bodies include `Content-Type: application/json`.

For password-reset testing, run **Request password reset OTP**, obtain the development OTP from the backend log, run **Verify password reset OTP**, then copy the returned `resetToken` into the collection variable and run **Reset password**. The current backend does not email the OTP; do not expose production logs or rely on this flow for production until email delivery is implemented and tested.

Postman shows the live API response after each request. For reference, successful responses include these shapes:

```json
{
  "success": true,
  "message": "Login successful",
  "token": "<JWT>",
  "user": { "id": 1, "name": "Workspace Admin", "email": "admin@example.com", "is_super_admin": 0 }
}
```

```json
{
  "success": true,
  "count": 1,
  "workspaces": [
    {
      "workspace_id": 12,
      "workspace_name": "Example Services",
      "business_type": "IT Services",
      "workspace_status": "active",
      "membership_id": 8,
      "role_name": "Workspace Admin"
    }
  ]
}
```

Creating a workspace returns `success`, `workspace` (`id`, name, and slug), and `admin` (`user_id`, email, role, `invitation_required`, and `invitation_sent`). Recording a payment returns `success`, the created `payment`, and `outstanding_balance`. IDs and counts vary with your database; use the actual response rather than copying these examples.

### Suggested billing smoke test

1. Login as a Workspace Admin.
2. List customers/products and create a test customer/product if needed.
3. Create a draft invoice with `customer_id`, `issue_date`, `due_date`, and an `items` array.
4. Issue the draft using `PATCH /api/business/{{workspaceId}}/invoices/{{invoiceId}}/issue`.
5. Record a payment using `POST /api/business/{{workspaceId}}/payments`.
6. Read invoice details and reports; confirm paid/outstanding totals.

## 9. Database and SQL

The repository includes:

1. [`backend/database/001_business_operations.sql`](../backend/database/001_business_operations.sql) — business customers, products, invoices, invoice items, payments, and notifications.
2. [`backend/database/002_dynamic_modules_audit.sql`](../backend/database/002_dynamic_modules_audit.sql) — dynamic records and audit logs, plus invoice-related schema updates.

The platform's core schema (users, workspaces, memberships, roles, permissions, modules, menus, and settings) must already exist in the target database; these two files are not a complete empty-database bootstrap. Confirm the schema and migration state before running either migration. Back up the database, apply each migration once in order, and do not rerun an ALTER migration blindly.

Use API writes where possible so validation, authorization, transactions, and audit events are applied. Always filter manual data operations by both record ID and workspace ID.

```sql
-- Inspect customers for one tenant
SELECT id, name, email, status
FROM business_customers
WHERE workspace_id = ?;

-- Add local test data only
INSERT INTO business_customers (workspace_id, name, email, phone)
VALUES (?, 'Test Customer', 'test-customer@example.com', '+91 9000000000');

-- Deactivate a customer rather than deleting a referenced record
UPDATE business_customers
SET status = 'inactive'
WHERE id = ? AND workspace_id = ?;
```

Do not hard-delete invoices or payments. Use the invoice cancellation flow when eligible. Do not run broad deletes or SQL that omits `workspace_id`; SQL bypasses application permission checks, notifications, and audit logging.

## 10. Configuration and deployment

### Local development

- Backend: from `backend`, run `npm run dev`; the default port is `5000`.
- Frontend: from `frontend`, run `npm run dev`; Vite proxies `/api` to `http://localhost:5000`.
- The frontend Axios client uses a relative `/api` base path.

### Backend environment

Set these on the backend host; do not commit real values:

| Variable | Purpose |
|---|---|
| `PORT` | API listen port; defaults to `5000`. |
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection. Use a restricted database user. |
| `JWT_SECRET` | Private signing secret; generate a strong production-only value. |
| `FRONTEND_URL` | Public frontend origin used to construct invitation links. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Invitation email delivery. Password-reset OTP email delivery is not currently implemented. |

### Production release checklist

- Provision MySQL and verify the platform's core tables before applying the two repository migrations.
- Back up the database and rehearse migrations on staging first.
- Set production-only DB credentials and a strong `JWT_SECRET`; store secrets in the hosting provider's secret manager.
- Configure and verify SMTP and `FRONTEND_URL` before inviting users. Implement and test password-reset email delivery before relying on password reset.
- Build the frontend with `npm run build`. In production, route frontend requests and `/api` to the correct services; the Vite development proxy is not a production API proxy.
- The Express app currently calls `cors()` without an origin allowlist. Restrict CORS to the actual production frontend before public deployment.
- Serve over HTTPS; configure TLS, reverse proxy limits/timeouts, persistent logs, health monitoring, backups, and a restore procedure.
- Test Super Admin, Workspace Admin, and ordinary-member access separately. Verify cross-workspace isolation and invoice/payment state transitions in staging.
- Backend `npm test` is currently a placeholder that exits with “no test specified”; add/run real backend integration tests before relying on it as a release gate.

### Can this be deployed now?

**A staging deployment is appropriate after environment setup and migration checks. A production launch for real billing data is not recommended yet without the release checklist above.** In particular, resolve or explicitly accept the workspace-picker membership limitation, configure production CORS and email, validate tenant isolation and financial flows, and document a tested database restore plan.

## 11. Known implementation limits

- The workspace selector currently lists active memberships, not every active workspace in the Super Admin catalogue.
- Workflow screens save workflow definitions, but the invoice state machine does not execute arbitrary configured approval steps.
- Dynamic file fields store a URL string; direct file upload/storage is not configured.
- Invoice, receipt, and report print/save-to-PDF is available through the browser; CSV/XLSX export is not implemented.
- Profile editing supports the account name; self-service email/password changes are not part of that screen.
- Password reset currently logs its OTP to the backend console and does not send an email; this must be corrected before production use.
- Audit logging covers selected invoice, payment, and generic-record actions; coverage is not complete for every profile/customer/product edit.

