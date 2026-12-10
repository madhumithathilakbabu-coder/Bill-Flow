const db = require("../config/db");

const allowedSettings = [
    "platform_name",
    "contact_email",
    "support_phone",
    "default_currency",
    "timezone",
    "date_format",
    "maintenance_mode",
    "user_registration",
    "email_notifications",
    "system_notifications"
];

// GET ALL SETTINGS
exports.getSettings = async (req, res) => {
    try {
        const [settings] = await db.query(
            `SELECT setting_key, setting_value
             FROM platform_settings
             WHERE setting_key IN (${allowedSettings.map(() => "?").join(", ")})
             ORDER BY setting_key`,
            allowedSettings
        );

        const formattedSettings = {};

        settings.forEach(setting => {
            formattedSettings[setting.setting_key] = setting.setting_value;
        });

        res.json({
            success: true,
            settings: formattedSettings
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch global settings"
        });
    }
};


// SAVE SETTINGS
exports.saveSettings = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { settings } = req.body;

        if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
            return res.status(400).json({
                success: false,
                message: "Valid settings object is required"
            });
        }

        await connection.beginTransaction();

        for (const [key, value] of Object.entries(settings)) {
            if (!allowedSettings.includes(key)) {
                throw new Error(`Unsupported setting: ${key}`);
            }

            if (typeof value !== "string" && typeof value !== "boolean") {
                throw new Error(`Invalid value for ${key}`);
            }

            await connection.query(
                `INSERT INTO platform_settings (setting_key, setting_value)
                 VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
                [key, String(value)]
            );
        }

        await connection.commit();

        res.json({
            success: true,
            message: "Global settings saved successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error(error);

        res.status(400).json({
            success: false,
            message: error.message || "Failed to save settings"
        });

    } finally {
        connection.release();
    }
};