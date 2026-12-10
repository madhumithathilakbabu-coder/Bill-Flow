const db = require("../config/db");

module.exports = async (req, res, next) => {
    try {
        const userId = req.user?.id || req.user?.user_id;
        const workspaceId = Number(req.params.workspaceId);

        if (!Number.isInteger(workspaceId) || workspaceId < 1) {
            return res.status(400).json({
                success: false,
                message: "A valid workspace ID is required"
            });
        }

        const [memberships] = await db.query(
            `SELECT wm.id, wm.role_id, r.role_name, r.role_scope,
                    r.workspace_id AS role_workspace_id, r.status AS role_status
             FROM workspace_memberships wm
             INNER JOIN workspaces w ON w.id = wm.workspace_id
             LEFT JOIN roles r ON r.id = wm.role_id
             WHERE wm.workspace_id = ?
               AND wm.user_id = ?
               AND wm.status = 'active'
               AND w.status = 'active'
             LIMIT 1`,
            [workspaceId, userId]
        );

        if (!memberships.length && !req.user?.is_super_admin) {
            return res.status(403).json({
                success: false,
                message: "You do not have access to this workspace"
            });
        }
        if (memberships.length && memberships[0].role_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your workspace role is inactive"
            });
        }

        req.workspaceId = workspaceId;
        req.workspaceRole = memberships[0] || null;
        next();
    } catch (error) {
        console.error("Workspace access check error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to verify workspace access"
        });
    }
};
