import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Lock, Eye, EyeOff, CheckCircle } from "lucide-react";
import api from "../../services/api";

export default function AcceptInvitation() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const token = searchParams.get("token");

    const [formData, setFormData] = useState({
        newPassword: "",
        confirmPassword: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!token) {
            setError("Invitation token is missing.");
            return;
        }

        if (formData.newPassword.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (formData.newPassword !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post("/invitations/accept", {
                token,
                newPassword: formData.newPassword,
                confirmPassword: formData.confirmPassword
            });

            setSuccess(response.data.message);

            setTimeout(() => {
                navigate("/login");
            }, 2000);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to accept invitation."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="invitation-page">
            <div className="invitation-card">

                <div className="invitation-icon">
                    <Lock size={28} />
                </div>

                <h1>Set Your Password</h1>

                <p className="invitation-subtitle">
                    Complete your account setup and access your workspace.
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="invitation-field">
                        <label>New Password</label>

                        <div className="invitation-input">
                            <input
                                type={showPassword ? "text" : "password"}
                                name="newPassword"
                                placeholder="Enter new password"
                                value={formData.newPassword}
                                onChange={handleChange}
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className="invitation-field">
                        <label>Confirm Password</label>

                        <input
                            type="password"
                            name="confirmPassword"
                            placeholder="Confirm your password"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {error && (
                        <div className="invitation-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="invitation-success">
                            <CheckCircle size={18} />
                            {success}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="invitation-submit"
                        disabled={loading}
                    >
                        {loading ? "Setting Password..." : "Set Password"}
                    </button>

                </form>

                <p className="invitation-footer">
                    BillFlow Workspace Management
                </p>

            </div>
        </div>
    );
}