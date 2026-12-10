import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import api from "../../services/api";
import AuthLayout from "../../components/AuthLayout";

function ResetPassword() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        newPassword: "",
        confirmPassword: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleReset = async (e) => {
        e.preventDefault();

        setMessage("");

        if (form.newPassword.length < 8) {
            setMessage("Password must contain at least 8 characters.");
            return;
        }

        if (form.newPassword !== form.confirmPassword) {
            setMessage("Passwords do not match.");
            return;
        }

        const resetToken = sessionStorage.getItem("resetToken");

        if (!resetToken) {
            setMessage("Your reset session has expired. Please verify your OTP again.");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post("/auth/reset-password", {
                resetToken,
                newPassword: form.newPassword,
                confirmPassword: form.confirmPassword
            });

            sessionStorage.removeItem("resetToken");
            sessionStorage.removeItem("resetEmail");

            setMessage(response.data.message);

            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Password reset failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create New Password"
            subtitle="Your identity has been verified. Set a new password for your account."
        >
            <form className="auth-card" onSubmit={handleReset}>

                <label>New Password</label>

                <input
                    type="password"
                    placeholder="Enter new password"
                    minLength={8}
                    value={form.newPassword}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            newPassword: e.target.value
                        })
                    }
                    required
                />

                <label>Confirm Password</label>

                <input
                    type="password"
                    placeholder="Confirm your new password"
                    minLength={8}
                    value={form.confirmPassword}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            confirmPassword: e.target.value
                        })
                    }
                    required
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Updating..." : "Reset Password"}
                </button>

                <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    margin: "16px 0",
                    color: "#8990a2",
                    fontSize: "12px"
                }}>
                    <LockKeyhole size={15} />
                    Use at least 8 characters.
                </div>

                {message && <p>{message}</p>}

                <Link to="/login">
                    <ArrowLeft size={15} style={{ display: "inline", marginRight: "6px" }} />
                    Back to Login
                </Link>

            </form>
        </AuthLayout>
    );
}

export default ResetPassword;