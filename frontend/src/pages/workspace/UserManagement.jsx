import { useEffect, useMemo, useState } from "react";
import {
    Users,
    Search,
    Plus,
    Edit,
    UserCheck,
    UserX,
    X,
    RefreshCw,
    Mail,
    Shield,
    MoreVertical
} from "lucide-react";
import api from "../../services/api";

export default function UserManagement() {
    const selectedWorkspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "null"
    );

    const workspaceId = selectedWorkspace?.workspace_id;

    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const initialForm = {
        full_name: "",
        email: "",
        role_id: "",
        status: "active"
    };

    const [formData, setFormData] = useState(initialForm);

    // FETCH USERS AND ROLES
    const fetchData = async () => {
        if (!workspaceId) {
            setError("Please select a workspace first.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const [userResponse, roleResponse] = await Promise.all([
                api.get(`/workspace-users/${workspaceId}`),
                api.get(`/workspace-roles/${workspaceId}`)
            ]);

            setUsers(
                userResponse.data.users ||
                userResponse.data.data ||
                []
            );

            setRoles(
                roleResponse.data.roles ||
                roleResponse.data.data ||
                []
            );
        } catch (err) {
            console.error("User management fetch error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load workspace users. Backend API integration may be pending."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [workspaceId]);

    // SEARCH AND FILTER
    const filteredUsers = useMemo(() => {
        return users.filter((user) => {
            const matchesSearch =
                (user.full_name || user.name || "")
                    .toLowerCase()
                    .includes(search.toLowerCase()) ||
                (user.email || "")
                    .toLowerCase()
                    .includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "all" ||
                user.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [users, search, statusFilter]);

    // FORM INPUT
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // OPEN ADD MODAL
    const openAddModal = () => {
        setEditingUser(null);
        setFormData(initialForm);
        setShowModal(true);
    };

    // OPEN EDIT MODAL
    const openEditModal = (user) => {
        setEditingUser(user);

        setFormData({
            full_name: user.full_name || user.name || "",
            email: user.email || "",
            role_id: user.role_id || "",
            status: user.status || "active"
        });

        setShowModal(true);
    };

    // SAVE USER
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!workspaceId) return;

        try {
            setSaving(true);

            if (editingUser) {
                await api.put(
                    `/workspace-users/${workspaceId}/${editingUser.user_id || editingUser.id}`,
                    formData
                );

                alert("User updated successfully.");
            } else {
                await api.post(
                    `/workspace-users/${workspaceId}`,
                    formData
                );

                alert("User created successfully.");
            }

            setShowModal(false);
            setFormData(initialForm);
            setEditingUser(null);

            await fetchData();

        } catch (err) {
            console.error("Save user error:", err);

            alert(
                err.response?.data?.message ||
                "Unable to save user. Please check the backend API."
            );
        } finally {
            setSaving(false);
        }
    };

    // CHANGE USER STATUS
    const toggleStatus = async (user) => {
        const userId = user.user_id || user.id;

        const newStatus =
            user.status === "active" ? "suspended" : "active";

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus === "active" ? "activate" : "suspend"} this user?`
        );

        if (!confirmed) return;

        try {
            await api.patch(
                `/workspace-users/${workspaceId}/${userId}/status`,
                { status: newStatus }
            );

            await fetchData();
        } catch (err) {
            console.error("Status update error:", err);

            alert(
                err.response?.data?.message ||
                "Unable to update user status."
            );
        }
    };

    const activeCount = users.filter(
        user => user.status === "active"
    ).length;

    const suspendedCount = users.filter(
        user => user.status === "suspended"
    ).length;

    return (
        <div className="wm-page">

            {/* HEADER */}
            <div className="wm-header">
                <div>
                    <h1>User Management</h1>
                    <p>Manage workspace members, roles and access.</p>
                </div>

                <button className="wm-add-btn" onClick={openAddModal}>
                    <Plus size={18} />
                    Add User
                </button>
            </div>

            {/* STATS */}
            <div className="wm-stats">

                <div className="wm-stat-card">
                    <div className="wm-stat-icon purple">
                        <Users size={22} />
                    </div>
                    <div>
                        <span>Total Users</span>
                        <h2>{users.length}</h2>
                    </div>
                </div>

                <div className="wm-stat-card">
                    <div className="wm-stat-icon green">
                        <UserCheck size={22} />
                    </div>
                    <div>
                        <span>Active Users</span>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="wm-stat-card">
                    <div className="wm-stat-icon red">
                        <UserX size={22} />
                    </div>
                    <div>
                        <span>Suspended Users</span>
                        <h2>{suspendedCount}</h2>
                    </div>
                </div>

                <div className="wm-stat-card">
                    <div className="wm-stat-icon blue">
                        <Shield size={22} />
                    </div>
                    <div>
                        <span>Available Roles</span>
                        <h2>{roles.length}</h2>
                    </div>
                </div>

            </div>

            {/* USER TABLE */}
            <div className="wm-table-card">

                <div className="wm-toolbar">
                    <div>
                        <h3>Workspace Members</h3>
                        <p>View and manage all workspace users.</p>
                    </div>

                    <button
                        className="wm-refresh-btn"
                        onClick={fetchData}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                </div>

                <div className="wm-filters">

                    <div className="wm-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                        <option value="inactive">Inactive</option>
                    </select>

                </div>

                {error && (
                    <div className="wm-error">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="wm-empty">
                        Loading users...
                    </div>
                ) : (
                    <div className="wm-table-wrapper">
                        <table className="wm-table">

                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Joined</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredUsers.length > 0 ? (
                                    filteredUsers.map((user) => (
                                        <tr key={user.user_id || user.id}>
                                            <td>
                                                <div className="wm-user-info">
                                                    <div className="wm-avatar">
                                                        {(user.full_name || user.name || "U")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>

                                                    <strong>
                                                        {user.full_name || user.name || "Unnamed User"}
                                                    </strong>
                                                </div>
                                            </td>

                                            <td>{user.email}</td>

                                            <td>
                                                <span className="wm-role">
                                                    {user.role_name || "Member"}
                                                </span>
                                            </td>

                                            <td>
                                                {user.joined_at
                                                    ? new Date(user.joined_at).toLocaleDateString()
                                                    : "—"}
                                            </td>

                                            <td>
                                                <span className={`wm-status ${user.status}`}>
                                                    {user.status}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="wm-actions">
                                                    <button
                                                        title="Edit user"
                                                        onClick={() => openEditModal(user)}
                                                    >
                                                        <Edit size={16} />
                                                    </button>

                                                    <button
                                                        title={user.status === "active" ? "Suspend user" : "Activate user"}
                                                        onClick={() => toggleStatus(user)}
                                                    >
                                                        {user.status === "active"
                                                            ? <UserX size={16} />
                                                            : <UserCheck size={16} />
                                                        }
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6">
                                            <div className="wm-empty">
                                                <Users size={35} />
                                                <h3>No users found</h3>
                                                <p>Try changing your search or add a new user.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>

                        </table>
                    </div>
                )}

                <div className="wm-table-footer">
                    Showing {filteredUsers.length} of {users.length} users
                </div>

            </div>

            {/* ADD / EDIT MODAL */}
            {showModal && (
                <div className="wm-modal-overlay">
                    <div className="wm-modal">

                        <div className="wm-modal-header">
                            <div>
                                <h2>
                                    {editingUser ? "Edit User" : "Add New User"}
                                </h2>
                                <p>
                                    {editingUser
                                        ? "Update workspace member details."
                                        : "Add a member to your workspace."}
                                </p>
                            </div>

                            <button
                                className="wm-close-btn"
                                onClick={() => setShowModal(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>

                            <div className="wm-form-group">
                                <label>Full Name *</label>
                                <input
                                    type="text"
                                    name="full_name"
                                    value={formData.full_name}
                                    onChange={handleChange}
                                    placeholder="Enter full name"
                                    required
                                />
                            </div>

                            <div className="wm-form-group">
                                <label>Email Address *</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="Enter email address"
                                    required
                                    disabled={!!editingUser}
                                />
                            </div>

                            <div className="wm-form-group">
                                <label>Workspace Role *</label>
                                <select
                                    name="role_id"
                                    value={formData.role_id}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select a role</option>

                                    {roles.map((role) => (
                                        <option
                                            key={role.id}
                                            value={role.id}
                                        >
                                            {role.role_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {editingUser && (
                                <div className="wm-form-group">
                                    <label>Status</label>
                                    <select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleChange}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                        <option value="suspended">Suspended</option>
                                    </select>
                                </div>
                            )}

                            <div className="wm-modal-actions">
                                <button
                                    type="button"
                                    className="wm-cancel-btn"
                                    onClick={() => setShowModal(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="wm-submit-btn"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingUser
                                            ? "Update User"
                                            : "Add User"}
                                </button>
                            </div>

                        </form>

                    </div>
                </div>
            )}

        </div>
    );
}