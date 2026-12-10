const db = require("../config/db");

const DEFAULT_BRANDING = {
    platform_name: "BillFlow",
    logo_url: "",
    favicon_url: "",
    tagline: "Simplify your business. Amplify your growth.",
    description: "Manage invoices, customers, payments and business operations — all from one intelligent billing platform.",
    primary_color: "#52785A",
    secondary_color: "#35523A",
    accent_color: "#E6C969",
    background_color: "#F1F7F0",
    surface_color: "#FBFDF9",
    text_color: "#17221A",
    font_family: "Inter"
};

const settingKeys = {
    platform_name: "platform_name",
    logo_url: "platform_logo_url",
    favicon_url: "platform_favicon_url",
    tagline: "platform_tagline",
    description: "platform_description",
    primary_color: "platform_primary_color",
    secondary_color: "platform_secondary_color",
    accent_color: "platform_accent_color",
    background_color: "platform_background_color",
    surface_color: "platform_surface_color",
    text_color: "platform_text_color",
    font_family: "platform_font_family"
};

const colorFields = [
    "primary_color",
    "secondary_color",
    "accent_color",
    "background_color",
    "surface_color",
    "text_color"
];

const allowedFonts = ["Inter", "Roboto", "Arial", "Poppins", "Open Sans"];

function isValidImageUrl(value) {
    if (!value) return true;
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
        return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}

exports.getPlatformBranding = async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT setting_key, setting_value FROM platform_settings WHERE setting_key IN (?)",
            [Object.values(settingKeys)]
        );
        const saved = new Map(rows.map(({ setting_key, setting_value }) => [setting_key, setting_value]));
        const branding = { ...DEFAULT_BRANDING };

        for (const [field, key] of Object.entries(settingKeys)) {
            if (saved.has(key)) branding[field] = saved.get(key);
        }

        res.json({ success: true, branding });
    } catch (error) {
        console.error("Get platform branding error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch platform branding"
        });
    }
};

exports.updatePlatformBranding = async (req, res) => {
    let connection;

    try {
        const { branding } = req.body;
        if (!branding || typeof branding !== "object" || Array.isArray(branding)) {
            return res.status(400).json({
                success: false,
                message: "A platform branding object is required"
            });
        }

        const values = { ...DEFAULT_BRANDING, ...branding };
        values.platform_name = typeof values.platform_name === "string" ? values.platform_name.trim() : "";
        values.logo_url = typeof values.logo_url === "string" ? values.logo_url.trim() : "";
        values.favicon_url = typeof values.favicon_url === "string" ? values.favicon_url.trim() : "";
        values.tagline = typeof values.tagline === "string" ? values.tagline.trim() : "";
        values.description = typeof values.description === "string" ? values.description.trim() : "";

        if (!values.platform_name || values.platform_name.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Platform name is required and must be 80 characters or fewer"
            });
        }
        if (values.tagline.length > 140 || values.description.length > 260) {
            return res.status(400).json({
                success: false,
                message: "Tagline or description exceeds the maximum length"
            });
        }
        if (!isValidImageUrl(values.logo_url) || !isValidImageUrl(values.favicon_url)) {
            return res.status(400).json({
                success: false,
                message: "Logo and favicon must use an HTTP, HTTPS, or site-relative URL"
            });
        }

        const hexColor = /^#[0-9A-Fa-f]{6}$/;
        for (const field of colorFields) {
            if (typeof values[field] !== "string" || !hexColor.test(values[field])) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid ${field.replace("_", " ")}. Use a six-digit hexadecimal color.`
                });
            }
        }
        if (!allowedFonts.includes(values.font_family)) {
            return res.status(400).json({
                success: false,
                message: "Unsupported platform font"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        for (const [field, key] of Object.entries(settingKeys)) {
            await connection.query(
                `INSERT INTO platform_settings (setting_key, setting_value)
                 VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
                [key, values[field]]
            );
        }

        await connection.commit();
        res.json({
            success: true,
            message: "Platform branding saved successfully",
            branding: values
        });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Update platform branding error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to save platform branding"
        });
    } finally {
        if (connection) connection.release();
    }
};
