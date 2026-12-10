import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Plus,
    Search,
    RefreshCw,
    Edit,
    Layers,
    CheckCircle,
    XCircle,
    Settings,
    Power
} from "lucide-react";

import api from "../../services/api";

function ModuleManagement() {
    const navigate = useNavigate();

    const [modules, setModules] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [status, setStatus] = useState("All");
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [error, setError] = useState("");

    // Fetch modules
    const fetchModules = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/modules");
            setModules(response.data.modules || []);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load modules."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchModules();
    }, []);

    // Get unique categories
    const categories = [
        "All",
        ...new Set(
            modules
                .map((module) => module.category)
                .filter(Boolean)
        )
    ];

    // Search and filters
    const filteredModules = modules.filter((module) => {
        const matchesSearch =
            module.module_name.toLowerCase().includes(search.toLowerCase()) ||
            module.module_key.toLowerCase().includes(search.toLowerCase());

        const matchesCategory =
            category === "All" || module.category === category;

        const matchesStatus =
            status === "All" || module.status === status;

        return matchesSearch && matchesCategory && matchesStatus;
    });

    // Change status
    const handleStatusChange = async (module) => {
        const newStatus =
            module.status === "active" ? "inactive" : "active";

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus} "${module.module_name}"?`
        );

        if (!confirmed) return;

        try {
            setUpdatingId(module.id);
            setError("");

            await api.patch(`/modules/${module.id}/status`, {
                status: newStatus
            });

            setModules((previous) =>
                previous.map((item) =>
                    item.id === module.id
                        ? { ...item, status: newStatus }
                        : item
                )
            );

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to update module status."
            );
        } finally {
            setUpdatingId(null);
        }
    };

    const activeCount = modules.filter(
        (module) => module.status === "active"
    ).length;

    const inactiveCount = modules.filter(
        (module) => module.status === "inactive"
    ).length;

    const draftCount = modules.filter(
        (module) => module.status === "draft"
    ).length;

    return (
        <div className="page-container module-management">

            {/* Header */}
            <div className="module-page-header">
                <div>
                    <h1>Module Management</h1>
                    <p>
                        Create, configure and manage application modules.
                    </p>
                </div>

                <button
                    className="module-create-btn"
                    onClick={() => navigate("/super-admin/module-builder")}
                >
                    <Plus size={18} />
                    Create Module
                </button>
            </div>

            {/* Statistics */}
            <div className="module-stats-grid">

                <div className="module-stat-card">
                    <div className="module-stat-icon total">
                        <Layers size={21} />
                    </div>
                    <div>
                        <p>Total Modules</p>
                        <h2>{modules.length}</h2>
                    </div>
                </div>

                <div className="module-stat-card">
                    <div className="module-stat-icon active">
                        <CheckCircle size={21} />
                    </div>
                    <div>
                        <p>Active</p>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="module-stat-card">
                    <div className="module-stat-icon inactive">
                        <XCircle size={21} />
                    </div>
                    <div>
                        <p>Inactive</p>
                        <h2>{inactiveCount}</h2>
                    </div>
                </div>

                <div className="module-stat-card">
                    <div className="module-stat-icon draft">
                        <Settings size={21} />
                    </div>
                    <div>
                        <p>Drafts</p>
                        <h2>{draftCount}</h2>
                    </div>
                </div>

            </div>

            {/* Error */}
            {error && (
                <div className="module-error">
                    {error}
                </div>
            )}

            {/* Filters */}
            <div className="module-filter-card">

                <div className="module-search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search modules by name or key..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                >
                    {categories.map((item) => (
                        <option key={item} value={item}>
                            {item === "All" ? "All Categories" : item}
                        </option>
                    ))}
                </select>

                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="All">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="draft">Draft</option>
                </select>

                <button
                    className="module-refresh-btn"
                    onClick={fetchModules}
                    disabled={loading}
                    title="Refresh modules"
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "refresh-spinning" : ""}
                    />
                </button>

            </div>

            {/* Module List */}
            <div className="module-list-heading">
                <div>
                    <h3>Available Modules</h3>
                    <p>
                        Showing {filteredModules.length} of {modules.length} modules
                    </p>
                </div>
            </div>

            {loading ? (

                <div className="module-loading">
                    <RefreshCw size={25} className="refresh-spinning" />
                    <p>Loading modules...</p>
                </div>

            ) : filteredModules.length === 0 ? (

                <div className="module-empty">
                    <Layers size={38} />
                    <h3>No Modules Found</h3>
                    <p>
                        Create a module or change your search filters.
                    </p>
                    <button
                        onClick={() => navigate("/super-admin/module-builder")}
                    >
                        <Plus size={16} />
                        Create Your First Module
                    </button>
                </div>

            ) : (

                <div className="module-cards-grid">

                    {filteredModules.map((module) => (

                        <div className="module-card" key={module.id}>

                            <div className="module-card-top">

                                <div className="module-card-icon">
                                    <Layers size={23} />
                                </div>

                                <span className={`module-status-badge ${module.status}`}>
                                    {module.status}
                                </span>

                            </div>

                            <div className="module-card-content">

                                <h3>{module.module_name}</h3>

                                <p className="module-card-key">
                                    {module.module_key}
                                </p>

                                <p className="module-card-description">
                                    {module.description || "No description provided."}
                                </p>

                                <div className="module-category">
                                    {module.category || "Uncategorized"}
                                </div>

                            </div>

                            <div className="module-capabilities">
                                {module.supports_create === 1 && (
                                    <span>Create</span>
                                )}
                                {module.supports_read === 1 && (
                                    <span>Read</span>
                                )}
                                {module.supports_update === 1 && (
                                    <span>Update</span>
                                )}
                                {module.supports_delete === 1 && (
                                    <span>Delete</span>
                                )}
                                {module.supports_archive === 1 && (
                                    <span>Archive</span>
                                )}
                            </div>

                            <div className="module-card-actions">

                                <button
                                    className="module-edit-btn"
                                    onClick={() =>
                                        navigate(
                                            `/super-admin/module-builder?id=${module.id}`
                                        )
                                    }
                                >
                                    <Edit size={15} />
                                    Edit
                                </button>

                                <button
                                    className={`module-toggle-btn ${
                                        module.status === "active"
                                            ? "deactivate"
                                            : "activate"
                                    }`}
                                    disabled={updatingId === module.id}
                                    onClick={() => handleStatusChange(module)}
                                >
                                    <Power size={15} />
                                    {updatingId === module.id
                                        ? "Updating..."
                                        : module.status === "active"
                                            ? "Deactivate"
                                            : "Activate"}
                                </button>

                            </div>

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
}

export default ModuleManagement;