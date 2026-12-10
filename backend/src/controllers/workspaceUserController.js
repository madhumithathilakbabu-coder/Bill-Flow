const db = require("../config/db");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// EMAIL CONFIGURATION
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// CHECK WORKSPACE ADMIN ACCESS
const checkWorkspaceAdmin = async (userId, workspaceId) => {
    console.log("CHECKING WORKSPACE ADMIN:");
    console.log("Logged-in User ID:", userId);
    console.log("Selected Workspace ID:", workspaceId);

    const [rows] = await db.query(
        `SELECT
            wm.user_id,
            wm.workspace_id,
            wm.status AS membership_status,
            r.role_name,
            r.role_scope,
            r.workspace_id AS role_workspace_id,
            r.status AS role_status
         FROM workspace_memberships wm
         INNER JOIN roles r ON wm.role_id = r.id
         WHERE wm.user_id = ?
           AND wm.workspace_id = ?`,
        [userId, workspaceId]
    );

    console.log("ADMIN CHECK RESULT:", rows);

    return rows.some(row =>
        row.membership_status === "active" &&
        row.role_name === "Workspace Admin" &&
        row.role_scope === "workspace" &&
        row.role_status === "active"
    );
};


// GET WORKSPACE USERS
exports.getWorkspaceUsers = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const isAdmin = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        const [users] = await db.query(
            `SELECT
                u.id AS user_id,
                u.full_name,
                u.email,
                wm.status,
                wm.joined_at,
                wm.role_id,
                r.role_name
             FROM workspace_memberships wm
             INNER JOIN users u ON wm.user_id = u.id
             LEFT JOIN roles r ON wm.role_id = r.id
             WHERE wm.workspace_id = ?
             ORDER BY wm.joined_at DESC`,
            [workspaceId]
        );

        return res.status(200).json({
            success: true,
            users
        });

    } catch (error) {
        console.error("Get workspace users error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve workspace users"
        });
    }
};


// GET WORKSPACE ROLES
// GET WORKSPACE ROLES
exports.getWorkspaceRoles = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const userId = req.user.id;

        const isAdmin = await checkWorkspaceAdmin(
            userId,
            workspaceId
        );

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        const [roles] = await db.query(
            `SELECT
                id,
                role_name,
                description,
                is_system,
                status,
                role_scope,
                workspace_id
             FROM roles
             WHERE role_scope = 'workspace'
               AND workspace_id = ?
             ORDER BY is_system DESC, role_name ASC`,
            [workspaceId]
        );

        return res.status(200).json({
            success: true,
            roles
        });

    } catch (error) {
        console.error("Get workspace roles error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve workspace roles",
            error: error.message
        });
    }
};

// ADD WORKSPACE USER
exports.addWorkspaceUser = async (req, res) => {
    let connection;

    try {
        const { workspaceId } = req.params;
        const { full_name, email, role_id } = req.body;

        if (!full_name || !email || !role_id) {
            return res.status(400).json({
                success: false,
                message: "Name, email and role are required"
            });
        }

        const isAdmin = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // CHECK EXISTING EMAIL
        const [existingUser] = await db.query(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                success: false,
                message: "A user with this email already exists"
            });
        }

        // VALIDATE ROLE
        const [roleRows] = await db.query(
            `SELECT id
             FROM roles
             WHERE id = ?
               AND workspace_id = ?
               AND role_scope = 'workspace'
               AND status = 'active'`,
            [role_id, workspaceId]
        );

        if (roleRows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace role"
            });
        }

        // GENERATE INVITATION
        const invitationToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto
            .createHash("sha256")
            .update(invitationToken)
            .digest("hex");

        // TEMPORARY PASSWORD HASH
        const temporaryPassword = crypto.randomBytes(32).toString("hex");
        const passwordHash = await bcrypt.hash(temporaryPassword, 10);

        connection = await db.getConnection();
        await connection.beginTransaction();

        // CREATE USER
        const [userResult] = await connection.query(
            `INSERT INTO users
                (full_name, email, password, status, is_super_admin)
             VALUES (?, ?, ?, 'active', 0)`,
            [full_name.trim(), normalizedEmail, passwordHash]
        );

        const userId = userResult.insertId;

        // CREATE WORKSPACE MEMBERSHIP
        await connection.query(
            `INSERT INTO workspace_memberships
                (user_id, workspace_id, role_id, status)
             VALUES (?, ?, ?, 'active')`,
            [userId, workspaceId, role_id]
        );

        // CREATE INVITATION
        await connection.query(
            `INSERT INTO workspace_invitations
                (user_id, workspace_id, token_hash, expires_at)
             VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))`,
            [userId, workspaceId, tokenHash]
        );

        await connection.commit();

        // SEND INVITATION EMAIL
        const invitationLink =
            `${process.env.FRONTEND_URL}/accept-invitation?token=${invitationToken}`;

        await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: normalizedEmail,
            subject: "Invitation to join BillFlow",
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>Welcome to BillFlow!</h2>

                    <p>Hello ${full_name.trim()},</p>

                    <p>You have been invited to join a workspace on BillFlow.</p>

                    <p>Click below to set your password and access your workspace.</p>

                    <a href="${invitationLink}"
                       style="
                           display: inline-block;
                           padding: 12px 22px;
                           background: #4f46e5;
                           color: white;
                           text-decoration: none;
                           border-radius: 6px;
                       ">
                       Accept Invitation
                    </a>

                    <p>This invitation expires in 24 hours.</p>

                    <p>Regards,<br>BillFlow Team</p>
                </div>
            `
        });

        return res.status(201).json({
            success: true,
            message: "User added successfully. Invitation email sent."
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Add workspace user error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to add workspace user"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// UPDATE WORKSPACE USER
exports.updateWorkspaceUser = async (req, res) => {
    try {
        const { workspaceId, userId } = req.params;
        const { full_name, email, role_id } = req.body;

        const isAdmin = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        if (!full_name || !email || !role_id) {
            return res.status(400).json({
                success: false,
                message: "Name, email and role are required"
            });
        }

        // Confirm user belongs to this workspace
        const [membership] = await db.query(
            `SELECT id
             FROM workspace_memberships
             WHERE workspace_id = ?
               AND user_id = ?`,
            [workspaceId, userId]
        );

        if (membership.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace user not found"
            });
        }

        // Validate selected role
        const [roles] = await db.query(
            `SELECT id
             FROM roles
             WHERE id = ?
               AND workspace_id = ?
               AND role_scope = 'workspace'
               AND status = 'active'`,
            [role_id, workspaceId]
        );

        if (roles.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace role"
            });
        }

        // Email is not changed here because it is the account login identifier.
        const [user] = await db.query(
            "SELECT email FROM users WHERE id = ?",
            [userId]
        );

        if (user.length === 0 || user[0].email !== email.trim().toLowerCase()) {
            return res.status(400).json({
                success: false,
                message: "Email cannot be changed from workspace user management"
            });
        }

        await db.query(
            `UPDATE users
             SET full_name = ?
             WHERE id = ?`,
            [full_name.trim(), userId]
        );

        await db.query(
            `UPDATE workspace_memberships
             SET role_id = ?
             WHERE workspace_id = ?
               AND user_id = ?`,
            [role_id, workspaceId, userId]
        );

        return res.status(200).json({
            success: true,
            message: "Workspace user updated successfully"
        });

    } catch (error) {
        console.error("Update workspace user error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update workspace user"
        });
    }
};


// UPDATE WORKSPACE USER STATUS
exports.updateWorkspaceUserStatus = async (req, res) => {
    try {
        const { workspaceId, userId } = req.params;
        const { status } = req.body;

        const allowedStatuses = ["active", "inactive", "suspended"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status"
            });
        }

        const isAdmin = await checkWorkspaceAdmin(
            req.user.id,
            workspaceId
        );

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        // Prevent an admin from suspending their own membership
        if (Number(userId) === Number(req.user.id)) {
            return res.status(400).json({
                success: false,
                message: "You cannot change your own workspace status"
            });
        }

        const [result] = await db.query(
            `UPDATE workspace_memberships
             SET status = ?
             WHERE workspace_id = ?
               AND user_id = ?`,
            [status, workspaceId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace user not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "User status updated successfully"
        });

    } catch (error) {
        console.error("Update workspace user status error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update user status"
        });
    }
};

// CREATE WORKSPACE ROLE
exports.createWorkspaceRole = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const { role_name, description } = req.body;

        const isAdmin = await checkWorkspaceAdmin(req.user.id, workspaceId);

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        if (!role_name || !role_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Role name is required"
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM roles
             WHERE workspace_id = ?
             AND role_scope = 'workspace'
             AND LOWER(role_name) = LOWER(?)`,
            [workspaceId, role_name.trim()]
        );

        if (existing.length) {
            return res.status(409).json({
                success: false,
                message: "Role already exists"
            });
        }

        const [result] = await db.query(
            `INSERT INTO roles
             (role_name, role_scope, workspace_id, description, is_system, status)
             VALUES (?, 'workspace', ?, ?, 0, 'active')`,
            [role_name.trim(), workspaceId, description || null]
        );

        return res.status(201).json({
            success: true,
            message: "Role created successfully",
            roleId: result.insertId
        });

    } catch (error) {
        console.error("Create workspace role error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create role",
            error: error.message
        });
    }
};


// UPDATE WORKSPACE ROLE
exports.updateWorkspaceRole = async (req, res) => {
    try {
        const { workspaceId, roleId } = req.params;
        const { role_name, description } = req.body;

        const isAdmin = await checkWorkspaceAdmin(req.user.id, workspaceId);

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        if (!role_name || !role_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Role name is required"
            });
        }

        const [role] = await db.query(
            `SELECT id, is_system FROM roles
             WHERE id = ? AND workspace_id = ?
             AND role_scope = 'workspace'`,
            [roleId, workspaceId]
        );

        if (!role.length) {
            return res.status(404).json({
                success: false,
                message: "Role not found"
            });
        }

        if (role[0].is_system) {
            return res.status(403).json({
                success: false,
                message: "System roles cannot be edited"
            });
        }

        const [duplicate] = await db.query(
            `SELECT id FROM roles
             WHERE workspace_id = ?
             AND role_scope = 'workspace'
             AND LOWER(role_name) = LOWER(?)
             AND id != ?`,
            [workspaceId, role_name.trim(), roleId]
        );

        if (duplicate.length) {
            return res.status(409).json({
                success: false,
                message: "Role name already exists"
            });
        }

        await db.query(
            `UPDATE roles
             SET role_name = ?, description = ?
             WHERE id = ? AND workspace_id = ?`,
            [role_name.trim(), description || null, roleId, workspaceId]
        );

        return res.json({
            success: true,
            message: "Role updated successfully"
        });

    } catch (error) {
        console.error("Update workspace role error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update role",
            error: error.message
        });
    }
};


// UPDATE WORKSPACE ROLE STATUS
exports.updateWorkspaceRoleStatus = async (req, res) => {
    try {
        const { workspaceId, roleId } = req.params;
        const { status } = req.body;

        const isAdmin = await checkWorkspaceAdmin(req.user.id, workspaceId);

        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Workspace Admin access required"
            });
        }

        if (!["active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role status"
            });
        }

        const [role] = await db.query(
            `SELECT id, is_system, role_name
             FROM roles
             WHERE id = ? AND workspace_id = ?
             AND role_scope = 'workspace'`,
            [roleId, workspaceId]
        );

        if (!role.length) {
            return res.status(404).json({
                success: false,
                message: "Role not found"
            });
        }

        if (role[0].is_system) {
            return res.status(403).json({
                success: false,
                message: "System roles cannot be deactivated"
            });
        }

        if (status === "inactive") {
            const [members] = await db.query(
                `SELECT id FROM workspace_memberships
                 WHERE workspace_id = ?
                 AND role_id = ?
                 AND status = 'active'`,
                [workspaceId, roleId]
            );

            if (members.length) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot deactivate a role assigned to active users"
                });
            }
        }

        await db.query(
            `UPDATE roles SET status = ?
             WHERE id = ? AND workspace_id = ?`,
            [status, roleId, workspaceId]
        );

        return res.json({
            success: true,
            message: "Role status updated successfully"
        });

    } catch (error) {
        console.error("Update workspace role status error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update role status",
            error: error.message
        });
    }
};