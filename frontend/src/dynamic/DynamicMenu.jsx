import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Boxes } from "lucide-react";
import api from "../services/api";

function getWorkspaceId() {
    try {
        return JSON.parse(localStorage.getItem("selectedWorkspace") || "null")?.workspace_id;
    } catch {
        return null;
    }
}

export default function DynamicMenu() {
    const [modules, setModules] = useState([]);
    const [error, setError] = useState("");
    const workspaceId = getWorkspaceId();

    useEffect(() => {
        if (!workspaceId) return;
        api.get(`/dynamic/${workspaceId}/modules`)
            .then((response) => setModules(response.data.modules || []))
            .catch((requestError) => {
                setError(requestError.response?.data?.message || "Module navigation is unavailable.");
                console.error("Unable to load workspace modules:", requestError);
            });
    }, [workspaceId]);

    const builtInKeys = new Set(["customers", "products", "invoices", "payments", "reports", "notifications", "profile"]);
    const configurableModules = modules.filter((module) => !builtInKeys.has(module.module_key));
    if (configurableModules.length === 0 && !error) return null;
    return (
        <>
            <p className="business-sidebar-caption">CONFIGURABLE MODULES</p>
            {error && <span className="business-sidebar-error">{error}</span>}
            {configurableModules.map((module) => (
                <NavLink key={module.id} to={`/workspace/modules/${module.module_key}`} className={({ isActive }) => `business-nav-link${isActive ? " active" : ""}`}>
                    <Boxes size={18} />
                    <span>{module.module_name}</span>
                </NavLink>
            ))}
        </>
    );
}