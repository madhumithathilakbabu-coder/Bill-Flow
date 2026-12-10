const db = require("../config/db");

// GET ALL PLATFORM ROLES
exports.getAllRoles = async (req, res) => {
    try {
        const [roles] = await db.query(
            `SELECT *
             FROM roles
             WHERE role_scope = 'platform'
             AND workspace_id IS NULL
             ORDER BY created_at DESC`
        );

        res.status(200).json({
            success: true,
            roles
        });

    } catch (error) {
        console.error("GET ROLES ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch roles"
        });
    }
};


// CREATE ROLE
exports.createRole = async (req, res) => {
    try {
        const { role_name, description } = req.body;

        if (!role_name || !role_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Role name is required"
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM roles
             WHERE LOWER(role_name) = LOWER(?)
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [role_name.trim()]
        );

        if (existing.length) {
            return res.status(409).json({
                success: false,
                message: "This role already exists"
            });
        }

        const [result] = await db.query(
            `INSERT INTO roles
             (role_name, description, role_scope, workspace_id, is_system, status)
             VALUES (?, ?, 'platform', NULL, 0, 'active')`,
            [
                role_name.trim(),
                description || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Role created successfully",
            roleId: result.insertId
        });

    } catch (error) {
        console.error("CREATE ROLE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create role"
        });
    }
};


// UPDATE ROLE
exports.updateRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role_name, description } = req.body;

        if (!role_name || !role_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Role name is required"
            });
        }

        const [role] = await db.query(
            `SELECT id, is_system FROM roles
             WHERE id = ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [id]
        );

        if (!role.length) {
            return res.status(404).json({
                success: false,
                message: "Platform role not found"
            });
        }

        const [duplicate] = await db.query(
            `SELECT id FROM roles
             WHERE LOWER(role_name) = LOWER(?)
             AND id != ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [role_name.trim(), id]
        );

        if (duplicate.length) {
            return res.status(409).json({
                success: false,
                message: "Another role already uses this name"
            });
        }

        await db.query(
            `UPDATE roles
             SET role_name = ?, description = ?
             WHERE id = ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [
                role_name.trim(),
                description || null,
                id
            ]
        );

        res.status(200).json({
            success: true,
            message: "Role updated successfully"
        });

    } catch (error) {
        console.error("UPDATE ROLE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update role"
        });
    }
};


// UPDATE ROLE STATUS
exports.updateRoleStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role status"
            });
        }

        const [result] = await db.query(
            `UPDATE roles
             SET status = ?
             WHERE id = ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL
             AND is_system = 0`,
            [status, id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Custom platform role not found or cannot be modified"
            });
        }

        res.status(200).json({
            success: true,
            message: `Role ${status} successfully`
        });

    } catch (error) {
        console.error("ROLE STATUS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update role status"
        });
    }
};


// DELETE ROLE
exports.deleteRole = async (req, res) => {
    try {
        const { id } = req.params;

        const [role] = await db.query(
            `SELECT id, is_system
             FROM roles
             WHERE id = ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [id]
        );

        if (!role.length) {
            return res.status(404).json({
                success: false,
                message: "Platform role not found"
            });
        }

        if (role[0].is_system) {
            return res.status(403).json({
                success: false,
                message: "System roles cannot be deleted"
            });
        }

        await db.query(
            `DELETE FROM roles
             WHERE id = ?
             AND role_scope = 'platform'
             AND workspace_id IS NULL`,
            [id]
        );

        res.status(200).json({
            success: true,
            message: "Role deleted successfully"
        });

    } catch (error) {
        console.error("DELETE ROLE ERROR:", error);

        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "This role is already assigned or has related permissions. Remove those associations before deleting it."
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to delete role"
        });
    }
};