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

exports.getGeneralSettings = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({
                message: "Workspace Admin access required"
            });
        }

        const [workspaceRows] = await db.query(
            `SELECT workspace_name, workspace_slug, business_type,
                    phone, address, admin_contact_name, admin_contact_email
             FROM workspaces
             WHERE id = ?`,
            [workspaceId]
        );

        if (!workspaceRows.length) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        const [settingsRows] = await db.query(
            `SELECT setting_key, setting_value
             FROM workspace_settings
             WHERE workspace_id = ?`,
            [workspaceId]
        );

        const settings = {};

        settingsRows.forEach(row => {
            settings[row.setting_key] = row.setting_value;
        });

        res.json({
            workspace: workspaceRows[0],
            settings
        });

    } catch (error) {
        console.error("Get general settings:", error);
        res.status(500).json({ message: "Failed to load general settings" });
    }
};


exports.saveGeneralSettings = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({
                message: "Workspace Admin access required"
            });
        }

        const {
            workspace_name,
            business_type,
            phone,
            address,
            admin_contact_name,
            admin_contact_email,
            timezone,
            date_format,
            language,
            notification_email,
            enable_notifications
        } = req.body;

        if (!workspace_name || !workspace_name.trim()) {
            return res.status(400).json({
                message: "Workspace name is required"
            });
        }

        if (
            admin_contact_email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(admin_contact_email)
        ) {
            return res.status(400).json({
                message: "Enter a valid admin email address"
            });
        }

        await db.query(
            `UPDATE workspaces
             SET workspace_name = ?,
                 business_type = ?,
                 phone = ?,
                 address = ?,
                 admin_contact_name = ?,
                 admin_contact_email = ?
             WHERE id = ?`,
            [
                workspace_name.trim(),
                business_type || null,
                phone || null,
                address || null,
                admin_contact_name || null,
                admin_contact_email || null,
                workspaceId
            ]
        );

        const settings = {
            timezone,
            date_format,
            language,
            notification_email,
            enable_notifications
        };

        for (const [key, value] of Object.entries(settings)) {
            if (value !== undefined) {
                await db.query(
                    `INSERT INTO workspace_settings
                     (workspace_id, setting_key, setting_value)
                     VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
                    [workspaceId, `general_${key}`, String(value)]
                );
            }
        }

        res.json({
            message: "General settings saved successfully"
        });

    } catch (error) {
        console.error("Save general settings:", error);
        res.status(500).json({
            message: "Failed to save general settings"
        });
    }
};