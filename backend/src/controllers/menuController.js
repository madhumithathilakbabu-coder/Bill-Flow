const db = require("../config/db");

// GET ALL MENUS
exports.getAllMenus = async (req, res) => {
    try {
        const [menus] = await db.query(
            `SELECT 
                m.*,
                p.menu_name AS parent_name,
                mod_data.module_name
             FROM menus m
             LEFT JOIN menus p 
                ON m.parent_id = p.id
             LEFT JOIN modules mod_data 
                ON m.module_id = mod_data.id
             WHERE m.workspace_id IS NULL
             ORDER BY m.display_order ASC, m.id ASC`
        );

        res.status(200).json({
            success: true,
            menus
        });

    } catch (error) {
        console.error("GET MENUS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch menus"
        });
    }
};


// CREATE MENU
exports.createMenu = async (req, res) => {
    try {
        const {
            menu_name,
            menu_path,
            menu_icon,
            parent_id,
            module_id,
            display_order,
            is_visible
        } = req.body;

        if (!menu_name || !menu_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Menu name is required"
            });
        }

        // Validate parent menu
        if (parent_id) {
            const [parent] = await db.query(
                "SELECT id FROM menus WHERE id = ? AND workspace_id IS NULL",
                [parent_id]
            );

            if (!parent.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid parent menu"
                });
            }
        }

        // Validate linked module
        if (module_id) {
            const [module] = await db.query(
                "SELECT id FROM modules WHERE id = ?",
                [module_id]
            );

            if (!module.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid module"
                });
            }
        }

        const [result] = await db.query(
            `INSERT INTO menus
            (
                menu_name,
                menu_path,
                menu_icon,
                parent_id,
                module_id,
                display_order,
                is_visible,
                workspace_id,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 'active')`,
            [
                menu_name.trim(),
                menu_path || null,
                menu_icon || null,
                parent_id || null,
                module_id || null,
                Number(display_order) || 0,
                is_visible === false ? 0 : 1
            ]
        );

        res.status(201).json({
            success: true,
            message: "Menu created successfully",
            menuId: result.insertId
        });

    } catch (error) {
        console.error("CREATE MENU ERROR:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create menu"
        });
    }
};


// UPDATE MENU
exports.updateMenu = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            menu_name,
            menu_path,
            menu_icon,
            parent_id,
            module_id,
            display_order,
            is_visible
        } = req.body;

        if (!menu_name || !menu_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Menu name is required"
            });
        }

        if (Number(parent_id) === Number(id)) {
            return res.status(400).json({
                success: false,
                message: "A menu cannot be its own parent"
            });
        }

        const [existing] = await db.query(
            "SELECT id FROM menus WHERE id = ? AND workspace_id IS NULL",
            [id]
        );

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: "Menu not found"
            });
        }

        if (parent_id) {
            const [parent] = await db.query(
                "SELECT id FROM menus WHERE id = ? AND workspace_id IS NULL",
                [parent_id]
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
                "SELECT id FROM modules WHERE id = ?",
                [module_id]
            );

            if (!module.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid module"
                });
            }
        }

        await db.query(
            `UPDATE menus SET
                menu_name = ?,
                menu_path = ?,
                menu_icon = ?,
                parent_id = ?,
                module_id = ?,
                display_order = ?,
                is_visible = ?
             WHERE id = ? AND workspace_id IS NULL`,
            [
                menu_name.trim(),
                menu_path || null,
                menu_icon || null,
                parent_id || null,
                module_id || null,
                Number(display_order) || 0,
                is_visible === false ? 0 : 1,
                id
            ]
        );

        res.status(200).json({
            success: true,
            message: "Menu updated successfully"
        });

    } catch (error) {
        console.error("UPDATE MENU ERROR:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update menu"
        });
    }
};


// UPDATE MENU STATUS
exports.updateMenuStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid menu status"
            });
        }

        const [result] = await db.query(
            `UPDATE menus
             SET status = ?
             WHERE id = ? AND workspace_id IS NULL`,
            [status, id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Menu not found"
            });
        }

        res.status(200).json({
            success: true,
            message: `Menu ${status} successfully`
        });

    } catch (error) {
        console.error("MENU STATUS ERROR:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update menu status"
        });
    }
};


// DELETE MENU
exports.deleteMenu = async (req, res) => {
    try {
        const { id } = req.params;

        const [children] = await db.query(
            `SELECT id FROM menus
             WHERE parent_id = ? AND workspace_id IS NULL`,
            [id]
        );

        if (children.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Move or delete child menus before deleting this menu"
            });
        }

        const [result] = await db.query(
            "DELETE FROM menus WHERE id = ? AND workspace_id IS NULL",
            [id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Menu not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Menu deleted successfully"
        });

    } catch (error) {
        console.error("DELETE MENU ERROR:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete menu"
        });
    }
};