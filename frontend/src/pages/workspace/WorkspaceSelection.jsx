import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Building2,
    ArrowRight,
    RefreshCw,
    LogOut,
    BriefcaseBusiness
} from "lucide-react";
import api from "../../services/api";
import { usePlatformBranding } from "../../components/platformBrandingStore";

const currentYear = new Date().getFullYear();

export default function WorkspaceSelection() {
    const navigate = useNavigate();
    const { branding } = usePlatformBranding();

    const [workspaces, setWorkspaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchWorkspaces = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/workspace-selection");

            setWorkspaces(response.data.workspaces || []);

        } catch (err) {
            console.error("Workspace loading error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load your workspaces."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWorkspaces();
    }, []);

    const handleWorkspaceSelect = (workspace) => {
        // Store the selected workspace for frontend context.
        // Backend APIs must independently verify membership.
        localStorage.setItem(
            "selectedWorkspace",
            JSON.stringify(workspace)
        );

        navigate("/workspace/dashboard");
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("selectedWorkspace");

        navigate("/login");
    };

    return (
        <div className="workspace-selection-page">

            <header className="workspace-selection-header">
                <div className="workspace-brand">
                    <div className="workspace-brand-icon">
                        {branding.logo_url
                            ? <img src={branding.logo_url} alt="" />
                            : <Building2 size={23} />}
                    </div>
                    <span>{branding.platform_name}</span>
                </div>

                <button
                    className="workspace-logout-btn"
                    onClick={handleLogout}
                >
                    <LogOut size={17} />
                    Logout
                </button>
            </header>

            <main className="workspace-selection-content">

                <div className="workspace-welcome">
                    <span className="workspace-eyebrow">
                        WORKSPACE PORTAL
                    </span>

                    <h1>Select Your Workspace</h1>

                    <p>
                        Welcome to {branding.platform_name}. Choose a workspace
                        to continue to your business dashboard.
                    </p>
                </div>

                <div className="workspace-list-heading">
                    <div>
                        <h2>Your Workspaces</h2>
                        <p>
                            Select one of your assigned workspaces.
                        </p>
                    </div>

                    <button
                        className="workspace-refresh-btn"
                        onClick={fetchWorkspaces}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <div className="workspace-loading">
                        Loading your workspaces...
                    </div>
                ) : error ? (
                    <div className="workspace-error">
                        <p>{error}</p>
                        <button onClick={fetchWorkspaces}>
                            Try Again
                        </button>
                    </div>
                ) : workspaces.length === 0 ? (
                    <div className="workspace-empty">
                        <Building2 size={42} />
                        <h3>No Active Workspaces</h3>
                        <p>
                            You currently don't have access to
                            any active workspace.
                        </p>
                    </div>
                ) : (
                    <div className="workspace-grid">

                        {workspaces.map((workspace) => (
                            <div
                                className="workspace-card"
                                key={workspace.workspace_id}
                            >
                                <div className="workspace-card-top">
                                    <div className="workspace-card-icon">
                                        <BriefcaseBusiness size={24} />
                                    </div>

                                    <span className="workspace-status">
                                        Active
                                    </span>
                                </div>

                                <h3>{workspace.workspace_name}</h3>

                                <p className="workspace-business-type">
                                    {workspace.business_type || "Business"}
                                </p>

                                <div className="workspace-role">
                                    <span>Your Role</span>
                                    <strong>
                                        {workspace.role_name || "Workspace Member"}
                                    </strong>
                                </div>

                                <button
                                    className="workspace-enter-btn"
                                    onClick={() =>
                                        handleWorkspaceSelect(workspace)
                                    }
                                >
                                    Open Workspace
                                    <ArrowRight size={17} />
                                </button>
                            </div>
                        ))}

                    </div>
                )}

            </main>

            <footer className="workspace-selection-footer">
                © {currentYear} {branding.platform_name}. All rights reserved.
            </footer>

        </div>
    );
}