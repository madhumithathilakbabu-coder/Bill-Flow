const db = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const workspaceRoutes = require("./routes/workspaceRoutes");
const moduleRoutes = require("./routes/moduleRoutes");
const fieldRoutes = require("./routes/fieldRoutes");
const menuRoutes = require("./routes/menuRoutes");
const roleRoutes = require("./routes/roleRoutes");
const permissionRoutes = require("./routes/permissionRoutes");
const workflowRoutes = require("./routes/workflowRoutes");
const globalSettingsRoutes = require("./routes/globalSettingsRoutes");
const platformBrandingRoutes = require("./routes/platformBrandingRoutes");
const brandingRoutes = require("./routes/brandingRoutes");
const invitationRoutes = require("./routes/invitationRoutes");
const workspaceSelectionRoutes = require("./routes/workspaceSelectionRoutes");
const workspaceBrandingRoutes = require("./routes/workspaceBrandingRoutes");
const workspaceUserRoutes = require("./routes/workspaceUserRoutes");
const workspacePermissionRoutes = require("./routes/workspacePermissionRoutes");const workspaceRoleRoutes = require("./routes/workspaceRoleRoutes");
const workspaceModuleRoutes = require("./routes/workspaceModuleRoutes");
const workspaceMenuRoutes = require("./routes/workspaceMenuRoutes");
const workspaceWorkflowRoutes = require("./routes/workspaceWorkflowRoutes");
const workspaceInvoiceRoutes = require("./routes/workspaceInvoiceRoutes");
const workspaceBillingRoutes = require("./routes/workspaceBillingRoutes");

const workspaceGeneralRoutes = require("./routes/workspaceGeneralRoutes");const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const businessRoutes = require("./routes/businessRoutes");
const dynamicModuleRoutes = require("./routes/dynamicModuleRoutes");
const workspaceFieldRoutes = require("./routes/workspaceFieldRoutes");
const workspaceNavigationRoutes = require("./routes/workspaceNavigationRoutes");

const app = express();

app.use(helmet());
app.use(cors());

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Dynamic Billing Software Backend Running!"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Backend API is working!"
    });
});
app.get("/api/db-check", async (req, res) => {
    try {
        const [result] = await db.query("SELECT 1 AS connected");

        res.json({
            success: true,
            message: "MySQL connected successfully!"
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/modules", moduleRoutes);
app.use("/api/modules/:moduleId/fields", fieldRoutes);
app.use("/api/menus", menuRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/workflows", workflowRoutes);  
app.use("/api/global-settings", globalSettingsRoutes);
app.use("/api/platform-branding", platformBrandingRoutes);
app.use("/api/branding", brandingRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/workspace-selection", workspaceSelectionRoutes);
app.use("/api/workspace-branding", workspaceBrandingRoutes);
app.use("/api/workspace-users", workspaceUserRoutes);
app.use("/api/workspace-roles", workspaceRoleRoutes);
app.use(
    "/api/workspace-permissions",
    workspacePermissionRoutes
);
app.use("/api/workspace-menus", workspaceMenuRoutes);
app.use("/api/workspace-workflows", workspaceWorkflowRoutes);
app.use("/api/workspace-modules", workspaceModuleRoutes);
app.use("/api/workspace-invoice-settings", workspaceInvoiceRoutes);
app.use("/api/workspace-billing-settings", workspaceBillingRoutes);
app.use("/api/workspace-general-settings", workspaceGeneralRoutes);
app.use("/api/workspace-role-management", workspaceRoleRoutes);
app.use("/api/business", businessRoutes);
app.use("/api/dynamic", dynamicModuleRoutes);
app.use("/api/workspace-fields", workspaceFieldRoutes);
app.use("/api/workspace-navigation", workspaceNavigationRoutes);
module.exports = app;