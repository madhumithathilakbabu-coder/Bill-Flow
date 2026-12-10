import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import api from "../../services/api";

function getWorkspaceId() {
    try {
        return JSON.parse(localStorage.getItem("selectedWorkspace") || "null")?.workspace_id;
    } catch {
        return null;
    }
}

export default function WorkspaceConfiguredNavigation({ excludedPaths = [] }) {
    const [menus, setMenus] = useState([]);
    const [error, setError] = useState("");
    const workspaceId = getWorkspaceId();

    useEffect(() => {
        if (!workspaceId) return;
        api.get(`/workspace-navigation/${workspaceId}`)
            .then((response) => setMenus(response.data.menus || []))
            .catch((requestError) => {
                setError(requestError.response?.data?.message || "Workspace menus are unavailable.");
                console.error("Unable to load configured navigation:", requestError);
            });
    }, [workspaceId]);

    const links = menus.filter((menu) =>
        menu.menu_path?.startsWith("/workspace/") &&
        !excludedPaths.includes(menu.menu_path) &&
        menu.menu_path !== "/workspace/modules"
    );
    if (links.length === 0 && !error) return null;
    return (
        <>
            <p className="business-sidebar-caption">WORKSPACE MENUS</p>
            {error && <span className="business-sidebar-error">{error}</span>}
            {links.map((menu) => (
                <NavLink key={menu.id} to={menu.menu_path} className={({ isActive }) => `business-nav-link${isActive ? " active" : ""}`}>
                    <LayoutGrid size={18} />
                    <span>{menu.menu_name}</span>
                </NavLink>
            ))}
        </>
    );
}
