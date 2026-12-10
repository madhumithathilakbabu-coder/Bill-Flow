import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    Save,
    X,
    Layers,
    FileText,
    Settings,
    ShieldCheck
} from "lucide-react";

import api from "../../services/api";

function ModuleBuilder() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const moduleId = searchParams.get("id");
    const isEditing = Boolean(moduleId);

    const initialForm = {
        module_name: "",
        module_key: "",
        category: "",
        description: "",
        icon: "Layers",
        supports_create: true,
        supports_read: true,
        supports_update: true,
        supports_delete: true,
        supports_archive: false,
        status: "draft"
    };

    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(isEditing);
    const [error, setError] = useState("");

    // Generate module key automatically
    const generateModuleKey = (value) => {
        return value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");
    };

    // Handle input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "module_name" && !isEditing
                ? { module_key: generateModuleKey(value) }
                : {})
        }));
    };

    // Handle capability switches
    const handleToggle = (name) => {
        setForm((previous) => ({
            ...previous,
            [name]: !previous[name]
        }));
    };

    // Fetch existing module
    useEffect(() => {
        if (!moduleId) return;

        const fetchModule = async () => {
            try {
                setFetching(true);
                setError("");

                const response = await api.get(`/modules/${moduleId}`);
                const data = response.data.module;

                setForm({
                    module_name: data.module_name || "",
                    module_key: data.module_key || "",
                    category: data.category || "",
                    description: data.description || "",
                    icon: data.icon || "Layers",
                    supports_create: Boolean(data.supports_create),
                    supports_read: Boolean(data.supports_read),
                    supports_update: Boolean(data.supports_update),
                    supports_delete: Boolean(data.supports_delete),
                    supports_archive: Boolean(data.supports_archive),
                    status: data.status || "draft"
                });

            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load module details."
                );
            } finally {
                setFetching(false);
            }
        };

        fetchModule();
    }, [moduleId]);

    // Save module
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (!form.module_name.trim() || !form.module_key.trim()) {
            setError("Module name and module key are required.");
            return;
        }

        if (!form.supports_read) {
            setError("Read access must be enabled for a module.");
            return;
        }

        try {
            setLoading(true);

            if (isEditing) {
                await api.put(`/modules/${moduleId}`, form);
            } else {
                await api.post("/modules", form);
            }

            navigate("/super-admin/modules");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to save module. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        navigate("/super-admin/modules");
    };

    if (fetching) {
        return (
            <div className="builder-loading">
                Loading module details...
            </div>
        );
    }

    return (
        <div className="page-container module-builder">

            {/* Header */}
            <div className="builder-page-header">

                <div>
                    <button
                        className="builder-back-btn"
                        onClick={handleCancel}
                    >
                        <ArrowLeft size={16} />
                        Back to Modules
                    </button>

                    <h1>
                        {isEditing ? "Edit Module" : "Create New Module"}
                    </h1>

                    <p>
                        Configure your application module and its capabilities.
                    </p>
                </div>

            </div>

            {error && (
                <div className="builder-error">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>

                {/* Basic Information */}
                <div className="builder-section">

                    <div className="builder-section-title">
                        <div className="builder-title-icon">
                            <Layers size={20} />
                        </div>

                        <div>
                            <h3>Basic Information</h3>
                            <p>Define the identity of your module.</p>
                        </div>
                    </div>

                    <div className="builder-form-grid">

                        <div className="builder-form-group">
                            <label>Module Name *</label>

                            <input
                                type="text"
                                name="module_name"
                                placeholder="Example: Customer Management"
                                value={form.module_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="builder-form-group">
                            <label>Module Key *</label>

                            <input
                                type="text"
                                name="module_key"
                                placeholder="customer_management"
                                value={form.module_key}
                                onChange={handleChange}
                                required
                                readOnly={!isEditing}
                            />

                            <small>
                                Unique identifier used internally by the application.
                            </small>
                        </div>

                        <div className="builder-form-group">
                            <label>Category *</label>

                            <select
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select Category</option>
                                <option value="Business">Business</option>
                                <option value="Finance">Finance</option>
                                <option value="Administration">Administration</option>
                                <option value="Reports">Reports</option>
                                <option value="Communication">Communication</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div className="builder-form-group">
                            <label>Icon Name</label>

                            <select
                                name="icon"
                                value={form.icon}
                                onChange={handleChange}
                            >
                                <option value="Layers">Layers</option>
                                <option value="Users">Users</option>
                                <option value="Building2">Building</option>
                                <option value="FileText">File Text</option>
                                <option value="ShoppingCart">Shopping Cart</option>
                                <option value="CreditCard">Credit Card</option>
                                <option value="BarChart">Bar Chart</option>
                                <option value="Settings">Settings</option>
                            </select>
                        </div>

                        <div className="builder-form-group full-width">
                            <label>Description</label>

                            <textarea
                                name="description"
                                placeholder="Explain what this module will be used for..."
                                value={form.description}
                                onChange={handleChange}
                                rows={4}
                            />
                        </div>

                    </div>

                </div>

                {/* Module Capabilities */}
                <div className="builder-section">

                    <div className="builder-section-title">
                        <div className="builder-title-icon">
                            <ShieldCheck size={20} />
                        </div>

                        <div>
                            <h3>Module Capabilities</h3>
                            <p>Choose which operations this module supports.</p>
                        </div>
                    </div>

                    <div className="builder-capabilities-grid">

                        {[
                            {
                                key: "supports_create",
                                title: "Create",
                                description: "Allow new records to be created."
                            },
                            {
                                key: "supports_read",
                                title: "Read",
                                description: "Allow records to be viewed."
                            },
                            {
                                key: "supports_update",
                                title: "Update",
                                description: "Allow existing records to be modified."
                            },
                            {
                                key: "supports_delete",
                                title: "Delete",
                                description: "Allow records to be deleted."
                            },
                            {
                                key: "supports_archive",
                                title: "Archive",
                                description: "Allow records to be archived."
                            }
                        ].map((item) => (

                            <div className="builder-capability" key={item.key}>

                                <div>
                                    <h4>{item.title}</h4>
                                    <p>{item.description}</p>
                                </div>

                                <button
                                    type="button"
                                    className={`builder-switch ${
                                        form[item.key] ? "enabled" : ""
                                    }`}
                                    onClick={() => handleToggle(item.key)}
                                    aria-label={`Toggle ${item.title}`}
                                    aria-pressed={form[item.key]}
                                >
                                    <span></span>
                                </button>

                            </div>

                        ))}

                    </div>

                </div>

                {/* Module Status */}
                <div className="builder-section">

                    <div className="builder-section-title">
                        <div className="builder-title-icon">
                            <Settings size={20} />
                        </div>

                        <div>
                            <h3>Module Status</h3>
                            <p>Choose the publication status of this module.</p>
                        </div>
                    </div>

                    <div className="builder-form-group status-select-group">
                        <label>Status</label>

                        <select
                            name="status"
                            value={form.status}
                            onChange={handleChange}
                        >
                            <option value="draft">Draft</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>

                        <small>
                            Draft modules are not yet published.
                        </small>
                    </div>

                </div>

                {/* Footer Actions */}
                <div className="builder-footer">

                    <button
                        type="button"
                        className="builder-cancel-btn"
                        onClick={handleCancel}
                        disabled={loading}
                    >
                        <X size={17} />
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="builder-save-btn"
                        disabled={loading}
                    >
                        <Save size={17} />
                        {loading
                            ? "Saving..."
                            : isEditing
                                ? "Save Changes"
                                : "Create Module"}
                    </button>

                </div>

            </form>

        </div>
    );
}

export default ModuleBuilder;