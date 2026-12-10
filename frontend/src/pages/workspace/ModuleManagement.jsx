import "./ModuleManagement.css";
import { useEffect, useState } from "react";
import api from "../../services/api";
import {
    Package,
    Power
} from "lucide-react";

export default function ModuleManagement() {
    const selectedWorkspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "null"
    );

    const workspaceId = selectedWorkspace?.workspace_id;

    const [modules, setModules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);

    const fetchModules = async () => {
        try {
            const response = await api.get(
                `/workspace-modules/${workspaceId}`
            );

            setModules(response.data.modules || []);
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to load modules"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (workspaceId) {
            fetchModules();
        } else {
            setLoading(false);
        }
    }, [workspaceId]);

    const toggleModule = async (module) => {
        const newStatus = !Number(module.is_enabled);

        try {
            setUpdating(module.module_id);

            await api.patch(
                `/workspace-modules/${workspaceId}/${module.module_id}`,
                {
                    is_enabled: newStatus
                }
            );

            setModules(previous =>
                previous.map(item =>
                    item.module_id === module.module_id
                        ? { ...item, is_enabled: newStatus ? 1 : 0 }
                        : item
                )
            );

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to update module"
            );
        } finally {
            setUpdating(null);
        }
    };

    if (loading) {
        return <div className="module-loading">Loading modules...</div>;
    }

    if (!workspaceId) {
        return <div className="module-loading">Please select a workspace first.</div>;
    }

    return (
        <div className="module-page">

            <div className="module-header">
                <div>
                    <h1>Module Management</h1>
                    <p>Manage the modules available in your workspace.</p>
                </div>

                <div className="module-count">
                    <Package size={20} />
                    {modules.length} Modules
                </div>
            </div>

            <div className="module-grid">

                {modules.map(module => (
                    <div className="module-card" key={module.module_id}>

                        <div className="module-card-top">
                            <div className="module-icon">
                                <Package size={23} />
                            </div>

                            <span className={
                                Number(module.is_enabled)
                                    ? "module-status enabled"
                                    : "module-status disabled"
                            }>
                                {Number(module.is_enabled)
                                    ? "Enabled"
                                    : "Disabled"}
                            </span>
                        </div>

                        <h3>{module.module_name}</h3>

                        <p>
                            {module.description ||
                                "No description available."}
                        </p>

                        <div className="module-category">
                            {module.category || "General"}
                        </div>

                        <button
                            className={
                                Number(module.is_enabled)
                                    ? "module-toggle disable"
                                    : "module-toggle enable"
                            }
                            disabled={updating === module.module_id}
                            onClick={() => toggleModule(module)}
                        >
                            <Power size={16} />

                            {updating === module.module_id
                                ? "Updating..."
                                : Number(module.is_enabled)
                                    ? "Disable Module"
                                    : "Enable Module"}
                        </button>

                    </div>
                ))}

                {modules.length === 0 && (
                    <div className="module-empty">
                        No active modules are available.
                    </div>
                )}

            </div>
        </div>
    );
}