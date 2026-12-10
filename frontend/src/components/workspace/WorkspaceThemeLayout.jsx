import { useCallback, useEffect, useMemo, useState } from "react";
import { Outlet, Navigate } from "react-router-dom";
import api from "../../services/api";

const defaults = {
    workspace_name: "Workspace",
    primary_color: "#52785A",
    secondary_color: "#35523A",
    accent_color: "#E6C969",
    background_color: "#F1F7F0",
    surface_color: "#FBFDF9",
    text_color: "#17221A",
    font_family: "Inter",
    theme_mode: "light",
    sidebar_style: "light",
    border_radius: "8px"
};

export default function WorkspaceThemeLayout() {
    const workspace = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem("selectedWorkspace") || "null");
        } catch {
            return null;
        }
    }, []);
    const workspaceId = workspace?.workspace_id;
    const [branding, setBranding] = useState(null);
    const [error, setError] = useState("");

    const loadBranding = useCallback(async () => {
        if (!workspaceId) return;
        try {
            const response = await api.get(`/workspace-branding/${workspaceId}`);
            setError("");
            setBranding({ ...defaults, ...response.data.branding });
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to load workspace branding.");
        }
    }, [workspaceId]);

    useEffect(() => {
        loadBranding();
    }, [loadBranding]);

    if (!workspaceId) return <Navigate to="/workspace-selection" replace />;
    if (error) {
        return (
            <main className="workspace-theme-status">
                <h1>Workspace unavailable</h1>
                <p>{error}</p>
                <button type="button" onClick={loadBranding}>Try again</button>
            </main>
        );
    }
    if (!branding) return <main className="workspace-theme-status">Loading workspace…</main>;

    const sidebarBackground = branding.sidebar_style === "brand"
        ? branding.primary_color
        : branding.sidebar_style === "dark"
            ? branding.secondary_color
            : branding.surface_color;
    const sidebarText = branding.sidebar_style === "light" ? branding.text_color : "#FFFFFF";
    const style = {
        "--workspace-primary": branding.primary_color,
        "--workspace-secondary": branding.secondary_color,
        "--workspace-accent": branding.accent_color,
        "--workspace-background": branding.background_color,
        "--workspace-surface": branding.surface_color,
        "--workspace-text": branding.text_color,
        "--workspace-font": `"${branding.font_family}", "DM Sans", sans-serif`,
        "--workspace-radius": branding.border_radius,
        "--workspace-sidebar-background": sidebarBackground,
        "--workspace-sidebar-text": sidebarText
    };

    return (
        <div className={`workspace-theme workspace-theme-${branding.theme_mode}`} data-workspace-theme style={style}>
            <Outlet context={{ branding }} />
        </div>
    );
}
