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

exports.getInvoiceSettings = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({ message: "Workspace Admin access required" });
        }

        const [rows] = await db.query(
            `SELECT setting_key, setting_value
             FROM workspace_settings
             WHERE workspace_id = ?`,
            [workspaceId]
        );

        const settings = {};

        rows.forEach(row => {
            settings[row.setting_key] = row.setting_value;
        });

        res.json(settings);

    } catch (error) {
        console.error("Invoice settings error:", error);
        res.status(500).json({ message: "Failed to load invoice settings" });
    }
};

exports.saveInvoiceSettings = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({ message: "Workspace Admin access required" });
        }

        const allowedKeys = [
            "invoice_prefix",
            "invoice_start_number",
            "invoice_due_days",
            "invoice_terms",
            "invoice_notes",
            "invoice_show_logo",
            "invoice_show_tax"
        ];

        const settings = req.body;

        for (const key of allowedKeys) {
            if (settings[key] !== undefined) {
                await db.query(
                    `INSERT INTO workspace_settings
                     (workspace_id, setting_key, setting_value)
                     VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
                    [workspaceId, key, String(settings[key])]
                );
            }
        }

        res.json({ message: "Invoice settings saved successfully" });

    } catch (error) {
        console.error("Save invoice settings error:", error);
        res.status(500).json({ message: "Failed to save invoice settings" });
    }
};