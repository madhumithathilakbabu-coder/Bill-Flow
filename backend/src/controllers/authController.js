const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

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

// 1. LOGIN API
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const [users] = await db.query(
            "SELECT * FROM users WHERE email = ?",
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive or suspended"
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                is_super_admin: user.is_super_admin
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.full_name,
                email: user.email,
                is_super_admin: user.is_super_admin
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
};


// 2. FORGOT PASSWORD API
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const [users] = await db.query(
            "SELECT id FROM users WHERE email = ? AND status = 'active'",
            [email]
        );

        // Generic response prevents revealing whether an email exists.
        if (users.length === 0) {
            return res.json({
                success: true,
                message: "If the account exists, an OTP will be sent"
            });
        }

        const userId = users[0].id;

        // Invalidate previous unused OTPs.
        await db.query(
            "UPDATE password_reset_otps SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL",
            [userId]
        );

        const otp = crypto.randomInt(100000, 1000000).toString();
        const otpHash = await bcrypt.hash(otp, 10);

        await db.query(
            `INSERT INTO password_reset_otps
            (user_id, otp_hash, expires_at)
            VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
            [userId, otpHash]
        );

        console.log("DEVELOPMENT OTP:", otp);

        res.json({
            success: true,
            message: "If the account exists, an OTP will be sent"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to process password reset"
        });
    }
};


// 3. VERIFY OTP API
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        const [users] = await db.query(
            "SELECT id FROM users WHERE email = ?",
            [email]
        );

        if (users.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP"
            });
        }

        const [records] = await db.query(
            `SELECT * FROM password_reset_otps
             WHERE user_id = ?
             AND used_at IS NULL
             AND expires_at > NOW()
             ORDER BY id DESC LIMIT 1`,
            [users[0].id]
        );

        if (records.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP"
            });
        }

        const isValid = await bcrypt.compare(
            String(otp),
            records[0].otp_hash
        );

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP"
            });
        }

        await db.query(
            "UPDATE password_reset_otps SET verified_at = NOW() WHERE id = ?",
            [records[0].id]
        );

        const resetToken = jwt.sign(
            {
                userId: users[0].id,
                otpId: records[0].id,
                purpose: "password_reset"
            },
            process.env.JWT_SECRET,
            { expiresIn: "10m" }
        );

        res.json({
            success: true,
            message: "OTP verified successfully",
            resetToken
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "OTP verification failed"
        });
    }
};


// 4. RESET PASSWORD API
exports.resetPassword = async (req, res) => {
    try {
        const { resetToken, newPassword, confirmPassword } = req.body;

        if (!resetToken || !newPassword || !confirmPassword) {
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

        const decoded = jwt.verify(
            resetToken,
            process.env.JWT_SECRET
        );

        if (decoded.purpose !== "password_reset") {
            return res.status(401).json({
                success: false,
                message: "Invalid reset token"
            });
        }

        const [records] = await db.query(
            `SELECT * FROM password_reset_otps
             WHERE id = ? AND user_id = ?
             AND verified_at IS NOT NULL
             AND used_at IS NULL
             AND expires_at > NOW()`,
            [decoded.otpId, decoded.userId]
        );

        if (records.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Reset session expired or already used"
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db.query(
            "UPDATE users SET password = ? WHERE id = ?",
            [hashedPassword, decoded.userId]
        );

        await db.query(
            "UPDATE password_reset_otps SET used_at = NOW() WHERE id = ?",
            [decoded.otpId]
        );

        res.json({
            success: true,
            message: "Password reset successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(401).json({
            success: false,
            message: "Invalid or expired reset session"
        });
    }
};