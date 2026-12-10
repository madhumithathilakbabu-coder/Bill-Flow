import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import api from "../../services/api";

function workspaceId() {
    try {
        return JSON.parse(localStorage.getItem("selectedWorkspace") || "null")?.workspace_id;
    } catch {
        return null;
    }
}

export default function AuditLogPage() {
    const [logs, setLogs] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const load = () => {
        setLoading(true);
        setError("");
        api.get(`/business/${workspaceId()}/audit-logs`, { params: { limit: 150 } })
            .then((response) => setLogs(response.data.logs || []))
            .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load audit activity."))
            .finally(() => setLoading(false));
    };
    useEffect(() => { load(); }, []);

    return (
        <section>
            <div className="business-heading">
                <div>
                    <span className="business-eyebrow">SECURITY & OPERATIONS</span>
                    <h1>Audit activity</h1>
                    <p>Recent invoice, payment and configurable-record changes in this workspace.</p>
                </div>
                <button className="business-button secondary" onClick={load}><RefreshCw size={16} /> Refresh</button>
            </div>
            {error && <div className="business-alert error">{error}</div>}
            <div className="business-list-card">
                {loading ? <div className="business-loading">Loading audit activity…</div> : logs.length === 0 ? (
                    <div className="business-empty"><div className="business-empty-icon"><Activity /></div><h3>No activity yet</h3><p>Important changes will appear here after users create or update records.</p></div>
                ) : (
                    <div className="business-table-scroll"><table className="business-table">
                        <thead><tr><th>Activity</th><th>Record</th><th>Actor ID</th><th>Summary</th><th>When</th></tr></thead>
                        <tbody>{logs.map((log) => <tr key={log.id}>
                            <td><strong>{log.action.replace(".", " ")}</strong></td>
                            <td>{log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ""}</td>
                            <td>{log.actor_user_id || "System"}</td>
                            <td>{log.summary?.invoice_number || log.summary?.module_name || (log.summary?.amount !== undefined ? `Amount ${log.summary.amount}` : log.summary?.message || "—")}</td>
                            <td>{new Date(log.created_at).toLocaleString()}</td>
                        </tr>)}</tbody>
                    </table></div>
                )}
            </div>
        </section>
    );
}
