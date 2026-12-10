const db = require("../config/db");

// GET branding for a workspace
exports.getWorkspaceBranding = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const [rows] = await db.query(
            `SELECT * FROM workspace_branding WHERE workspace_id = ?`,
            [workspaceId]
        );

        if (rows.length === 0) {
            return res.json({
                success: true,
                message: "Default branding applied",
                branding: {
                    workspace_id: Number(workspaceId),
                    primary_color: "#52785A",
                    secondary_color: "#35523A",
                    accent_color: "#E6C969",
                    background_color: "#F1F7F0",
                    surface_color: "#FBFDF9",
                    text_color: "#17221A",
                    font_family: "Inter",
                    theme_mode: "light",
                    sidebar_style: "light",
                    border_radius: "8px"
                }
            });
        }

        res.json({
            success: true,
            branding: rows[0]
        });

    } catch (error) {
        console.error("Get branding error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch branding"
        });
    }
};


// UPDATE branding for a workspace
exports.updateWorkspaceBranding = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const {
            logo_url,
            favicon_url,
            primary_color,
            secondary_color,
            accent_color,
            background_color,
            surface_color,
            text_color,
            font_family,
            theme_mode,
            sidebar_style,
            login_background_url,
            welcome_message,
            border_radius
        } = req.body;

        const hexColor = /^#[0-9A-Fa-f]{6}$/;

        const colors = [
            primary_color,
            secondary_color,
            accent_color,
            background_color,
            surface_color,
            text_color
        ];

        for (const color of colors) {
            if (color && !hexColor.test(color)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid color format. Use hexadecimal colors."
                });
            }
        }

        const allowedThemes = ["light", "dark", "system"];
        const allowedSidebarStyles = ["light", "dark", "brand"];
        const allowedFonts = ["Inter", "Roboto", "Arial", "Poppins", "Open Sans"];

        if (theme_mode && !allowedThemes.includes(theme_mode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid theme mode"
            });
        }

        if (sidebar_style && !allowedSidebarStyles.includes(sidebar_style)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sidebar style"
            });
        }

        if (font_family && !allowedFonts.includes(font_family)) {
            return res.status(400).json({
                success: false,
                message: "Invalid font family"
            });
        }

        const [workspace] = await db.query(
            "SELECT id FROM workspaces WHERE id = ?",
            [workspaceId]
        );

        if (workspace.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found"
            });
        }

        await db.query(
            `INSERT INTO workspace_branding (
                workspace_id,
                logo_url,
                favicon_url,
                primary_color,
                secondary_color,
                accent_color,
                background_color,
                surface_color,
                text_color,
                font_family,
                theme_mode,
                sidebar_style,
                login_background_url,
                welcome_message,
                border_radius
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                logo_url = VALUES(logo_url),
                favicon_url = VALUES(favicon_url),
                primary_color = VALUES(primary_color),
                secondary_color = VALUES(secondary_color),
                accent_color = VALUES(accent_color),
                background_color = VALUES(background_color),
                surface_color = VALUES(surface_color),
                text_color = VALUES(text_color),
                font_family = VALUES(font_family),
                theme_mode = VALUES(theme_mode),
                sidebar_style = VALUES(sidebar_style),
                login_background_url = VALUES(login_background_url),
                welcome_message = VALUES(welcome_message),
                border_radius = VALUES(border_radius)`,
            [
                workspaceId,
                logo_url || null,
                favicon_url || null,
                primary_color || "#52785A",
                secondary_color || "#35523A",
                accent_color || "#E6C969",
                background_color || "#F1F7F0",
                surface_color || "#FBFDF9",
                text_color || "#17221A",
                font_family || "Inter",
                theme_mode || "light",
                sidebar_style || "light",
                login_background_url || null,
                welcome_message || null,
                border_radius || "8px"
            ]
        );

        res.json({
            success: true,
            message: "Workspace branding updated successfully"
        });

    } catch (error) {
        console.error("Update branding error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update branding"
        });
    }
};