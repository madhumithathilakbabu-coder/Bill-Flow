const db = require("../config/db");

// GET LOGGED-IN USER'S ACTIVE WORKSPACES
exports.getMyWorkspaces = async (req, res) => {
    try {
        const userId = req.user.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "User authentication required"
            });
        }

        const [workspaces] = await db.query(
            `SELECT
                w.id AS workspace_id,
                w.workspace_name,
                w.business_type,
                w.status AS workspace_status,
                wm.id AS membership_id,
                r.role_name
            FROM workspace_memberships wm
            INNER JOIN workspaces w
                ON wm.workspace_id = w.id
            LEFT JOIN roles r
                ON wm.role_id = r.id
            WHERE wm.user_id = ?
                AND wm.status = 'active'
                AND w.status = 'active'
            ORDER BY w.workspace_name ASC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: workspaces.length > 0
                ? "Workspaces retrieved successfully"
                : "You do not belong to any active workspace",
            count: workspaces.length,
            workspaces: workspaces
        });

    } catch (error) {
        console.error("Workspace selection error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve workspaces"
        });
    }
};