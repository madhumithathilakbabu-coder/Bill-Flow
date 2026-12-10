import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import api from "../services/api";
import DynamicForm from "./DynamicForm";
import DynamicTable from "./DynamicTable";

function getWorkspaceId() {
    try {
        return JSON.parse(localStorage.getItem("selectedWorkspace") || "null")?.workspace_id;
    } catch {
        return null;
    }
}

export default function DynamicModule({ view = "list" }) {
    const { moduleKey, recordId } = useParams();
    const navigate = useNavigate();
    const [module, setModule] = useState(null);
    const [fields, setFields] = useState([]);
    const [records, setRecords] = useState([]);
    const [record, setRecord] = useState(null);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [archivingId, setArchivingId] = useState(null);
    const workspaceId = getWorkspaceId();
    const basePath = `/dynamic/${workspaceId}/modules/${moduleKey}`;

    const load = useCallback(async () => {
        if (!workspaceId) {
            setError("Select a workspace before opening this module.");
            setLoading(false);
            return;
        }
        setLoading(true);
        setError("");
        try {
            const requests = [
                api.get(basePath),
                view === "list" ? api.get(`${basePath}/records`) : Promise.resolve(null),
                recordId ? api.get(`${basePath}/records/${recordId}`) : Promise.resolve(null)
            ];
            const [moduleResponse, recordResponse, singleResponse] = await Promise.all(requests);
            setModule(moduleResponse.data.module);
            setFields(moduleResponse.data.fields || []);
            if (recordResponse) setRecords(recordResponse.data.records || []);
            if (singleResponse) setRecord(singleResponse.data.record);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to load this module.");
        } finally {
            setLoading(false);
        }
    }, [basePath, recordId, view, workspaceId]);

    useEffect(() => { load(); }, [load]);

    const visibleFields = useMemo(() => fields.filter((field) => Number(field.is_visible) === 1), [fields]);
    const filteredRecords = useMemo(() => {
        const needle = search.trim().toLowerCase();
        if (!needle) return records;
        return records.filter((item) => visibleFields.some((field) =>
            String(item.data?.[field.field_key] ?? "").toLowerCase().includes(needle)
        ));
    }, [records, search, visibleFields]);

    const archiveRecord = async (item) => {
        if (!window.confirm(`Archive record #${item.id}? It will no longer appear in this module.`)) return;
        setArchivingId(item.id);
        setError("");
        try {
            await api.patch(`${basePath}/records/${item.id}/archive`);
            setRecords((current) => current.filter((entry) => entry.id !== item.id));
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to archive this record.");
        } finally {
            setArchivingId(null);
        }
    };

    if (loading) return <div className="business-loading">Loading module…</div>;
    if (error && !module) return <section><div className="business-alert error">{error}</div></section>;
    if (!module) return null;
    if (view === "form") {
        if (recordId && !module.supports_update) return <div className="business-alert error">Editing is disabled for this module.</div>;
        if (!recordId && !module.supports_create) return <div className="business-alert error">Creating records is disabled for this module.</div>;
        return <DynamicForm module={module} fields={fields} record={record} recordId={recordId} basePath={basePath} />;
    }

    return (
        <section className="dynamic-module-page">
            <div className="business-heading">
                <div>
                    <span className="business-eyebrow">{module.category || "WORKSPACE MODULE"}</span>
                    <h1>{module.module_name}</h1>
                    <p>{module.description || "Manage workspace records in this configurable module."}</p>
                </div>
                {module.supports_create && (
                    <button className="business-button primary" onClick={() => navigate(`${basePath}/new`)}>
                        <Plus size={17} /> Add record
                    </button>
                )}
            </div>
            {error && <div className="business-alert error">{error}</div>}
            <DynamicTable
                fields={visibleFields}
                records={filteredRecords}
                search={search}
                onSearch={setSearch}
                canEdit={Boolean(module.supports_update)}
                canArchive={Boolean(module.supports_archive)}
                archivingId={archivingId}
                onEdit={(item) => navigate(`${basePath}/${item.id}/edit`)}
                onArchive={archiveRecord}
                onRefresh={load}
            />
        </section>
    );
}