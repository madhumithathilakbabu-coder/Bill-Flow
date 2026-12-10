import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    Edit,
    Save,
    X,
    RefreshCw,
    Mail,
    Phone,
    MapPin,
    ShieldCheck,
    Palette
} from "lucide-react";

import PageHeader from "../../components/admin/PageHeader";
import api from "../../services/api";

export default function WorkspaceDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const [workspace, setWorkspace] = useState(null);
    const [form, setForm] = useState({
        workspace_name: "",
        business_type: "",
        admin_name: "",
        admin_email: "",
        phone: "",
        address: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const isEditing = searchParams.get("edit") === "true";

    // Fetch workspace details
    const fetchWorkspace = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(`/workspaces/${id}`);
            const data = response.data.workspace;

            setWorkspace(data);

            setForm({
                workspace_name: data.workspace_name || "",
                business_type: data.business_type || "",
                admin_name: data.admin_contact_name || "",
                admin_email: data.admin_contact_email || "",
                phone: data.phone || "",
                address: data.address || ""
            });

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load workspace"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWorkspace();
    }, [id]);

    // Form changes
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // Edit mode
    const handleEdit = () => {
        setSearchParams({ edit: "true" });
    };

    const handleCancel = () => {
        setSearchParams({});
        fetchWorkspace();
    };

    // Save workspace
    const handleSave = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");

            await api.put(`/workspaces/${id}`, form);

            alert("Workspace updated successfully!");

            setSearchParams({});
            await fetchWorkspace();

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to update workspace"
            );
        } finally {
            setSaving(false);
        }
    };

    // Change status
    const handleStatusChange = async () => {
        if (!workspace) return;

        const newStatus =
            workspace.status === "active" ? "suspended" : "active";

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus} this workspace?`
        );

        if (!confirmed) return;

        try {
            await api.patch(`/workspaces/${id}/status`, {
                status: newStatus
            });

            await fetchWorkspace();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to update workspace status"
            );
        }
    };

    if (loading) {
        return (
            <div className="workspace-details-loading">
                <RefreshCw className="refresh-spinning" size={25} />
                <p>Loading workspace details...</p>
            </div>
        );
    }

    if (error && !workspace) {
        return (
            <div className="workspace-details-error">
                <p>{error}</p>
                <button onClick={() => navigate("/super-admin/workspaces")}>
                    Back to Workspaces
                </button>
            </div>
        );
    }

    if (!workspace) return null;

    return (
        <div className="page-container">

            <PageHeader
                title="Workspace Details"
                subtitle="View and manage workspace information."
            />

            <button
                className="workspace-back-btn"
                onClick={() => navigate("/super-admin/workspaces")}
            >
                <ArrowLeft size={16} />
                Back to Workspaces
            </button>
            <button
                className="details-edit-btn"
                onClick={() => navigate(`/super-admin/workspaces/${id}/branding`)}
            >
                <Palette size={16} />
                Configure workspace brand
            </button>

            {error && (
                <div className="workspace-error">{error}</div>
            )}

            {/* Workspace Header */}
            <div className="details-profile-card">

                <div className="details-profile-left">
                    <div className="details-workspace-icon">
                        <Building2 size={30} />
                    </div>

                    <div>
                        <h2>{workspace.workspace_name}</h2>
                        <p>{workspace.workspace_slug}</p>

                        <span className={`workspace-status status-${workspace.status}`}>
                            <span className="status-dot"></span>
                            {workspace.status}
                        </span>
                    </div>
                </div>

                <div className="details-profile-actions">

                    {!isEditing && (
                        <button
                            className="details-edit-btn"
                            onClick={handleEdit}
                        >
                            <Edit size={16} />
                            Edit Workspace
                        </button>
                    )}

                    <button
                        className={`action-btn ${workspace.status === "active" ? "suspend-btn" : "activate-btn"}`}
                        onClick={handleStatusChange}
                    >
                        {workspace.status === "active"
                            ? "Suspend Workspace"
                            : "Activate Workspace"}
                    </button>

                </div>

            </div>

            {/* Edit Form */}
            {isEditing ? (

                <form className="details-form-card" onSubmit={handleSave}>

                    <div className="details-section-heading">
                        <h3>Edit Workspace Information</h3>
                        <p>Update the business and admin contact details.</p>
                    </div>

                    <div className="form-grid">

                        <div className="form-group">
                            <label>Workspace Name *</label>
                            <input
                                name="workspace_name"
                                value={form.workspace_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Business Type</label>
                            <select
                                name="business_type"
                                value={form.business_type}
                                onChange={handleChange}
                            >
                                <option value="">Select Business Type</option>
                                <option value="Hotel">Hotel</option>
                                <option value="Construction">Construction</option>
                                <option value="Retail">Retail</option>
                                <option value="IT Services">IT Services</option>
                                <option value="Healthcare">Healthcare</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Admin Name *</label>
                            <input
                                name="admin_name"
                                value={form.admin_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Admin Email *</label>
                            <input
                                type="email"
                                name="admin_email"
                                value={form.admin_email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Phone</label>
                            <input
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Address</label>
                            <textarea
                                name="address"
                                value={form.address}
                                onChange={handleChange}
                            />
                        </div>

                    </div>

                    <div className="details-form-actions">

                        <button
                            type="button"
                            className="secondary-btn"
                            onClick={handleCancel}
                        >
                            <X size={16} />
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="primary-btn"
                            disabled={saving}
                        >
                            <Save size={16} />
                            {saving ? "Saving..." : "Save Changes"}
                        </button>

                    </div>

                </form>

            ) : (

                <div className="details-information-card">

                    <div className="details-section-heading">
                        <h3>Workspace Information</h3>
                        <p>Registered business and contact information.</p>
                    </div>

                    <div className="details-information-grid">

                        <div className="details-info-item">
                            <Building2 size={19} />
                            <div>
                                <label>Workspace Name</label>
                                <strong>{workspace.workspace_name}</strong>
                            </div>
                        </div>

                        <div className="details-info-item">
                            <ShieldCheck size={19} />
                            <div>
                                <label>Business Type</label>
                                <strong>{workspace.business_type || "-"}</strong>
                            </div>
                        </div>

                        <div className="details-info-item">
                            <Mail size={19} />
                            <div>
                                <label>Admin Email</label>
                                <strong>{workspace.admin_contact_email || "-"}</strong>
                            </div>
                        </div>

                        <div className="details-info-item">
                            <Phone size={19} />
                            <div>
                                <label>Admin Contact</label>
                                <strong>{workspace.admin_contact_name || "-"}</strong>
                                <small>{workspace.phone || "-"}</small>
                            </div>
                        </div>

                        <div className="details-info-item">
                            <MapPin size={19} />
                            <div>
                                <label>Business Address</label>
                                <strong>{workspace.address || "-"}</strong>
                            </div>
                        </div>

                        <div className="details-info-item">
                            <ShieldCheck size={19} />
                            <div>
                                <label>Workspace ID</label>
                                <strong>#{workspace.id}</strong>
                            </div>
                        </div>

                    </div>

                    <div className="details-created-info">
                        Created on:{" "}
                        {workspace.created_at
                            ? new Date(workspace.created_at).toLocaleDateString()
                            : "-"}
                    </div>

                </div>

            )}

        </div>
    );
}