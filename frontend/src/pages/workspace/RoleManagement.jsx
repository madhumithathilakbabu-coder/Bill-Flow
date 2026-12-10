import { useEffect, useState } from "react";
import {
    Plus,
    Pencil,
    Power,
    ShieldCheck,
    RefreshCw
} from "lucide-react";
import api from "../../services/api";
import "./RoleManagement.css";

export default function RoleManagement() {
    const selectedWorkspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "null"
    );

    const workspaceId = selectedWorkspace?.workspace_id;

    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        role_name: "",
        description: ""
    });

    const fetchRoles = async () => {
        try {
            setLoading(true);
            setError("");

            if (!workspaceId) {
                setError("Please select a workspace first.");
                return;
            }

            const response = await api.get(
                 `/workspace-users/${workspaceId}/roles`
            );

            const data = response.data.roles || response.data.data || [];

            setRoles(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Fetch roles error:", err);
            setError(
                err.response?.data?.message || "Unable to load roles."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRoles();
    }, [workspaceId]);

    const openCreateForm = () => {
        setEditingRole(null);
        setFormData({
            role_name: "",
            description: ""
        });
        setShowForm(true);
    };

    const openEditForm = (role) => {
        setEditingRole(role);
        setFormData({
            role_name: role.role_name || "",
            description: role.description || ""
        });
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (editingRole) {
                await api.put(
                    `/workspace-role-management/${workspaceId}/${editingRole.id}`,
                    formData
                );
                alert("Role updated successfully.");
            } else {
                await api.post(
                    `/workspace-role-management/${workspaceId}`,
                    formData
                );
                alert("Role created successfully.");
            }

            setShowForm(false);
            fetchRoles();
        } catch (err) {
            alert(
                err.response?.data?.message || "Unable to save role."
            );
        }
    };

    const toggleStatus = async (role) => {
        if (role.is_system) {
            alert("System roles cannot be deactivated.");
            return;
        }

        const newStatus =
            role.status === "active" ? "inactive" : "active";

        if (!window.confirm(`Change this role to ${newStatus}?`)) {
            return;
        }

        try {
            await api.patch(
                `/workspace-role-management/${workspaceId}/${role.id}/status`,
                { status: newStatus }
            );

            fetchRoles();
        } catch (err) {
            alert(
                err.response?.data?.message || "Unable to update role status."
            );
        }
    };

    return (
        <div className="role-management-page">

            <div className="role-page-header">
                <div>
                    <h1>Role Management</h1>
                    <p>Create and manage workspace roles and access levels.</p>
                </div>

                <div className="role-header-actions">
                    <button className="role-refresh-btn" onClick={fetchRoles}>
                        <RefreshCw size={16} /> Refresh
                    </button>

                    <button className="role-create-btn" onClick={openCreateForm}>
                        <Plus size={18} /> Create Role
                    </button>
                </div>
            </div>

            {error && <div className="role-error">{error}</div>}

            <div className="role-info-card">
                <ShieldCheck size={25} />
                <div>
                    <h3>Workspace Access Control</h3>
                    <p>
                        Manage the roles assigned to users in this workspace.
                        System roles are protected.
                    </p>
                </div>
            </div>

            <div className="role-table-card">
                <h2>Workspace Roles</h2>

                {loading ? (
                    <p className="role-message">Loading roles...</p>
                ) : roles.length === 0 ? (
                    <p className="role-message">No roles found.</p>
                ) : (
                    <div className="role-table-wrapper">
                        <table className="role-table">
                            <thead>
                                <tr>
                                    <th>Role Name</th>
                                    <th>Description</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {roles.map((role) => (
                                    <tr key={role.id}>
                                        <td>
                                            <strong>{role.role_name}</strong>
                                        </td>

                                        <td>
                                            {role.description || "—"}
                                        </td>

                                        <td>
                                            <span className="role-type">
                                                {role.is_system
                                                    ? "System"
                                                    : "Custom"}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`role-status ${role.status}`}>
                                                {role.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="role-actions">
                                                {!role.is_system && (
                                                    <>
                                                        <button
                                                            onClick={() => openEditForm(role)}
                                                            title="Edit role"
                                                        >
                                                            <Pencil size={16} />
                                                        </button>

                                                        <button
                                                            onClick={() => toggleStatus(role)}
                                                            title="Change status"
                                                        >
                                                            <Power size={16} />
                                                        </button>
                                                    </>
                                                )}

                                                {role.is_system && (
                                                    <span className="role-protected">
                                                        Protected
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {showForm && (
                <div className="role-modal-overlay">
                    <div className="role-modal">
                        <h2>
                            {editingRole ? "Edit Role" : "Create New Role"}
                        </h2>

                        <form onSubmit={handleSubmit}>
                            <label>Role Name</label>
                            <input
                                type="text"
                                placeholder="Enter role name"
                                value={formData.role_name}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        role_name: e.target.value
                                    })
                                }
                                required
                            />

                            <label>Description</label>
                            <textarea
                                placeholder="Enter role description"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value
                                    })
                                }
                                rows="4"
                            />

                            <div className="role-modal-actions">
                                <button
                                    type="button"
                                    className="role-cancel-btn"
                                    onClick={() => setShowForm(false)}
                                >
                                    Cancel
                                </button>

                                <button type="submit" className="role-create-btn">
                                    {editingRole ? "Save Changes" : "Create Role"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}