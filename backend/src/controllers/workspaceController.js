const db = require("../config/db");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// Generate workspace URL slug
function generateSlug(name) {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}


// ==========================================
// 1. CREATE WORKSPACE WITH ADMIN AND BRANDING
// ==========================================

exports.createWorkspace = async (req, res) => {
    let connection;

    try {
        const {
            workspace_name,
            business_type,
            admin_name,
            admin_email,
            phone,
            address,
            branding
        } = req.body;

        // Validate required fields
        if (!workspace_name || !admin_name || !admin_email) {
            return res.status(400).json({
                success: false,
                message: "Workspace name and admin details are required"
            });
        }

        const email = admin_email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Invalid admin email"
            });
        }

        const slug = generateSlug(workspace_name);

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace name"
            });
        }

        // Branding validation
        const brand = branding || {};

        const hexColor = /^#[0-9A-Fa-f]{6}$/;

        const colors = [
            brand.primary_color,
            brand.secondary_color,
            brand.accent_color,
            brand.background_color,
            brand.surface_color,
            brand.text_color
        ];

        for (const color of colors) {
            if (color && !hexColor.test(color)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid branding color"
                });
            }
        }

        const allowedFonts = [
            "Inter",
            "Roboto",
            "Arial",
            "Poppins",
            "Open Sans"
        ];

        const allowedThemes = ["light", "dark", "system"];
        const allowedSidebarStyles = ["light", "dark", "brand"];
        const allowedRadii = ["6px", "8px", "10px", "12px", "16px"];

        if (
            brand.font_family &&
            !allowedFonts.includes(brand.font_family)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid font family"
            });
        }

        if (
            brand.theme_mode &&
            !allowedThemes.includes(brand.theme_mode)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid theme mode"
            });
        }

        if (
            brand.sidebar_style &&
            !allowedSidebarStyles.includes(brand.sidebar_style)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid sidebar style"
            });
        }

        if (
            brand.border_radius &&
            !allowedRadii.includes(brand.border_radius)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid border radius"
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Check duplicate workspace
        const [existingWorkspace] = await connection.execute(
            "SELECT id FROM workspaces WHERE workspace_slug = ?",
            [slug]
        );

        if (existingWorkspace.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "Workspace already exists"
            });
        }

        // --------------------------------------
        // STEP 1: CREATE WORKSPACE
        // --------------------------------------

        const [workspaceResult] = await connection.execute(
            `INSERT INTO workspaces (
                workspace_name,
                workspace_slug,
                business_type,
                admin_contact_name,
                admin_contact_email,
                phone,
                address,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                workspace_name.trim(),
                slug,
                business_type || null,
                admin_name.trim(),
                email,
                phone || null,
                address || null,
                req.user.id
            ]
        );

        const workspaceId = workspaceResult.insertId;


        // --------------------------------------
        // STEP 2: CREATE WORKSPACE BRANDING
        // --------------------------------------

        await connection.execute(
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
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                workspaceId,
                brand.logo_url || null,
                brand.favicon_url || null,
                brand.primary_color || "#52785A",
                brand.secondary_color || "#35523A",
                brand.accent_color || "#E6C969",
                brand.background_color || "#F1F7F0",
                brand.surface_color || "#FBFDF9",
                brand.text_color || "#17221A",
                brand.font_family || "Inter",
                brand.theme_mode || "light",
                brand.sidebar_style || "light",
                brand.login_background_url || null,
                brand.welcome_message || null,
                brand.border_radius || "8px"
            ]
        );


        // --------------------------------------
        // STEP 3: CHECK ADMIN USER
        // --------------------------------------

        const [existingUsers] = await connection.execute(
            `SELECT id, is_super_admin, status
             FROM users
             WHERE email = ?`,
            [email]
        );

        let userId;
        let invitationToken = null;

        if (existingUsers.length > 0) {

            const existingUser = existingUsers[0];

            if (existingUser.is_super_admin) {
                throw new Error(
                    "Super Admin cannot be assigned as Workspace Admin"
                );
            }

            if (existingUser.status !== "active") {
                throw new Error(
                    "The existing user account is inactive or suspended"
                );
            }

            // Reuse existing user account
            userId = existingUser.id;

        } else {

            // --------------------------------------
            // STEP 4: CREATE ADMIN USER ACCOUNT
            // --------------------------------------

            const temporaryPassword = crypto
                .randomBytes(32)
                .toString("hex");

            const hashedPassword = await bcrypt.hash(
                temporaryPassword,
                10
            );

            const [userResult] = await connection.execute(
                `INSERT INTO users (
                    full_name,
                    email,
                    password,
                    is_super_admin,
                    status
                )
                VALUES (?, ?, ?, 0, 'active')`,
                [
                    admin_name.trim(),
                    email,
                    hashedPassword
                ]
            );

            userId = userResult.insertId;


            // --------------------------------------
            // STEP 5: CREATE INVITATION TOKEN
            // --------------------------------------

            invitationToken = crypto
                .randomBytes(32)
                .toString("hex");

            const tokenHash = crypto
                .createHash("sha256")
                .update(invitationToken)
                .digest("hex");

            await connection.execute(
                `INSERT INTO workspace_invitations (
                    user_id,
                    workspace_id,
                    token_hash,
                    expires_at
                )
                VALUES (
                    ?,
                    ?,
                    ?,
                    DATE_ADD(NOW(), INTERVAL 24 HOUR)
                )`,
                [
                    userId,
                    workspaceId,
                    tokenHash
                ]
            );
        }


        // --------------------------------------
        // STEP 6: CREATE WORKSPACE ADMIN ROLE
        // --------------------------------------

        const [roleResult] = await connection.execute(
            `INSERT INTO roles (
                role_name,
                role_scope,
                workspace_id,
                description,
                is_system,
                status
            )
            VALUES (
                'Workspace Admin',
                'workspace',
                ?,
                'Administrator of this workspace',
                1,
                'active'
            )`,
            [workspaceId]
        );

        const roleId = roleResult.insertId;


        // --------------------------------------
        // STEP 7: CREATE WORKSPACE MEMBERSHIP
        // --------------------------------------

        await connection.execute(
            `INSERT INTO workspace_memberships (
                user_id,
                workspace_id,
                role_id,
                status
            )
            VALUES (?, ?, ?, 'active')`,
            [
                userId,
                workspaceId,
                roleId
            ]
        );


        // --------------------------------------
        // STEP 8: COMMIT DATABASE TRANSACTION
        // --------------------------------------

        await connection.commit();


        // --------------------------------------
        // STEP 9: SEND INVITATION EMAIL
        // --------------------------------------

        let invitationSent = false;

        if (invitationToken) {

            try {

                if (
                    !process.env.SMTP_HOST ||
                    !process.env.SMTP_USER ||
                    !process.env.SMTP_PASS
                ) {
                    throw new Error("SMTP configuration is missing");
                }

                const transporter = nodemailer.createTransport({
                    host: process.env.SMTP_HOST,
                    port: Number(process.env.SMTP_PORT) || 587,
                    secure: Number(process.env.SMTP_PORT) === 465,
                    auth: {
                        user: process.env.SMTP_USER,
                        pass: process.env.SMTP_PASS
                    }
                });

                const frontendUrl =
                    process.env.FRONTEND_URL ||
                    "http://localhost:5173";

                const invitationLink =
                    `${frontendUrl}/accept-invitation?token=${invitationToken}`;

                await transporter.sendMail({
                    from: process.env.SMTP_USER,
                    to: email,
                    subject: `Invitation to ${workspace_name}`,

                    html: `
                        <div style="
                            font-family: Arial, sans-serif;
                            padding: 30px;
                            max-width: 600px;
                            margin: auto;
                        ">

                            <h2>Welcome to ${workspace_name}</h2>

                            <p>Hello ${admin_name},</p>

                            <p>
                                You have been invited to join
                                <strong>${workspace_name}</strong>
                                as a Workspace Admin.
                            </p>

                            <p>
                                Click the button below to set your password
                                and activate your account.
                            </p>

                            <a href="${invitationLink}"
                               style="
                                   display: inline-block;
                                   background: #35523A;
                                   color: white;
                                   padding: 12px 24px;
                                   border-radius: 6px;
                                   text-decoration: none;
                               ">
                                Accept Invitation
                            </a>

                            <p>
                                This invitation expires in 24 hours.
                            </p>

                            <p>
                                If you were not expecting this invitation,
                                you can ignore this email.
                            </p>

                        </div>
                    `
                });

                invitationSent = true;

            } catch (emailError) {

                console.error(
                    "Invitation email error:",
                    emailError.message
                );
            }
        }


        // --------------------------------------
        // STEP 10: SEND RESPONSE
        // --------------------------------------

        return res.status(201).json({
            success: true,
            message: "Workspace and Workspace Admin created successfully",

            workspace: {
                id: workspaceId,
                workspace_name,
                workspace_slug: slug
            },

            admin: {
                user_id: userId,
                email,
                role: "Workspace Admin",
                invitation_required: Boolean(invitationToken),
                invitation_sent: invitationSent
            }
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error("Create workspace error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to create workspace"
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
};


// ==========================================
// 2. GET ALL WORKSPACES
// ==========================================

exports.getAllWorkspaces = async (req, res) => {
    try {

        const [workspaces] = await db.execute(
            `SELECT
                id,
                workspace_name,
                workspace_slug,
                business_type,
                admin_contact_name,
                admin_contact_email,
                phone,
                address,
                status,
                created_at
             FROM workspaces
             ORDER BY created_at DESC`
        );

        return res.status(200).json({
            success: true,
            count: workspaces.length,
            workspaces
        });

    } catch (error) {

        console.error("Get workspaces error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch workspaces"
        });
    }
};


// ==========================================
// 3. GET WORKSPACE DETAILS
// ==========================================

exports.getWorkspaceById = async (req, res) => {
    try {

        const { id } = req.params;

        const [workspaces] = await db.execute(
            "SELECT * FROM workspaces WHERE id = ?",
            [id]
        );

        if (workspaces.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found"
            });
        }

        return res.status(200).json({
            success: true,
            workspace: workspaces[0]
        });

    } catch (error) {

        console.error("Get workspace error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch workspace details"
        });
    }
};


// ==========================================
// 4. UPDATE WORKSPACE
// ==========================================

exports.updateWorkspace = async (req, res) => {
    try {

        const { id } = req.params;

        const {
            workspace_name,
            business_type,
            admin_name,
            admin_email,
            phone,
            address
        } = req.body;

        if (!workspace_name || !admin_name || !admin_email) {
            return res.status(400).json({
                success: false,
                message: "Workspace name and admin details are required"
            });
        }

        const [existing] = await db.execute(
            "SELECT id FROM workspaces WHERE id = ?",
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found"
            });
        }

        const slug = generateSlug(workspace_name);

        const [duplicate] = await db.execute(
            `SELECT id
             FROM workspaces
             WHERE workspace_slug = ?
             AND id != ?`,
            [slug, id]
        );

        if (duplicate.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Another workspace already uses this name"
            });
        }

        await db.execute(
            `UPDATE workspaces SET
                workspace_name = ?,
                workspace_slug = ?,
                business_type = ?,
                admin_contact_name = ?,
                admin_contact_email = ?,
                phone = ?,
                address = ?
             WHERE id = ?`,
            [
                workspace_name.trim(),
                slug,
                business_type || null,
                admin_name.trim(),
                admin_email.trim().toLowerCase(),
                phone || null,
                address || null,
                id
            ]
        );

        return res.status(200).json({
            success: true,
            message: "Workspace updated successfully"
        });

    } catch (error) {

        console.error("Update workspace error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update workspace"
        });
    }
};


// ==========================================
// 5. CHANGE WORKSPACE STATUS
// ==========================================

exports.updateWorkspaceStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "active",
            "suspended",
            "inactive"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace status"
            });
        }

        const [result] = await db.execute(
            "UPDATE workspaces SET status = ? WHERE id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: `Workspace ${status} successfully`
        });

    } catch (error) {

        console.error("Workspace status error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update workspace status"
        });
    }
};


// ==========================================
// 6. ACCEPT WORKSPACE INVITATION
// ==========================================

exports.acceptWorkspaceInvitation = async (req, res) => {
    let connection;

    try {

        const {
            token,
            newPassword,
            confirmPassword
        } = req.body;

        if (!token || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Lock invitation row to prevent token reuse
        const [invitations] = await connection.execute(
            `SELECT *
             FROM workspace_invitations
             WHERE token_hash = ?
             AND accepted_at IS NULL
             AND expires_at > NOW()
             LIMIT 1
             FOR UPDATE`,
            [tokenHash]
        );

        if (invitations.length === 0) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Invalid or expired invitation"
            });
        }

        const invitation = invitations[0];

        // Check workspace is still active
        const [workspaces] = await connection.execute(
            `SELECT id
             FROM workspaces
             WHERE id = ?
             AND status = 'active'`,
            [invitation.workspace_id]
        );

        if (workspaces.length === 0) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "This workspace is not active"
            });
        }

        const hashedPassword = await bcrypt.hash(
            newPassword,
            10
        );

        // Update user password
        await connection.execute(
            `UPDATE users
             SET password = ?
             WHERE id = ?`,
            [
                hashedPassword,
                invitation.user_id
            ]
        );

        // Mark invitation as accepted
        await connection.execute(
            `UPDATE workspace_invitations
             SET accepted_at = NOW()
             WHERE id = ?`,
            [invitation.id]
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: "Invitation accepted. You can now log in."
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error("Invitation acceptance error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to accept invitation"
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
};