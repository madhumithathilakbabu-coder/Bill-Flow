import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
    Users,
    Package,
    Receipt,
    Palette,
    ShieldCheck,
    FileText,
    ArrowUpRight,
    Building2
} from "lucide-react";
import api from "../../services/api";

const todayDisplay = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

export default function WorkspaceDashboard() {
    const navigate = useNavigate();
    const { branding } = useOutletContext();
    const [overview, setOverview] = useState(null);
    const [overviewError, setOverviewError] = useState("");

    const selectedWorkspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "null"
    );

    const user = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    const workspaceName =
        branding.workspace_name || selectedWorkspace?.workspace_name || "My Workspace";

    useEffect(() => {
        api.get(`/business/${selectedWorkspace?.workspace_id}/reports`)
            .then((response) => setOverview(response.data.summary))
            .catch((error) => setOverviewError(error.response?.data?.message || "Unable to load business overview."));
    }, [selectedWorkspace?.workspace_id]);

    const stats = [
        {
            title: "Customers",
            value: overview?.customers ?? "—",
            icon: Users,
            description: "Active customer accounts"
        },
        {
            title: "Products & services",
            value: overview?.products ?? "—",
            icon: Package,
            description: "Available to invoice"
        },
        {
            title: "Total Invoices",
            value: overview?.invoices ?? "—",
            icon: Receipt,
            description: "Invoice overview"
        },
        {
            title: "Pending Payments",
            value: overview ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(overview.outstanding) : "—",
            icon: FileText,
            description: "Payment overview"
        }
    ];

    const quickActions = [
        {
            title: "Manage Users",
            description: "Add and manage workspace members",
            icon: Users,
            path: "/workspace/users"
        },
        {
            title: "Customize Branding",
            description: "Configure your business appearance",
            icon: Palette,
            path: "/workspace/branding"
        },
        {
            title: "Manage Roles",
            description: "Configure employee access",
            icon: ShieldCheck,
            path: "/workspace/roles"
        },
        {
            title: "Invoice Settings",
            description: "Configure invoice preferences",
            icon: FileText,
            path: "/workspace/invoice-settings"
        }
    ];

    return (
        <section className="workspace-dashboard-content business-dashboard-content">

                    {/* WELCOME */}
                    <div className="workspace-dashboard-welcome">
                        <div>
                            <h1>Welcome, {user.name || "Admin"}!</h1>
                            <p>
                                Here's an overview of your workspace.
                                Manage your business from one place.
                            </p>
                        </div>

                        <div className="workspace-dashboard-date">
                            {todayDisplay}
                        </div>
                    </div>

                    {/* WORKSPACE INFO */}
                    <div className="workspace-info-banner">
                        <div className="workspace-info-icon">
                            <Building2 size={25} />
                        </div>

                        <div>
                            <span>ACTIVE WORKSPACE</span>
                            <h3>{workspaceName}</h3>
                            <p>
                                {selectedWorkspace?.business_type || "Business"} 
                                {" "} · {" "}
                                {selectedWorkspace?.role_name || "Workspace Admin"}
                            </p>
                        </div>

                        <button
                            onClick={() => navigate("/workspace-selection")}
                        >
                            Switch Workspace
                            <ArrowUpRight size={17} />
                        </button>
                    </div>

                    {overviewError && <div className="business-alert error">{overviewError}</div>}

                    {/* STATISTICS */}
                    <div className="workspace-dashboard-section-title">
                        <h2>Business Overview</h2>
                        <span>Workspace statistics</span>
                    </div>

                    <div className="workspace-stat-grid">
                        {stats.map((stat) => {
                            const Icon = stat.icon;

                            return (
                                <div className="workspace-stat-card" key={stat.title}>
                                    <div className="workspace-stat-icon">
                                        <Icon size={22} />
                                    </div>

                                    <h3>{stat.value}</h3>
                                    <strong>{stat.title}</strong>
                                    <p>{stat.description}</p>
                                </div>
                            );
                        })}
                    </div>

                    {/* QUICK ACTIONS */}
                    <div className="workspace-dashboard-section-title">
                        <h2>Quick Actions</h2>
                        <span>Manage your workspace</span>
                    </div>

                    <div className="workspace-quick-grid">
                        {quickActions.map((action) => {
                            const Icon = action.icon;

                            return (
                                <button
                                    className="workspace-quick-card"
                                    key={action.title}
                                    onClick={() => navigate(action.path)}
                                >
                                    <div className="workspace-quick-icon">
                                        <Icon size={22} />
                                    </div>

                                    <div>
                                        <h3>{action.title}</h3>
                                        <p>{action.description}</p>
                                    </div>

                                    <ArrowUpRight size={18} />
                                </button>
                            );
                        })}
                    </div>

        </section>
    );
}