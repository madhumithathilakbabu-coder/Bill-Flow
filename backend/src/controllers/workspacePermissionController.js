const db = require("../config/db");

// CHECK WORKSPACE ADMIN
const checkWorkspaceAdmin = async (userId, workspaceId) => {
    const [rows] = await db.query(
        `SELECT wm.id
         FROM workspace_memberships wm
         INNER JOIN roles r ON wm.role_id = r.id
         WHERE wm.user_id = ?
           AND wm.workspace_id = ?
           AND wm.status = 'active'
           AND r.status = 'active'
           AND r.role_scope = 'workspace'
           AND r.role_name = 'Workspace Admin'
         LIMIT 1`,
        [userId, workspaceId]
    );

    return rows.length > 0;
};


// GET PERMISSIONS FOR SELECTED ROLE
exports.getRolePermissions = async (req, res) => {
    try {
        const { workspaceId, roleId } = req.params;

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

        // Validate role belongs to this workspace
        const [roles] = await db.query(
            `SELECT id, role_name, is_system
             FROM roles
             WHERE id = ?
               AND workspace_id = ?
               AND role_scope = 'workspace'
               AND status = 'active'`,
            [roleId, workspaceId]
        );

        if (roles.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace role not found"
            });
        }

        const [permissions] = await db.query(
            `SELECT
                p.id,
                p.permission_key,
                p.permission_name,
                p.module_key,
                p.action_name,
                p.description,
                COALESCE(rp.allowed, 0) AS allowed
             FROM permissions p
             LEFT JOIN role_permissions rp
                ON p.id = rp.permission_id
                AND rp.role_id = ?
             ORDER BY p.module_key, p.action_name`,
            [roleId]
        );

        return res.json({
            success: true,
            role: roles[0],
            permissions
        });

    } catch (error) {
        console.error("Get role permissions error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve permissions"
        });
    }
};


// SAVE ROLE PERMISSIONS
exports.saveRolePermissions = async (req, res) => {
    let connection;

    try {
        const { workspaceId, roleId } = req.params;
        const { permissionIds } = req.body;

        if (!Array.isArray(permissionIds)) {
            return res.status(400).json({
                success: false,
                message: "Permission IDs must be an array"
            });
        }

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

        // Validate role
        const [roles] = await db.query(
            `SELECT id
             FROM roles
             WHERE id = ?
               AND workspace_id = ?
               AND role_scope = 'workspace'
               AND status = 'active'`,
            [roleId, workspaceId]
        );

        if (roles.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace role not found"
            });
        }

        // Validate permission IDs
        const uniqueIds = [...new Set(
            permissionIds.map(Number)
        )];

        if (
            uniqueIds.some(id => !Number.isInteger(id) || id <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid permission IDs"
            });
        }

        if (uniqueIds.length > 0) {
            const placeholders = uniqueIds.map(() => "?").join(",");

            const [validPermissions] = await db.query(
                `SELECT id FROM permissions
                 WHERE id IN (${placeholders})`,
                uniqueIds
            );

            if (validPermissions.length !== uniqueIds.length) {
                return res.status(400).json({
                    success: false,
                    message: "One or more permissions are invalid"
                });
            }
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Remove previous assignments
        await connection.query(
            `DELETE FROM role_permissions
             WHERE role_id = ?`,
            [roleId]
        );

        // Insert newly selected permissions
        if (uniqueIds.length > 0) {
            const values = uniqueIds.map(() => "(?, ?, 1)").join(",");

            const params = [];

            uniqueIds.forEach(permissionId => {
                params.push(roleId, permissionId);
            });

            await connection.query(
                `INSERT INTO role_permissions
                    (role_id, permission_id, allowed)
                 VALUES ${values}`,
                params
            );
        }

        await connection.commit();

        return res.json({
            success: true,
            message: "Role permissions saved successfully"
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Save role permissions error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save role permissions"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};