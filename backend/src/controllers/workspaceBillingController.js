const db = require("../config/db");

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
         AND r.workspace_id = ?
         AND r.status = 'active'`,
        [userId, workspaceId, workspaceId]
    );

    return rows.length > 0;
};

exports.getBillingSettings = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({ message: "Workspace Admin access required" });
        }

        const [rows] = await db.query(
            `SELECT setting_key, setting_value
             FROM workspace_settings
             WHERE workspace_id = ?
             AND setting_key LIKE 'billing_%'`,
            [workspaceId]
        );

        const settings = {};
        rows.forEach(row => {
            settings[row.setting_key] = row.setting_value;
        });

        res.json(settings);

    } catch (error) {
        console.error("Get billing settings:", error);
        res.status(500).json({ message: "Failed to load billing settings" });
    }
};

exports.saveBillingSettings = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({ message: "Workspace Admin access required" });
        }

        const allowedKeys = [
            "billing_currency",
            "billing_tax_rate",
            "billing_tax_type",
            "billing_payment_method",
            "billing_payment_status",
            "billing_reminder_days",
            "billing_late_fee",
            "billing_enable_tax",
            "billing_enable_reminders"
        ];

        for (const key of allowedKeys) {
            if (req.body[key] !== undefined) {
                await db.query(
                    `INSERT INTO workspace_settings
                     (workspace_id, setting_key, setting_value)
                     VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
                    [workspaceId, key, String(req.body[key])]
                );
            }
        }

        res.json({ message: "Billing settings saved successfully" });

    } catch (error) {
        console.error("Save billing settings:", error);
        res.status(500).json({ message: "Failed to save billing settings" });
    }
};