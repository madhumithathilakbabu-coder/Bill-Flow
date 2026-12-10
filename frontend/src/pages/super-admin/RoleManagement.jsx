import { useEffect, useState } from "react";
import {
    Plus, Search, Pencil, Trash2, RefreshCw,
    ShieldCheck, Users, X, Save, ToggleLeft, ToggleRight
} from "lucide-react";

import api from "../../services/api";

function RoleManagement() {
    const [roles, setRoles] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const initialForm = {
        role_name: "",
        description: ""
    };

    const [form, setForm] = useState(initialForm);

    useEffect(() => {
        fetchRoles();
    }, []);

    const fetchRoles = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/roles");
            setRoles(response.data.roles || []);
        } catch (err) {
            console.error("FETCH ROLES ERROR:", err);
            setError(
                err.response?.data?.message || "Unable to fetch roles."
            );
        } finally {
            setLoading(false);
        }
    };

    const showSuccess = (message) => {
        setSuccess(message);
        setTimeout(() => setSuccess(""), 3000);
    };

    const openCreateForm = () => {
        setEditingId(null);
        setForm(initialForm);
        setError("");
        setShowForm(true);
    };

    const openEditForm = (role) => {
        setEditingId(role.id);

        setForm({
            role_name: role.role_name,
            description: role.description || ""
        });

        setError("");
        setShowForm(true);
    };

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");

        try {
            if (editingId) {
                await api.put(`/roles/${editingId}`, form);
                showSuccess("Role updated successfully.");
            } else {
                await api.post("/roles", form);
                showSuccess("Role created successfully.");
            }

            setShowForm(false);
            setEditingId(null);
            setForm(initialForm);

            await fetchRoles();

        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to save role."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleStatus = async (role) => {
        if (Number(role.is_system)) {
            setError("System roles cannot be deactivated.");
            return;
        }

        const newStatus =
            role.status === "active" ? "inactive" : "active";

        try {
            await api.patch(`/roles/${role.id}/status`, {
                status: newStatus
            });

            showSuccess(`Role ${newStatus} successfully.`);
            await fetchRoles();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update role status."
            );
        }
    };

    const handleDelete = async (role) => {
        if (Number(role.is_system)) {
            setError("System roles cannot be deleted.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${role.role_name}"?`
        );

        if (!confirmed) return;

        try {
            await api.delete(`/roles/${role.id}`);
            showSuccess("Role deleted successfully.");
            await fetchRoles();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete role."
            );
        }
    };

    const filteredRoles = roles.filter((role) =>
        role.role_name.toLowerCase().includes(search.toLowerCase()) ||
        (role.description || "").toLowerCase().includes(search.toLowerCase())
    );

    const activeCount = roles.filter(
        (role) => role.status === "active"
    ).length;

    const inactiveCount = roles.filter(
        (role) => role.status === "inactive"
    ).length;

    const systemCount = roles.filter(
        (role) => Number(role.is_system)
    ).length;

    return (
        <div className="role-management-page">

            {/* HEADER */}

            <div className="role-page-header">
                <div>
                    <h1>Role Management</h1>
                    <p>Create and manage platform-wide role templates.</p>
                </div>

                <div className="role-header-actions">
                    <button
                        className="role-refresh-btn"
                        onClick={fetchRoles}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        className="role-create-btn"
                        onClick={openCreateForm}
                    >
                        <Plus size={18} />
                        Create Role
                    </button>
                </div>
            </div>

            {/* STATISTICS */}

            <div className="role-stat-grid">

                <div className="role-stat-card">
                    <div className="role-stat-icon purple">
                        <ShieldCheck size={21} />
                    </div>
                    <div>
                        <span>Total Roles</span>
                        <strong>{roles.length}</strong>
                    </div>
                </div>

                <div className="role-stat-card">
                    <div className="role-stat-icon green">
                        <Users size={21} />
                    </div>
                    <div>
                        <span>Active Roles</span>
                        <strong>{activeCount}</strong>
                    </div>
                </div>

                <div className="role-stat-card">
                    <div className="role-stat-icon orange">
                        <ToggleLeft size={21} />
                    </div>
                    <div>
                        <span>Inactive Roles</span>
                        <strong>{inactiveCount}</strong>
                    </div>
                </div>

                <div className="role-stat-card">
                    <div className="role-stat-icon blue">
                        <ShieldCheck size={21} />
                    </div>
                    <div>
                        <span>System Roles</span>
                        <strong>{systemCount}</strong>
                    </div>
                </div>

            </div>

            {error && (
                <div className="role-alert error">
                    {error}
                    <button onClick={() => setError("")}>
                        <X size={15} />
                    </button>
                </div>
            )}

            {success && (
                <div className="role-alert success">
                    {success}
                </div>
            )}

            {/* CREATE / EDIT FORM */}

            {showForm && (
                <div className="role-form-card">

                    <div className="role-form-header">
                        <div>
                            <h2>
                                {editingId ? "Edit Role" : "Create New Role"}
                            </h2>
                            <p>
                                Configure the role name and its description.
                            </p>
                        </div>

                        <button
                            className="role-close-btn"
                            onClick={() => setShowForm(false)}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="role-form-group">
                            <label>Role Name *</label>
                            <input
                                type="text"
                                name="role_name"
                                value={form.role_name}
                                onChange={handleChange}
                                placeholder="Example: Accountant"
                                required
                                maxLength={100}
                            />
                        </div>

                        <div className="role-form-group">
                            <label>Description</label>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Describe the responsibilities of this role..."
                                rows="4"
                            />
                        </div>

                        <div className="role-form-footer">

                            <button
                                type="button"
                                className="role-cancel-btn"
                                onClick={() => setShowForm(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="role-submit-btn"
                                disabled={saving}
                            >
                                <Save size={16} />
                                {saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Save Changes"
                                        : "Create Role"}
                            </button>

                        </div>
                    </form>
                </div>
            )}

            {/* ROLE TABLE */}

            <div className="role-table-card">

                <div className="role-table-heading">
                    <div>
                        <h2>Platform Roles</h2>
                        <p>Manage all available platform role templates.</p>
                    </div>

                    <div className="role-search">
                        <Search size={17} />
                        <input
                            type="text"
                            placeholder="Search roles..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="role-table-wrapper">

                    <table className="role-table">
                        <thead>
                            <tr>
                                <th>ROLE</th>
                                <th>DESCRIPTION</th>
                                <th>SCOPE</th>
                                <th>TYPE</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="role-empty">
                                        Loading roles...
                                    </td>
                                </tr>
                            ) : filteredRoles.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="role-empty">
                                        <ShieldCheck size={32} />
                                        <p>No roles found.</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredRoles.map((role) => (
                                    <tr key={role.id}>

                                        <td>
                                            <div className="role-name-cell">
                                                <div className="role-avatar">
                                                    <ShieldCheck size={18} />
                                                </div>
                                                <strong>{role.role_name}</strong>
                                            </div>
                                        </td>

                                        <td className="role-description">
                                            {role.description || "No description"}
                                        </td>

                                        <td>
                                            <span className="role-scope">
                                                {role.role_scope}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`role-type ${Number(role.is_system) ? "system" : "custom"}`}>
                                                {Number(role.is_system) ? "System" : "Custom"}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`role-status ${role.status}`}>
                                                {role.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="role-action-buttons">

                                                <button
                                                    title="Edit role"
                                                    onClick={() => openEditForm(role)}
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    title="Activate / Deactivate"
                                                    onClick={() => handleStatus(role)}
                                                    disabled={Number(role.is_system)}
                                                >
                                                    {role.status === "active"
                                                        ? <ToggleRight size={19} />
                                                        : <ToggleLeft size={19} />}
                                                </button>

                                                <button
                                                    title="Delete role"
                                                    className="role-delete-btn"
                                                    onClick={() => handleDelete(role)}
                                                    disabled={Number(role.is_system)}
                                                >
                                                    <Trash2 size={16} />
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            )}

                        </tbody>
                    </table>

                </div>
            </div>

        </div>
    );
}

export default RoleManagement;