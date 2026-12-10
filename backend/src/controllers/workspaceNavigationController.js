const db = require("../config/db");

exports.getNavigation = async (req, res) => {
    try {
        const isWorkspaceAdmin = req.user?.is_super_admin || (
            req.workspaceRole?.role_name === "Workspace Admin" &&
            req.workspaceRole?.role_scope === "workspace" &&
            Number(req.workspaceRole?.role_workspace_id) === Number(req.workspaceId)
        );
        const [menus] = await db.query(
            `SELECT m.id, m.menu_name, m.menu_path, m.menu_icon, m.parent_id,
                    module_definition.module_key, module_definition.module_name
             FROM menus m
             LEFT JOIN modules module_definition ON module_definition.id = m.module_id
             LEFT JOIN workspace_module_settings wms
                ON wms.module_id = m.module_id AND wms.workspace_id = m.workspace_id
             WHERE m.workspace_id = ? AND m.status = 'active' AND m.is_visible = 1
               AND (m.module_id IS NULL OR (
                    wms.is_enabled = 1 AND module_definition.status = 'active' AND module_definition.supports_read = 1
                    AND (? = 1 OR EXISTS (
                        SELECT 1 FROM permissions p
                        INNER JOIN role_permissions rp
                            ON rp.permission_id = p.id AND rp.allowed = 1
                        WHERE rp.role_id = ? AND p.module_key = module_definition.module_key AND p.action_name = 'read'
                    ))
               ))
             ORDER BY m.display_order, m.id`,
            [req.workspaceId, isWorkspaceAdmin ? 1 : 0, req.workspaceRole?.role_id || null]
        );
        res.json({ success: true, count: menus.length, menus });
    } catch (error) {
        console.error("Get workspace navigation error:", error);
        res.status(500).json({ success: false, message: "Unable to load workspace navigation" });
    }
};
