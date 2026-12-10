import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import api from "../../services/api";
import AuthLayout from "../../components/AuthLayout";

function ForgotPassword() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setLoading(true);

        try {
            const response = await api.post("/auth/forgot-password", {
                email
            });

            sessionStorage.setItem("resetEmail", email);

            setMessage(response.data.message);

            navigate("/verify-otp");

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to process your request. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Recover Your Account"
            subtitle="Don't worry! It happens. Enter your registered email to receive a verification code."
        >
            <form className="auth-card" onSubmit={handleSubmit}>

                <label>Email Address</label>

                <input
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Sending..." : "Send Verification Code"}
                </button>

                {message && <p>{message}</p>}

                <Link to="/login">
                    <ArrowLeft size={15} style={{ display: "inline", marginRight: "6px" }} />
                    Back to Login
                </Link>

            </form>
        </AuthLayout>
    );
}

export default ForgotPassword;