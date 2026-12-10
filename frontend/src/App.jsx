import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import VerifyOTP from "./pages/auth/VerifyOTP";
import ResetPassword from "./pages/auth/ResetPassword";

import SuperAdminLayout from "./components/admin/SuperAdminLayout";

import Dashboard from "./pages/super-admin/Dashboard";
import WorkspaceList from "./pages/super-admin/WorkspaceList";
import CreateWorkspace from "./pages/super-admin/CreateWorkspace";
import WorkspaceDetails from "./pages/super-admin/WorkspaceDetails";
import ModuleManagement from "./pages/super-admin/ModuleManagement";
import ModuleBuilder from "./pages/super-admin/ModuleBuilder";
import FormBuilder from "./pages/super-admin/FormBuilder";
import MenuBuilder from "./pages/super-admin/MenuBuilder";
import SuperAdminRoleManagement from "./pages/super-admin/RoleManagement";
import WorkspaceRoleManagement from "./pages/workspace/RoleManagement";
import PermissionManagement from "./pages/super-admin/PermissionManagement";
import WorkflowBuilder from "./pages/super-admin/WorkflowBuilder";
import GlobalSettings from "./pages/super-admin/GlobalSettings";
import WorkspaceSelection from "./pages/workspace/WorkspaceSelection";
import WorkspaceDashboard from "./pages/workspace/WorkspaceDashboard";
import AcceptInvitation from "./pages/auth/AcceptInvitation";
import UserManagement from "./pages/workspace/UserManagement";
import BrandingAppearance from "./pages/workspace/BrandingAppearance";
import WorkspacePermissionManagement from "./pages/workspace/PermissionManagement";
import WorkspaceModuleManagement from "./pages/workspace/ModuleManagement";
import MenuManagement from "./pages/workspace/MenuManagement";
import WorkflowSettings from "./pages/workspace/WorkflowSettings";
import InvoiceSettings from "./pages/workspace/InvoiceSettings";
import BillingSettings from "./pages/workspace/BillingSettings";
import GeneralSettings from "./pages/workspace/GeneralSettings";
import WorkspaceThemeLayout from "./components/workspace/WorkspaceThemeLayout";
import WorkspaceBusinessLayout from "./components/workspace/WorkspaceBusinessLayout";
import BusinessPage from "./pages/workspace/BusinessPage";
import WorkspaceBrandingEditor from "./pages/super-admin/WorkspaceBrandingEditor";
import DynamicModule from "./dynamic/DynamicModule";
import WorkspaceCustomFields from "./pages/workspace/WorkspaceCustomFields";
import AuditLogPage from "./pages/workspace/AuditLogPage";
import PlatformBranding from "./pages/super-admin/PlatformBranding";
import PlatformBrandingProvider from "./components/PlatformBrandingProvider";
function App() {
  return (
    <BrowserRouter>
      <PlatformBrandingProvider>
      <Routes>
        {/* Authentication */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/accept-invitation" element={<AcceptInvitation />} />
        <Route path="/workspace-selection" element={<WorkspaceSelection />} />
        <Route path="/workspace" element={<WorkspaceThemeLayout />}>
          <Route element={<WorkspaceBusinessLayout />}>
            <Route path="dashboard" element={<WorkspaceDashboard />} />
            <Route path="branding" element={<BrandingAppearance />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="roles" element={<WorkspaceRoleManagement />} />
            <Route path="permissions" element={<WorkspacePermissionManagement />} />
            <Route path="modules" element={<WorkspaceModuleManagement />} />
            <Route path="menus" element={<MenuManagement />} />
            <Route path="workflows" element={<WorkflowSettings />} />
            <Route path="invoice-settings" element={<InvoiceSettings />} />
            <Route path="billing-settings" element={<BillingSettings />} />
            <Route path="settings" element={<GeneralSettings />} />
            <Route path="custom-fields" element={<WorkspaceCustomFields />} />
            <Route path="audit-logs" element={<AuditLogPage />} />
            <Route path="modules/:moduleKey" element={<DynamicModule />} />
            <Route path="modules/:moduleKey/new" element={<DynamicModule view="form" />} />
            <Route path="modules/:moduleKey/:recordId/edit" element={<DynamicModule view="form" />} />
            <Route path="customers" element={<BusinessPage section="customers" />} />
            <Route path="customers/new" element={<BusinessPage section="customers" view="form" />} />
            <Route path="customers/:id/edit" element={<BusinessPage section="customers" view="form" />} />
            <Route path="products" element={<BusinessPage section="products" />} />
            <Route path="products/new" element={<BusinessPage section="products" view="form" />} />
            <Route path="products/:id/edit" element={<BusinessPage section="products" view="form" />} />
            <Route path="invoices" element={<BusinessPage section="invoices" />} />
            <Route path="invoices/new" element={<BusinessPage section="invoices" view="form" />} />
            <Route path="invoices/:id/edit" element={<BusinessPage section="invoices" view="form" />} />
            <Route path="invoices/:id" element={<BusinessPage section="invoices" view="details" />} />
            <Route path="payments" element={<BusinessPage section="payments" />} />
            <Route path="payments/new" element={<BusinessPage section="payments" view="form" />} />
            <Route path="payments/:id" element={<BusinessPage section="payments" view="details" />} />
            <Route path="reports" element={<BusinessPage section="reports" />} />
            <Route path="reports/sales" element={<BusinessPage section="reports" report="sales" />} />
            <Route path="reports/payments" element={<BusinessPage section="reports" report="payments" />} />
            <Route path="notifications" element={<BusinessPage section="notifications" />} />
            <Route path="profile" element={<BusinessPage section="profile" />} />
          </Route>
        </Route>
        {/* Super Admin */}
        <Route path="/super-admin" element={<SuperAdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<Dashboard />} />

          <Route path="workspaces" element={<WorkspaceList />} />
          <Route path="workspaces/create" element={<CreateWorkspace />} />
          <Route path="workspaces/:id" element={<WorkspaceDetails />} />
          <Route path="workspaces/:id/branding" element={<WorkspaceBrandingEditor />} />

          <Route path="modules" element={<ModuleManagement />} />
          <Route path="module-builder" element={<ModuleBuilder />} />
          <Route path="form-builder" element={<FormBuilder />} />
          <Route path="menu-builder" element={<MenuBuilder />} />

          <Route path="roles" element={<SuperAdminRoleManagement />} />
          <Route path="permissions" element={<PermissionManagement />} />
          <Route path="workflows" element={<WorkflowBuilder />} />
          
          <Route path="settings" element={<GlobalSettings />} />
          <Route path="platform-branding" element={<PlatformBranding />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </PlatformBrandingProvider>
    </BrowserRouter>
  );
}

export default App;