const db = require("../config/db");

// Check Workspace Admin access
const checkWorkspaceAdmin = async (userId, workspaceId) => {
    const [rows] = await db.query(
        `SELECT wm.id
         FROM workspace_memberships wm
         JOIN roles r ON wm.role_id = r.id
         WHERE wm.user_id = ?
         AND wm.workspace_id = ?
         AND wm.status = 'active'
         AND r.role_name = 'Workspace Admin'
         AND r.role_scope = 'workspace'
         AND r.status = 'active'
         AND r.workspace_id = ?
         LIMIT 1`,
        [userId, workspaceId, workspaceId]
    );

    return rows.length > 0;
};

// GET all modules for workspace
exports.getWorkspaceModules = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id;

        const isAdmin = await checkWorkspaceAdmin(userId, workspaceId);

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        const [modules] = await db.query(
            `SELECT
                m.id AS module_id,
                m.module_key,
                m.module_name,
                m.description,
                m.category,
                m.icon,
                m.status AS global_status,
                COALESCE(wms.is_enabled, 0) AS is_enabled
             FROM modules m
             LEFT JOIN workspace_module_settings wms
                ON m.id = wms.module_id
                AND wms.workspace_id = ?
             WHERE m.status = 'active'
             ORDER BY m.module_name`,
            [workspaceId]
        );

        res.json({
            success: true,
            modules
        });

    } catch (error) {
        console.error("Get workspace modules:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch modules"
        });
    }
};

// UPDATE module status
exports.updateWorkspaceModule = async (req, res) => {
    try {
        const { workspaceId, moduleId } = req.params;
        const { is_enabled } = req.body;
        const userId = req.user.id;

        if (![0, 1, true, false].includes(is_enabled)) {
            return res.status(400).json({
                success: false,
                message: "Invalid module status"
            });
        }

        const isAdmin = await checkWorkspaceAdmin(userId, workspaceId);

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        const [module] = await db.query(
            "SELECT id FROM modules WHERE id = ? AND status = 'active'",
            [moduleId]
        );

        if (!module.length) {
            return res.status(404).json({
                success: false,
                message: "Module is unavailable globally"
            });
        }

        await db.query(
            `INSERT INTO workspace_module_settings
                (workspace_id, module_id, is_enabled)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                is_enabled = VALUES(is_enabled)`,
            [workspaceId, moduleId, is_enabled ? 1 : 0]
        );

        res.json({
            success: true,
            message: "Module setting updated successfully"
        });

    } catch (error) {
        console.error("Update workspace module:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update module setting"
        });
    }
};