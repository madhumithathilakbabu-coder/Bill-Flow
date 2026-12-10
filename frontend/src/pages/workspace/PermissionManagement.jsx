import { useEffect, useState } from "react";
import {
    ShieldCheck,
    Save,
    Check,
    Search,
    Lock
} from "lucide-react";

import api from "../../services/api";
import "./PermissionManagement.css";

export default function PermissionManagement() {

    const selectedWorkspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "null"
    );

    const workspaceId = selectedWorkspace?.workspace_id;

    const [roles, setRoles] = useState([]);
    const [selectedRole, setSelectedRole] = useState("");
    const [permissions, setPermissions] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // LOAD ROLES
    const loadRoles = async () => {
        try {
            const response = await api.get(
                `/workspace-role-management/${workspaceId}`
            );

            const activeRoles = (response.data.roles || []).filter(
                role => role.status === "active"
            );

            setRoles(activeRoles);

            if (activeRoles.length > 0) {
                setSelectedRole(String(activeRoles[0].id));
            }

        } catch (error) {
            console.error(error);
            alert("Unable to load workspace roles");
        } finally {
            setLoading(false);
        }
    };

    // LOAD PERMISSIONS
    const loadPermissions = async (roleId) => {
        if (!roleId) return;

        try {
            const response = await api.get(
                `/workspace-permissions/${workspaceId}/${roleId}`
            );

            setPermissions(response.data.permissions || []);

        } catch (error) {
            console.error(error);
            alert(
                error.response?.data?.message ||
                "Unable to load permissions"
            );
        }
    };

    useEffect(() => {
        if (workspaceId) {
            loadRoles();
        }
    }, [workspaceId]);

    useEffect(() => {
        if (selectedRole) {
            loadPermissions(selectedRole);
        } else {
            setPermissions([]);
        }
    }, [selectedRole]);

    // TOGGLE PERMISSION
    const togglePermission = (permissionId) => {
        setPermissions(previous =>
            previous.map(permission =>
                permission.id === permissionId
                    ? {
                        ...permission,
                        allowed: Number(permission.allowed) === 1 ? 0 : 1
                    }
                    : permission
            )
        );
    };

    // SAVE PERMISSIONS
    const savePermissions = async () => {
        try {
            setSaving(true);

            const permissionIds = permissions
                .filter(permission => Number(permission.allowed) === 1)
                .map(permission => permission.id);

            await api.put(
                `/workspace-permissions/${workspaceId}/${selectedRole}`,
                { permissionIds }
            );

            alert("Permissions saved successfully!");

            loadPermissions(selectedRole);

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save permissions"
            );
        } finally {
            setSaving(false);
        }
    };

    // FILTER
    const filteredPermissions = permissions.filter(permission =>
        `${permission.permission_name} ${permission.module_key} ${permission.action_name}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // GROUP BY MODULE
    const groupedPermissions = filteredPermissions.reduce(
        (groups, permission) => {
            const module = permission.module_key || "General";

            if (!groups[module]) {
                groups[module] = [];
            }

            groups[module].push(permission);

            return groups;
        },
        {}
    );

    const activeCount = permissions.filter(
        permission => Number(permission.allowed) === 1
    ).length;

    if (loading) {
        return <div className="pm-loading">Loading permissions...</div>;
    }

    return (
        <div className="pm-page">

            <div className="pm-header">
                <div>
                    <h1>Permission Management</h1>
                    <p>
                        Control what each workspace role can access and perform.
                    </p>
                </div>

                <button
                    className="pm-save-btn"
                    onClick={savePermissions}
                    disabled={!selectedRole || saving}
                >
                    <Save size={18} />
                    {saving ? "Saving..." : "Save Permissions"}
                </button>
            </div>

            <div className="pm-stats">

                <div className="pm-stat-card">
                    <div className="pm-stat-icon">
                        <ShieldCheck />
                    </div>

                    <div>
                        <span>Available Permissions</span>
                        <h2>{permissions.length}</h2>
                    </div>
                </div>

                <div className="pm-stat-card">
                    <div className="pm-stat-icon green">
                        <Check />
                    </div>

                    <div>
                        <span>Enabled Permissions</span>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="pm-stat-card">
                    <div className="pm-stat-icon orange">
                        <Lock />
                    </div>

                    <div>
                        <span>Disabled Permissions</span>
                        <h2>{permissions.length - activeCount}</h2>
                    </div>
                </div>

            </div>

            <div className="pm-content">

                <div className="pm-toolbar">

                    <div>
                        <h2>Role Permissions</h2>
                        <p>Select a role to manage its permissions.</p>
                    </div>

                    <select
                        value={selectedRole}
                        onChange={e => setSelectedRole(e.target.value)}
                    >
                        {roles.map(role => (
                            <option key={role.id} value={role.id}>
                                {role.role_name}
                            </option>
                        ))}
                    </select>

                </div>

                <div className="pm-search">
                    <Search size={18} />

                    <input
                        placeholder="Search permissions..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                {permissions.length === 0 ? (

                    <div className="pm-empty">
                        <ShieldCheck size={40} />
                        <h3>No permissions available</h3>
                        <p>Add permissions to your permissions table first.</p>
                    </div>

                ) : (

                    <div className="pm-modules">

                        {Object.entries(groupedPermissions).map(
                            ([module, modulePermissions]) => (

                                <div className="pm-module" key={module}>

                                    <div className="pm-module-header">
                                        <h3>
                                            {module.replaceAll("_", " ")}
                                        </h3>

                                        <span>
                                            {modulePermissions.filter(
                                                p => Number(p.allowed) === 1
                                            ).length}
                                            {" / "}
                                            {modulePermissions.length} enabled
                                        </span>
                                    </div>

                                    <div className="pm-permission-list">

                                        {modulePermissions.map(permission => (

                                            <label
                                                className="pm-permission"
                                                key={permission.id}
                                            >

                                                <div>
                                                    <strong>
                                                        {permission.permission_name}
                                                    </strong>

                                                    <p>
                                                        {permission.description ||
                                                            permission.action_name}
                                                    </p>
                                                </div>

                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        Number(permission.allowed) === 1
                                                    }
                                                    onChange={() =>
                                                        togglePermission(permission.id)
                                                    }
                                                />

                                            </label>

                                        ))}

                                    </div>

                                </div>

                            )
                        )}

                    </div>

                )}

            </div>

        </div>
    );
}