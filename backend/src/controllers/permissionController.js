const db = require("../config/db");

const ALLOWED_ACTIONS = [
    "create",
    "read",
    "update",
    "delete",
    "archive",
    "approve",
    "export",
    "configure"
];

// GET ALL PERMISSIONS
exports.getAllPermissions = async (req, res) => {
    try {
        const [permissions] = await db.query(`
            SELECT 
                p.*,
                m.module_name
            FROM permissions p
            LEFT JOIN modules m
                ON p.module_key = m.module_key
            ORDER BY p.module_key, p.action_name
        `);

        res.json({
            success: true,
            permissions
        });

    } catch (error) {
        console.error("Get permissions error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch permissions"
        });
    }
};


// CREATE PERMISSION
exports.createPermission = async (req, res) => {
    try {
        const {
            permission_name,
            permission_key,
            module_key,
            action_name,
            description
        } = req.body;

        if (
            !permission_name ||
            !permission_key ||
            !action_name
        ) {
            return res.status(400).json({
                success: false,
                message: "Permission name, key and action are required"
            });
        }

        const action = action_name.toLowerCase();

        if (!ALLOWED_ACTIONS.includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid permission action"
            });
        }

        if (module_key) {
            const [modules] = await db.query(
                "SELECT id FROM modules WHERE module_key = ?",
                [module_key]
            );

            if (modules.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Module not found"
                });
            }
        }

        const [result] = await db.query(
            `INSERT INTO permissions
            (permission_name, permission_key, module_key, action_name, description)
            VALUES (?, ?, ?, ?, ?)`,
            [
                permission_name.trim(),
                permission_key.trim(),
                module_key || null,
                action,
                description || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Permission created successfully",
            permissionId: result.insertId
        });

    } catch (error) {
        console.error("Create permission error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Permission key already exists"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to create permission"
        });
    }
};


// UPDATE PERMISSION
exports.updatePermission = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            permission_name,
            permission_key,
            module_key,
            action_name,
            description
        } = req.body;

        if (
            !permission_name ||
            !permission_key ||
            !action_name
        ) {
            return res.status(400).json({
                success: false,
                message: "Permission name, key and action are required"
            });
        }

        const action = action_name.toLowerCase();

        if (!ALLOWED_ACTIONS.includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid permission action"
            });
        }

        if (module_key) {
            const [modules] = await db.query(
                "SELECT id FROM modules WHERE module_key = ?",
                [module_key]
            );

            if (modules.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Module not found"
                });
            }
        }

        const [result] = await db.query(
            `UPDATE permissions
             SET permission_name = ?,
                 permission_key = ?,
                 module_key = ?,
                 action_name = ?,
                 description = ?
             WHERE id = ?`,
            [
                permission_name.trim(),
                permission_key.trim(),
                module_key || null,
                action,
                description || null,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Permission not found"
            });
        }

        res.json({
            success: true,
            message: "Permission updated successfully"
        });

    } catch (error) {
        console.error("Update permission error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Permission key already exists"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to update permission"
        });
    }
};


// DELETE PERMISSION
exports.deletePermission = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            "DELETE FROM permissions WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Permission not found"
            });
        }

        res.json({
            success: true,
            message: "Permission deleted successfully"
        });

    } catch (error) {
        console.error("Delete permission error:", error);

        res.status(409).json({
            success: false,
            message: "Cannot delete this permission. It may be assigned to a role."
        });
    }
};


// GET PERMISSIONS ASSIGNED TO A ROLE
exports.getRolePermissions = async (req, res) => {
    try {
        const { roleId } = req.params;

        const [roles] = await db.query(
            `SELECT id FROM roles
             WHERE id = ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [roleId]
        );

        if (roles.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Platform role not found"
            });
        }

        const [permissions] = await db.query(
            `SELECT
                p.id AS permission_id,
                p.permission_name,
                p.permission_key,
                p.module_key,
                p.action_name,
                COALESCE(rp.allowed, 0) AS allowed
             FROM permissions p
             LEFT JOIN role_permissions rp
                ON p.id = rp.permission_id
                AND rp.role_id = ?
             ORDER BY p.module_key, p.action_name`,
            [roleId]
        );

        res.json({
            success: true,
            roleId,
            permissions
        });

    } catch (error) {
        console.error("Get role permissions error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch role permissions"
        });
    }
};


// ASSIGN / UPDATE ROLE PERMISSIONS
exports.updateRolePermissions = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { roleId } = req.params;
        const { permissions } = req.body;

        if (!Array.isArray(permissions)) {
            return res.status(400).json({
                success: false,
                message: "Permissions must be an array"
            });
        }

        const [roles] = await connection.query(
            `SELECT id FROM roles
             WHERE id = ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [roleId]
        );

        if (roles.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Platform role not found"
            });
        }

        const uniqueIds = new Set();

        for (const item of permissions) {
            if (
                !Number.isInteger(Number(item.permission_id)) ||
                ![0, 1, true, false].includes(item.allowed)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid permission assignment data"
                });
            }

            const permissionId = Number(item.permission_id);

            if (uniqueIds.has(permissionId)) {
                return res.status(400).json({
                    success: false,
                    message: "Duplicate permission IDs are not allowed"
                });
            }

            uniqueIds.add(permissionId);
        }

        await connection.beginTransaction();

        const permissionIds = [...uniqueIds];

        if (permissionIds.length > 0) {
            const placeholders = permissionIds.map(() => "?").join(",");

            const [existingPermissions] = await connection.query(
                `SELECT id FROM permissions
                 WHERE id IN (${placeholders})`,
                permissionIds
            );

            if (existingPermissions.length !== permissionIds.length) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "One or more permissions do not exist"
                });
            }
        }

        // Remove previous assignments for this role.
        await connection.query(
            "DELETE FROM role_permissions WHERE role_id = ?",
            [roleId]
        );

        // Insert the updated assignments.
        if (permissions.length > 0) {
            const values = permissions.map(item => [
                Number(roleId),
                Number(item.permission_id),
                item.allowed === true || item.allowed === 1 ? 1 : 0
            ]);

            await connection.query(
                `INSERT INTO role_permissions
                (role_id, permission_id, allowed)
                VALUES ?`,
                [values]
            );
        }

        await connection.commit();

        res.json({
            success: true,
            message: "Role permissions updated successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Update role permissions error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update role permissions"
        });

    } finally {
        connection.release();
    }
};