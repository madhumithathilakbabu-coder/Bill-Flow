import { NavLink, Outlet, useOutletContext } from "react-router-dom";
import {
    Activity, Bell, ChartNoAxesCombined, CircleUserRound, FileText,
    KeyRound, LayoutDashboard, List, LogOut, Package, Palette,
    ReceiptText, Settings, ShieldCheck, SlidersHorizontal, UsersRound,
    WalletCards, Workflow
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import DynamicMenu from "../../dynamic/DynamicMenu";
import WorkspaceConfiguredNavigation from "./WorkspaceConfiguredNavigation";

const links = [
    { to: "/workspace/dashboard", label: "Overview", Icon: LayoutDashboard },
    { to: "/workspace/customers", label: "Customers", Icon: UsersRound },
    { to: "/workspace/products", label: "Products & services", Icon: Package },
    { to: "/workspace/invoices", label: "Invoices", Icon: ReceiptText },
    { to: "/workspace/payments", label: "Payments", Icon: WalletCards },
    { to: "/workspace/reports", label: "Reports", Icon: ChartNoAxesCombined },
    { to: "/workspace/notifications", label: "Notifications", Icon: Bell },
    { to: "/workspace/profile", label: "My profile", Icon: CircleUserRound }
];

const adminLinks = [
    { to: "/workspace/users", label: "User management", Icon: UsersRound },
    { to: "/workspace/roles", label: "Role management", Icon: ShieldCheck },
    { to: "/workspace/permissions", label: "Permissions", Icon: KeyRound },
    { to: "/workspace/modules", label: "Module management", Icon: Package },
    { to: "/workspace/menus", label: "Menu management", Icon: List },
    { to: "/workspace/branding", label: "Branding & appearance", Icon: Palette },
    { to: "/workspace/workflows", label: "Workflow settings", Icon: Workflow },
    { to: "/workspace/invoice-settings", label: "Invoice settings", Icon: FileText },
    { to: "/workspace/billing-settings", label: "Billing settings", Icon: WalletCards },
    { to: "/workspace/settings", label: "General settings", Icon: Settings },
    { to: "/workspace/custom-fields", label: "Custom fields", Icon: SlidersHorizontal },
    { to: "/workspace/audit-logs", label: "Audit activity", Icon: Activity }
];

export default function WorkspaceBusinessLayout() {
    const { branding } = useOutletContext();
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const workspace = JSON.parse(localStorage.getItem("selectedWorkspace") || "null");
    const canConfigureWorkspace = user.is_super_admin || workspace?.role_name === "Workspace Admin";
    const excludedNavigationPaths = [...links, ...adminLinks].map((link) => link.to);

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("selectedWorkspace");
        navigate("/login");
    };

    return (
        <div className="business-shell">
            <aside className="business-sidebar">
                <button className="business-brand" onClick={() => navigate("/workspace/dashboard")}>
                    {branding.logo_url ? (
                        <img src={branding.logo_url} alt="" />
                    ) : (
                        <span className="business-brand-mark">{branding.workspace_name?.slice(0, 1) || "W"}</span>
                    )}
                    <span>{branding.workspace_name || "Workspace"}</span>
                </button>
                <p className="business-sidebar-caption">BUSINESS OPERATIONS</p>
                <nav aria-label="Workspace navigation">
                    {links.map(({ to, label, Icon }) => (
                        <NavLink key={to} to={to} className={({ isActive }) => `business-nav-link${isActive ? " active" : ""}`}>
                            <Icon size={18} />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                    <DynamicMenu />
                    <WorkspaceConfiguredNavigation excludedPaths={excludedNavigationPaths} />
                    {canConfigureWorkspace && (
                        <>
                            <p className="business-sidebar-caption">ADMINISTRATION</p>
                            {adminLinks.map(({ to, label, Icon }) => (
                                <NavLink key={to} to={to} className={({ isActive }) => `business-nav-link${isActive ? " active" : ""}`}>
                                    <Icon size={18} />
                                    <span>{label}</span>
                                </NavLink>
                            ))}
                        </>
                    )}
                </nav>
                <button type="button" className="business-logout" onClick={logout}>
                    <LogOut size={17} /> Sign out
                </button>
            </aside>
            <div className="business-main">
                <header className="business-topbar">
                    <div className="business-workspace-label">
                        <span className="business-status-dot" />
                        {branding.workspace_name || "Active workspace"}
                    </div>
                    <div className="business-user">
                        <span className="business-avatar">{(user.name || "U").slice(0, 1).toUpperCase()}</span>
                        <span>{user.name || "Workspace user"}</span>
                    </div>
                </header>
                <main className="business-content">
                    <Outlet context={{ branding }} />
                </main>
            </div>
        </div>
    );
}
