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
         AND r.status = 'active'
         LIMIT 1`,
        [userId, workspaceId, workspaceId]
    );

    return rows.length > 0;
};

// GET MENUS
exports.getMenus = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const allowed = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        const [menus] = await db.query(
            `SELECT
                m.*,
                module_definition.module_name,
                parent.menu_name AS parent_name
             FROM menus m
             LEFT JOIN modules module_definition ON m.module_id = module_definition.id
             LEFT JOIN menus parent ON m.parent_id = parent.id
             WHERE m.workspace_id = ?
             ORDER BY m.display_order ASC, m.id ASC`,
            [workspaceId]
        );

        res.json({ success: true, menus });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch menus"
        });
    }
};

// GET AVAILABLE MODULES
exports.getAvailableModules = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const allowed = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const [modules] = await db.query(
            `SELECT m.id, m.module_name
             FROM modules m
             JOIN workspace_module_settings wms
                ON m.id = wms.module_id
             WHERE wms.workspace_id = ?
             AND wms.is_enabled = 1
             AND m.status = 'active'
             ORDER BY m.module_name`,
            [workspaceId]
        );

        res.json({ success: true, modules });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch modules"
        });
    }
};

// CREATE MENU
exports.createMenu = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const {
            menu_name,
            menu_path,
            menu_icon,
            module_id,
            parent_id,
            display_order
        } = req.body;

        if (!menu_name || !menu_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Menu name is required"
            });
        }

        const allowed = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        if (module_id) {
            const [module] = await db.query(
                `SELECT m.id
                 FROM modules m
                 JOIN workspace_module_settings wms
                   ON m.id = wms.module_id
                 WHERE m.id = ?
                 AND m.status = 'active'
                 AND wms.workspace_id = ?
                 AND wms.is_enabled = 1`,
                [module_id, workspaceId]
            );

            if (!module.length) {
                return res.status(400).json({
                    success: false,
                    message: "Selected module is not enabled"
                });
            }
        }

        if (parent_id) {
            const [parent] = await db.query(
                `SELECT id FROM menus
                 WHERE id = ? AND workspace_id = ?`,
                [parent_id, workspaceId]
            );

            if (!parent.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid parent menu"
                });
            }
        }

        await db.query(
            `INSERT INTO menus
             (workspace_id, parent_id, menu_name, menu_path,
              menu_icon, module_id, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                workspaceId,
                parent_id || null,
                menu_name.trim(),
                menu_path || null,
                menu_icon || null,
                module_id || null,
                Number(display_order) || 0
            ]
        );

        res.status(201).json({
            success: true,
            message: "Menu created successfully"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to create menu"
        });
    }
};

// UPDATE MENU
exports.updateMenu = async (req, res) => {
    try {
        const { workspaceId, menuId } = req.params;

        const {
            menu_name,
            menu_path,
            menu_icon,
            module_id,
            parent_id,
            display_order,
            is_visible,
            status
        } = req.body;

        const allowed = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM menus
             WHERE id = ? AND workspace_id = ?`,
            [menuId, workspaceId]
        );

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: "Menu not found"
            });
        }

        if (!menu_name || !menu_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Menu name is required"
            });
        }

        if (Number(parent_id) === Number(menuId)) {
            return res.status(400).json({
                success: false,
                message: "A menu cannot be its own parent"
            });
        }

        if (parent_id) {
            const [parent] = await db.query(
                `SELECT id FROM menus
                 WHERE id = ? AND workspace_id = ?`,
                [parent_id, workspaceId]
            );

            if (!parent.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid parent menu"
                });
            }
        }

        if (module_id) {
            const [module] = await db.query(
                `SELECT m.id
                 FROM modules m
                 JOIN workspace_module_settings wms
                   ON m.id = wms.module_id
                 WHERE m.id = ?
                 AND m.status = 'active'
                 AND wms.workspace_id = ?
                 AND wms.is_enabled = 1`,
                [module_id, workspaceId]
            );

            if (!module.length) {
                return res.status(400).json({
                    success: false,
                    message: "Selected module is not enabled"
                });
            }
        }

        await db.query(
            `UPDATE menus
             SET parent_id = ?,
                 menu_name = ?,
                 menu_path = ?,
                 menu_icon = ?,
                 module_id = ?,
                 display_order = ?,
                 is_visible = ?,
                 status = ?
             WHERE id = ? AND workspace_id = ?`,
            [
                parent_id || null,
                menu_name.trim(),
                menu_path || null,
                menu_icon || null,
                module_id || null,
                Number(display_order) || 0,
                is_visible ? 1 : 0,
                status === "inactive" ? "inactive" : "active",
                menuId,
                workspaceId
            ]
        );

        res.json({
            success: true,
            message: "Menu updated successfully"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to update menu"
        });
    }
};
