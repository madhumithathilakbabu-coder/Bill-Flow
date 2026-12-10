import { useEffect, useState } from "react";
import {
    ShieldCheck, Plus, Search, Pencil, Trash2,
    Save, X, RefreshCw, Check, Users
} from "lucide-react";
import api from "../../services/api";

const ACTIONS = [
    "create", "read", "update", "delete",
    "archive", "approve", "export", "configure"
];

export default function PermissionManagement() {
    const [permissions, setPermissions] = useState([]);
    const [roles, setRoles] = useState([]);
    const [selectedRole, setSelectedRole] = useState("");
    const [rolePermissions, setRolePermissions] = useState([]);
    const [modules, setModules] = useState([]);
    const [search, setSearch] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const emptyForm = {
        permission_name: "",
        permission_key: "",
        module_key: "",
        action_name: "read",
        description: ""
    };

    const [form, setForm] = useState(emptyForm);

    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        if (selectedRole) {
            fetchRolePermissions(selectedRole);
        }
    }, [selectedRole]);

    const fetchInitialData = async () => {
        try {
            setLoading(true);

            const [permissionRes, roleRes, moduleRes] =
                await Promise.all([
                    api.get("/permissions"),
                    api.get("/roles"),
                    api.get("/modules")
                ]);

            const permissionData = permissionRes.data.permissions || [];
            const roleData = roleRes.data.roles || [];
            const moduleData = moduleRes.data.modules || [];

            setPermissions(permissionData);
            setRoles(roleData);
            setModules(moduleData);

            if (roleData.length > 0) {
                setSelectedRole(String(roleData[0].id));
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load permission data"
            );
        } finally {
            setLoading(false);
        }
    };

    const fetchRolePermissions = async (roleId) => {
        try {
            const response = await api.get(
                `/permissions/role/${roleId}`
            );

            setRolePermissions(response.data.permissions || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load role permissions"
            );
        }
    };

    const handleInput = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const openCreateForm = () => {
        setEditingId(null);
        setForm(emptyForm);
        setShowForm(true);
        setError("");
        setSuccess("");
    };

    const openEditForm = (permission) => {
        setEditingId(permission.id);

        setForm({
            permission_name: permission.permission_name,
            permission_key: permission.permission_key,
            module_key: permission.module_key || "",
            action_name: permission.action_name,
            description: permission.description || ""
        });

        setShowForm(true);
        setError("");
        setSuccess("");
    };

    const handleSavePermission = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            if (editingId) {
                await api.put(
                    `/permissions/${editingId}`,
                    form
                );

                setSuccess("Permission updated successfully");
            } else {
                await api.post("/permissions", form);

                setSuccess("Permission created successfully");
            }

            setShowForm(false);
            setForm(emptyForm);
            setEditingId(null);

            await fetchInitialData();

            if (selectedRole) {
                await fetchRolePermissions(selectedRole);
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to save permission"
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this permission?")) return;

        try {
            await api.delete(`/permissions/${id}`);

            setSuccess("Permission deleted successfully");

            await fetchInitialData();

            if (selectedRole) {
                await fetchRolePermissions(selectedRole);
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to delete permission"
            );
        }
    };

    const togglePermission = (permissionId, checked) => {
        setRolePermissions(prev =>
            prev.map(permission =>
                permission.permission_id === permissionId
                    ? { ...permission, allowed: checked ? 1 : 0 }
                    : permission
            )
        );
    };

    const toggleModule = (moduleKey, checked) => {
        setRolePermissions(prev =>
            prev.map(permission =>
                permission.module_key === moduleKey
                    ? { ...permission, allowed: checked ? 1 : 0 }
                    : permission
            )
        );
    };

    const handleSaveAssignments = async () => {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await api.put(
                `/permissions/role/${selectedRole}`,
                {
                    permissions: rolePermissions.map(permission => ({
                        permission_id: permission.permission_id,
                        allowed: Boolean(Number(permission.allowed))
                    }))
                }
            );

            setSuccess("Role permissions saved successfully");

            await fetchRolePermissions(selectedRole);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to save role permissions"
            );
        } finally {
            setSaving(false);
        }
    };

    const isModuleSelected = (moduleKey) => {
        const items = rolePermissions.filter(
            p => p.module_key === moduleKey
        );

        return items.length > 0 &&
            items.every(p => Number(p.allowed) === 1);
    };

    const filteredPermissions = permissions.filter(permission =>
        permission.permission_name.toLowerCase().includes(search.toLowerCase()) ||
        permission.permission_key.toLowerCase().includes(search.toLowerCase())
    );

    const groupedPermissions = filteredPermissions.reduce((groups, permission) => {
        const key = permission.module_key || "general";

        if (!groups[key]) groups[key] = [];

        groups[key].push(permission);

        return groups;
    }, {});

    const activeRole = roles.find(
        role => String(role.id) === selectedRole
    );

    const activeCount = rolePermissions.filter(
        p => Number(p.allowed) === 1
    ).length;

    return (
        <div className="permission-page">

            <div className="permission-header">
                <div>
                    <span className="permission-eyebrow">
                        ACCESS CONTROL
                    </span>

                    <h1>Permission Management</h1>

                    <p>
                        Manage module permissions and control role access.
                    </p>
                </div>

                <button
                    className="permission-primary-btn"
                    onClick={openCreateForm}
                >
                    <Plus size={18} />
                    Create Permission
                </button>
            </div>

            {error && (
                <div className="permission-alert error">
                    {error}
                    <button onClick={() => setError("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className="permission-alert success">
                    {success}
                    <button onClick={() => setSuccess("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="permission-stats">

                <div className="permission-stat-card">
                    <div className="permission-stat-icon purple">
                        <ShieldCheck />
                    </div>
                    <div>
                        <span>Total Permissions</span>
                        <h2>{permissions.length}</h2>
                    </div>
                </div>

                <div className="permission-stat-card">
                    <div className="permission-stat-icon blue">
                        <Users />
                    </div>
                    <div>
                        <span>Total Roles</span>
                        <h2>{roles.length}</h2>
                    </div>
                </div>

                <div className="permission-stat-card">
                    <div className="permission-stat-icon green">
                        <Check />
                    </div>
                    <div>
                        <span>Assigned Permissions</span>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="permission-stat-card">
                    <div className="permission-stat-icon orange">
                        <ShieldCheck />
                    </div>
                    <div>
                        <span>Available Modules</span>
                        <h2>{modules.length}</h2>
                    </div>
                </div>

            </div>

            {showForm && (
                <div className="permission-form-card">

                    <div className="permission-form-heading">
                        <h2>
                            {editingId ? "Edit Permission" : "Create Permission"}
                        </h2>

                        <button
                            onClick={() => setShowForm(false)}
                            className="permission-close-btn"
                        >
                            <X />
                        </button>
                    </div>

                    <form onSubmit={handleSavePermission}>

                        <div className="permission-form-grid">

                            <div className="permission-field">
                                <label>Permission Name *</label>
                                <input
                                    name="permission_name"
                                    value={form.permission_name}
                                    onChange={handleInput}
                                    placeholder="Create Customer"
                                    required
                                />
                            </div>

                            <div className="permission-field">
                                <label>Permission Key *</label>
                                <input
                                    name="permission_key"
                                    value={form.permission_key}
                                    onChange={handleInput}
                                    placeholder="customer_management.create"
                                    required
                                />
                            </div>

                            <div className="permission-field">
                                <label>Module</label>
                                <select
                                    name="module_key"
                                    value={form.module_key}
                                    onChange={handleInput}
                                >
                                    <option value="">General Permission</option>

                                    {modules.map(module => (
                                        <option
                                            key={module.id}
                                            value={module.module_key}
                                        >
                                            {module.module_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="permission-field">
                                <label>Action *</label>
                                <select
                                    name="action_name"
                                    value={form.action_name}
                                    onChange={handleInput}
                                    required
                                >
                                    {ACTIONS.map(action => (
                                        <option key={action} value={action}>
                                            {action.charAt(0).toUpperCase() + action.slice(1)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="permission-field full">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleInput}
                                    placeholder="Describe what this permission allows..."
                                    rows="3"
                                />
                            </div>

                        </div>

                        <div className="permission-form-actions">
                            <button
                                type="button"
                                className="permission-cancel-btn"
                                onClick={() => setShowForm(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="permission-primary-btn"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save Permission"}
                            </button>
                        </div>

                    </form>
                </div>
            )}

            <div className="permission-matrix-card">

                <div className="permission-matrix-header">
                    <div>
                        <h2>Role Permission Matrix</h2>
                        <p>Choose which actions each role can perform.</p>
                    </div>

                    <div className="permission-role-select">
                        <label>Select Role</label>

                        <select
                            value={selectedRole}
                            onChange={e => setSelectedRole(e.target.value)}
                        >
                            <option value="">Select a role</option>

                            {roles.map(role => (
                                <option key={role.id} value={role.id}>
                                    {role.role_name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {activeRole && (
                    <div className="permission-selected-role">
                        <div className="permission-role-icon">
                            <Users />
                        </div>

                        <div>
                            <strong>{activeRole.role_name}</strong>
                            <span>
                                {activeRole.role_scope} role · {activeCount} permissions enabled
                            </span>
                        </div>
                    </div>
                )}

                <div className="permission-search">
                    <Search size={18} />

                    <input
                        placeholder="Search permissions..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                {loading ? (
                    <div className="permission-empty">
                        <RefreshCw className="permission-spinner" />
                        Loading permissions...
                    </div>
                ) : Object.keys(groupedPermissions).length === 0 ? (
                    <div className="permission-empty">
                        No permissions found. Create your first permission.
                    </div>
                ) : (
                    <div className="permission-module-list">

                        {Object.entries(groupedPermissions).map(
                            ([moduleKey, items]) => {

                                const moduleName =
                                    items[0].module_name || moduleKey;

                                return (
                                    <div
                                        className="permission-module"
                                        key={moduleKey}
                                    >

                                        <div className="permission-module-heading">

                                            <div>
                                                <ShieldCheck size={19} />
                                                <strong>{moduleName}</strong>
                                                <span>{items.length} permissions</span>
                                            </div>

                                            <label className="permission-checkbox">
                                                <input
                                                    type="checkbox"
                                                    checked={isModuleSelected(moduleKey)}
                                                    onChange={e =>
                                                        toggleModule(
                                                            moduleKey,
                                                            e.target.checked
                                                        )
                                                    }
                                                />
                                                <span>Select All</span>
                                            </label>

                                        </div>

                                        <div className="permission-table-wrapper">
                                            <table className="permission-table">
                                                <thead>
                                                    <tr>
                                                        <th>Permission</th>
                                                        <th>Permission Key</th>
                                                        <th>Action</th>
                                                        <th>Access</th>
                                                        <th>Manage</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {items.map(permission => {

                                                        const assigned =
                                                            rolePermissions.find(
                                                                p => Number(p.permission_id) === Number(permission.id)
                                                            );

                                                        const allowed =
                                                            Number(assigned?.allowed) === 1;

                                                        return (
                                                            <tr key={permission.id}>

                                                                <td>
                                                                    <strong>
                                                                        {permission.permission_name}
                                                                    </strong>
                                                                </td>

                                                                <td>
                                                                    <code>
                                                                        {permission.permission_key}
                                                                    </code>
                                                                </td>

                                                                <td>
                                                                    <span className="permission-action-badge">
                                                                        {permission.action_name}
                                                                    </span>
                                                                </td>

                                                                <td>
                                                                    <label className="permission-switch">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={allowed}
                                                                            disabled={!selectedRole}
                                                                            onChange={e =>
                                                                                togglePermission(
                                                                                    permission.id,
                                                                                    e.target.checked
                                                                                )
                                                                            }
                                                                        />
                                                                        <span className="permission-slider" />
                                                                    </label>
                                                                </td>

                                                                <td>
                                                                    <div className="permission-actions">

                                                                        <button
                                                                            onClick={() =>
                                                                                openEditForm(permission)
                                                                            }
                                                                            title="Edit"
                                                                        >
                                                                            <Pencil size={16} />
                                                                        </button>

                                                                        <button
                                                                            className="delete"
                                                                            onClick={() =>
                                                                                handleDelete(permission.id)
                                                                            }
                                                                            title="Delete"
                                                                        >
                                                                            <Trash2 size={16} />
                                                                        </button>

                                                                    </div>
                                                                </td>

                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>

                                    </div>
                                );
                            }
                        )}

                    </div>
                )}

                <div className="permission-save-footer">

                    <span>
                        {activeCount} permissions enabled for this role
                    </span>

                    <button
                        className="permission-primary-btn"
                        onClick={handleSaveAssignments}
                        disabled={!selectedRole || saving}
                    >
                        <Save size={17} />
                        {saving ? "Saving..." : "Save Permissions"}
                    </button>

                </div>

            </div>

        </div>
    );
}