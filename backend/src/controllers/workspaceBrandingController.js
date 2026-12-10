const db = require("../config/db");

exports.getBranding = async (req, res) => {
    try {
        const workspaceId = Number(req.params.workspaceId);
        const userId = req.user.id || req.user.user_id;
        const [membership] = await db.query(
            `SELECT id FROM workspace_memberships
             WHERE workspace_id = ? AND user_id = ? AND status = 'active'
             LIMIT 1`,
            [workspaceId, userId]
        );

        if (!membership.length && !req.user.is_super_admin) {
            return res.status(403).json({
                success: false,
                message: "You do not have access to this workspace"
            });
        }

        const [rows] = await db.query(
            `SELECT
                w.id AS workspace_id,
                w.workspace_name,
                wb.logo_url,
                wb.primary_color,
                wb.secondary_color,
                wb.accent_color,
                wb.background_color,
                wb.surface_color,
                wb.text_color,
                wb.font_family,
                wb.theme_mode,
                wb.sidebar_style,
                wb.welcome_message,
                wb.border_radius
             FROM workspaces w
             LEFT JOIN workspace_branding wb ON wb.workspace_id = w.id
             WHERE w.id = ? AND w.status = 'active'`,
            [workspaceId]
        );

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found"
            });
        }

        const branding = rows[0];
        res.json({
            success: true,
            branding: {
                ...branding,
                primary_color: branding.primary_color || "#52785A",
                secondary_color: branding.secondary_color || "#35523A",
                accent_color: branding.accent_color || "#E6C969",
                background_color: branding.background_color || "#F1F7F0",
                surface_color: branding.surface_color || "#FBFDF9",
                text_color: branding.text_color || "#17221A",
                font_family: branding.font_family || "Inter",
                theme_mode: branding.theme_mode || "light",
                sidebar_style: branding.sidebar_style || "light",
                border_radius: branding.border_radius || "8px",
                tagline: branding.welcome_message || ""
            }
        });
    } catch (error) {
        console.error("Get workspace branding error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to retrieve workspace branding"
        });
    }
};
