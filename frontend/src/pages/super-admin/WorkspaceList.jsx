import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Search,
    Eye,
    Edit,
    RefreshCw,
    Building2
} from "lucide-react";

import PageHeader from "../../components/admin/PageHeader";
import api from "../../services/api";

export default function WorkspaceList() {
    const navigate = useNavigate();

    const [workspaces, setWorkspaces] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [error, setError] = useState("");

    // Fetch workspaces
    const fetchWorkspaces = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/workspaces");
            setWorkspaces(response.data.workspaces || []);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load workspaces"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWorkspaces();
    }, []);

    // Activate or suspend workspace
    const handleStatusChange = async (workspace) => {
        const newStatus =
            workspace.status === "active" ? "suspended" : "active";

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus} "${workspace.workspace_name}"?`
        );

        if (!confirmed) return;

        try {
            setUpdatingId(workspace.id);

            await api.patch(`/workspaces/${workspace.id}/status`, {
                status: newStatus
            });

            setWorkspaces((previous) =>
                previous.map((item) =>
                    item.id === workspace.id
                        ? { ...item, status: newStatus }
                        : item
                )
            );

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to update workspace status"
            );
        } finally {
            setUpdatingId(null);
        }
    };

    // Search workspaces
    const filteredWorkspaces = workspaces.filter((workspace) => {
        const searchText = search.toLowerCase();

        return (
            workspace.workspace_name?.toLowerCase().includes(searchText) ||
            workspace.business_type?.toLowerCase().includes(searchText) ||
            workspace.admin_contact_name?.toLowerCase().includes(searchText) ||
            workspace.admin_contact_email?.toLowerCase().includes(searchText)
        );
    });

    return (
        <div className="page-container">

            <PageHeader
                title="Workspaces"
                subtitle="Manage and monitor all business workspaces on the platform."
                action="Create Workspace"
                onAction={() => navigate("/super-admin/workspaces/create")}
            />

            {/* Toolbar */}
            <div className="workspace-toolbar">

                <div className="workspace-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search by workspace, business type or admin..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <button
                    className="workspace-refresh-btn"
                    onClick={fetchWorkspaces}
                    disabled={loading}
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "refresh-spinning" : ""}
                    />
                    Refresh
                </button>

            </div>

            {/* Error */}
            {error && (
                <div className="workspace-error">
                    <span>{error}</span>
                    <button onClick={fetchWorkspaces}>Retry</button>
                </div>
            )}

            {/* Workspace Table */}
            <div className="workspace-table-card">

                <div className="workspace-table-heading">
                    <div>
                        <h3>All Workspaces</h3>
                        <p>
                            {filteredWorkspaces.length} workspace(s) found
                        </p>
                    </div>
                </div>

                {loading ? (

                    <div className="workspace-loading">
                        <RefreshCw size={22} className="refresh-spinning" />
                        <p>Loading workspaces...</p>
                    </div>

                ) : (

                    <div className="table-container">

                        <table className="data-table">

                            <thead>
                                <tr>
                                    <th>Workspace</th>
                                    <th>Business Type</th>
                                    <th>Admin Contact</th>
                                    <th>Phone</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredWorkspaces.length === 0 ? (

                                    <tr>
                                        <td colSpan="6">
                                            <div className="workspace-empty">
                                                <Building2 size={35} />
                                                <h3>No workspaces found</h3>
                                                <p>
                                                    {search
                                                        ? "Try another search term."
                                                        : "Create your first workspace to get started."}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>

                                ) : (

                                    filteredWorkspaces.map((workspace) => (

                                        <tr key={workspace.id}>

                                            <td>
                                                <div className="workspace-name-cell">
                                                    <div className="workspace-avatar">
                                                        <Building2 size={18} />
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {workspace.workspace_name}
                                                        </strong>
                                                        <small>
                                                            {workspace.workspace_slug}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                {workspace.business_type || "-"}
                                            </td>

                                            <td>
                                                <strong>
                                                    {workspace.admin_contact_name || "-"}
                                                </strong>
                                                <small className="workspace-email">
                                                    {workspace.admin_contact_email || "-"}
                                                </small>
                                            </td>

                                            <td>
                                                {workspace.phone || "-"}
                                            </td>

                                            <td>
                                                <span className={`workspace-status status-${workspace.status}`}>
                                                    <span className="status-dot"></span>

                                                    {workspace.status?.charAt(0).toUpperCase() +
                                                        workspace.status?.slice(1)}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="workspace-actions">

                                                    <button
                                                        className="action-btn view-btn"
                                                        title="View Workspace"
                                                        onClick={() =>
                                                            navigate(`/super-admin/workspaces/${workspace.id}`)
                                                        }
                                                    >
                                                        <Eye size={15} />
                                                        View
                                                    </button>

                                                    <button
                                                        className="action-btn edit-btn"
                                                        title="Edit Workspace"
                                                        onClick={() =>
                                                            navigate(`/super-admin/workspaces/${workspace.id}?edit=true`)
                                                        }
                                                    >
                                                        <Edit size={15} />
                                                        Edit
                                                    </button>

                                                    <button
                                                        className={`action-btn ${workspace.status === "active" ? "suspend-btn" : "activate-btn"}`}
                                                        disabled={updatingId === workspace.id}
                                                        onClick={() => handleStatusChange(workspace)}
                                                    >
                                                        {updatingId === workspace.id
                                                            ? "Updating..."
                                                            : workspace.status === "active"
                                                                ? "Suspend"
                                                                : "Activate"}
                                                    </button>

                                                </div>
                                            </td>

                                        </tr>

                                    ))

                                )}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}