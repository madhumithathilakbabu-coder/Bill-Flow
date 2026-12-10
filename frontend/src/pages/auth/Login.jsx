import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import AuthLayout from "../../components/AuthLayout";

function Login() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setMessage("");
        setLoading(true);

        try {
            // Send login details to backend
            const response = await api.post("/auth/login", form);

            console.log("LOGIN RESPONSE:", response.data);

            const { token, user } = response.data;

            // Validate login response
            if (!token || !user) {
                setMessage("Invalid login response from server");
                return;
            }

            console.log("USER ROLE:", user.is_super_admin);

            // Save login information
            localStorage.setItem("token", token);
            localStorage.setItem("user", JSON.stringify(user));

            // Redirect based on user role
            if (user.is_super_admin) {
                navigate("/super-admin/dashboard", {
                    replace: true
                });
            } else {
                navigate("/workspace-selection", {
                    replace: true
                });
            }

        } catch (error) {
            console.error("LOGIN ERROR:", error);

            setMessage(
                error.response?.data?.message ||
                "Login failed. Please check your credentials."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome Back"
            subtitle="Enter your credentials to access your workspace."
        >
            <form className="auth-card" onSubmit={handleLogin}>

                <input
                    type="email"
                    placeholder="Email Address"
                    required
                    value={form.email}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            email: e.target.value
                        })
                    }
                />

                <input
                    type="password"
                    placeholder="Password"
                    required
                    value={form.password}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            password: e.target.value
                        })
                    }
                />

                <div className="forgot-link">
                    <Link to="/forgot-password">
                        Forgot Password?
                    </Link>
                </div>

                <button type="submit" disabled={loading}>
                    {loading ? "Signing In..." : "Sign In"}
                </button>

                {message && (
                    <p className="error-message">
                        {message}
                    </p>
                )}

            </form>
        </AuthLayout>
    );
}

export default Login;