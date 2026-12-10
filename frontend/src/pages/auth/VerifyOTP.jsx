import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import api from "../../services/api";
import AuthLayout from "../../components/AuthLayout";

function VerifyOTP() {
    const navigate = useNavigate();

    const [otp, setOtp] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const email = sessionStorage.getItem("resetEmail");

    const handleVerify = async (e) => {
        e.preventDefault();

        if (!email) {
            navigate("/forgot-password");
            return;
        }

        setMessage("");
        setLoading(true);

        try {
            const response = await api.post("/auth/verify-otp", {
                email,
                otp
            });

            sessionStorage.setItem(
                "resetToken",
                response.data.resetToken
            );

            navigate("/reset-password");

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Invalid verification code. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Verify Your Identity"
            subtitle="We've generated a verification code for your account. Enter the six-digit code to continue."
        >
            <form className="auth-card" onSubmit={handleVerify}>

                <label>Verification Code</label>

                <input
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    maxLength={6}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, ""))
                    }
                    required
                />

                <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                >
                    {loading ? "Verifying..." : "Verify Code"}
                </button>

                <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "7px",
                    margin: "18px 0",
                    color: "#8990a2",
                    fontSize: "12px"
                }}>
                    <ShieldCheck size={16} />
                    Your verification is secure.
                </div>

                {message && <p>{message}</p>}

                <Link to="/forgot-password">
                    <ArrowLeft size={15} style={{ display: "inline", marginRight: "6px" }} />
                    Back
                </Link>

            </form>
        </AuthLayout>
    );
}

export default VerifyOTP;