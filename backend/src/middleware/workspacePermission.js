const db = require("../config/db");

module.exports = (moduleKey, action) => async (req, res, next) => {
    try {
        if (req.user?.is_super_admin) return next();

        const role = req.workspaceRole;
        if (moduleKey === "profile" || moduleKey === "notifications") return next();
        if (
            role?.role_name === "Workspace Admin" &&
            role.role_scope === "workspace" &&
            Number(role.role_workspace_id) === Number(req.workspaceId)
        ) {
            return next();
        }

        const [permissions] = await db.query(
            `SELECT p.id
             FROM permissions p
             INNER JOIN role_permissions rp ON rp.permission_id = p.id
             WHERE rp.role_id = ?
               AND rp.allowed = 1
               AND p.module_key = ?
               AND p.action_name = ?
             LIMIT 1`,
            [role?.role_id, moduleKey, action]
        );

        if (!permissions.length) {
            return res.status(403).json({
                success: false,
                message: `Your role does not have ${action} access to ${moduleKey}`
            });
        }
        next();
    } catch (error) {
        console.error("Workspace permission check error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to verify workspace permissions"
        });
    }
};
