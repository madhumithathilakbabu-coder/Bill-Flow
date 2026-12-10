import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Power, SlidersHorizontal } from "lucide-react";
import api from "../../services/api";

const fieldTypes = ["text", "textarea", "number", "email", "phone", "date", "dropdown", "multi-select", "checkbox", "radio", "url"];

function workspaceId() {
    try {
        return JSON.parse(localStorage.getItem("selectedWorkspace") || "null")?.workspace_id;
    } catch {
        return null;
    }
}

const emptyField = {
    field_label: "", field_key: "", field_type: "text", placeholder: "",
    default_value: "", is_required: false, is_visible: true, display_order: 0,
    options: "", min: "", max: "", maxLength: ""
};

export default function WorkspaceCustomFields() {
    const [modules, setModules] = useState([]);
    const [moduleId, setModuleId] = useState("");
    const [fields, setFields] = useState([]);
    const [form, setForm] = useState(emptyField);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const wid = workspaceId();
    const activeModule = useMemo(() => modules.find((item) => String(item.id) === String(moduleId)), [moduleId, modules]);

    const loadFields = useCallback(async (id = moduleId) => {
        if (!wid || !id) {
            setFields([]);
            return;
        }
        try {
            const response = await api.get(`/workspace-fields/${wid}/${id}`);
            setFields(response.data.fields || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to load custom fields.");
        }
    }, [moduleId, wid]);

    useEffect(() => {
        if (!wid) {
            setLoading(false);
            return;
        }
        api.get(`/dynamic/${wid}/modules`)
            .then((response) => {
                const list = response.data.modules || [];
                setModules(list);
                if (list.length) setModuleId(String(list[0].id));
            })
            .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load workspace modules."))
            .finally(() => setLoading(false));
    }, [wid]);

    useEffect(() => {
        if (moduleId) loadFields(moduleId);
    }, [loadFields, moduleId]);

    const createField = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");
        const needsOptions = ["dropdown", "multi-select", "radio"].includes(form.field_type);
        const options = needsOptions ? form.options.split(",").map((item) => item.trim()).filter(Boolean) : [];
        const validation_rules = Object.fromEntries(
            [["min", form.min], ["max", form.max], ["maxLength", form.maxLength]]
                .filter(([, value]) => value !== "")
                .map(([key, value]) => [key, Number(value)])
        );
        setSaving(true);
        try {
            await api.post(`/workspace-fields/${wid}/${moduleId}`, {
                field_label: form.field_label,
                field_key: form.field_key,
                field_type: form.field_type,
                placeholder: form.placeholder || null,
                default_value: form.default_value || null,
                is_required: form.is_required,
                is_visible: form.is_visible,
                display_order: Number(form.display_order) || 0,
                options,
                validation_rules
            });
            setForm(emptyField);
            setMessage("Custom field added. New records can now use it.");
            await loadFields(moduleId);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to create the custom field.");
        } finally {
            setSaving(false);
        }
    };

    const toggleField = async (field) => {
        const status = field.status === "active" ? "inactive" : "active";
        setError("");
        try {
            await api.patch(`/workspace-fields/${wid}/${moduleId}/${field.id}/status`, { status });
            await loadFields(moduleId);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to update custom field.");
        }
    };

    if (loading) return <div className="business-loading">Loading workspace field settings…</div>;
    return (
        <section>
            <div className="business-heading">
                <div>
                    <span className="business-eyebrow">WORKSPACE CONFIGURATION</span>
                    <h1>Custom fields</h1>
                    <p>Add workspace-specific fields to supported modules without changing application code.</p>
                </div>
                <span className="custom-fields-badge"><SlidersHorizontal size={16} /> {fields.length} fields</span>
            </div>
            {error && <div className="business-alert error">{error}</div>}
            {message && <div className="business-alert success">{message}</div>}
            {modules.length === 0 ? <div className="business-empty"><h3>No configurable modules</h3><p>Enable a module before adding workspace fields.</p></div> : (
                <>
                    <div className="business-list-card custom-fields-picker">
                        <label><span>Module</span><select value={moduleId} onChange={(event) => setModuleId(event.target.value)}>{modules.map((module) => <option key={module.id} value={module.id}>{module.module_name}</option>)}</select></label>
                        <p>{activeModule?.description || "Choose the module whose records should include this field."}</p>
                    </div>
                    <div className="custom-fields-layout">
                        <form className="business-form-card" onSubmit={createField}>
                            <h2><Plus size={19} /> Add a field</h2>
                            <div className="business-form-grid">
                                <label><span>Label *</span><input required value={form.field_label} onChange={(event) => setForm({ ...form, field_label: event.target.value })} placeholder="e.g. Site location" /></label>
                                <label><span>Field key *</span><input required pattern="[a-z][a-z0-9_]*" value={form.field_key} onChange={(event) => setForm({ ...form, field_key: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })} placeholder="site_location" /><small>Lowercase letters, numbers and underscores only.</small></label>
                                <label><span>Type *</span><select value={form.field_type} onChange={(event) => setForm({ ...form, field_type: event.target.value })}>{fieldTypes.map((type) => <option key={type} value={type}>{type.replace("-", " ")}</option>)}</select></label>
                                <label><span>Placeholder</span><input value={form.placeholder} onChange={(event) => setForm({ ...form, placeholder: event.target.value })} /></label>
                                <label className="span-two"><span>Default value</span><input value={form.default_value} onChange={(event) => setForm({ ...form, default_value: event.target.value })} /></label>
                                {["dropdown", "multi-select", "radio"].includes(form.field_type) && <label className="span-two"><span>Options (comma separated) *</span><textarea required rows="2" value={form.options} onChange={(event) => setForm({ ...form, options: event.target.value })} placeholder="Option one, Option two" /></label>}
                                {form.field_type === "number" && <>
                                    <label><span>Minimum value</span><input type="number" value={form.min} onChange={(event) => setForm({ ...form, min: event.target.value })} /></label>
                                    <label><span>Maximum value</span><input type="number" value={form.max} onChange={(event) => setForm({ ...form, max: event.target.value })} /></label>
                                </>}
                                <label><span>Display order</span><input type="number" value={form.display_order} onChange={(event) => setForm({ ...form, display_order: event.target.value })} /></label>
                                <div className="custom-field-flags">
                                    <label><input type="checkbox" checked={form.is_required} onChange={(event) => setForm({ ...form, is_required: event.target.checked })} /> Required</label>
                                    <label><input type="checkbox" checked={form.is_visible} onChange={(event) => setForm({ ...form, is_visible: event.target.checked })} /> Visible in forms</label>
                                </div>
                            </div>
                            <div className="business-form-actions"><button className="business-button primary" disabled={saving}>{saving ? "Adding…" : "Add custom field"}</button></div>
                        </form>
                        <div className="business-list-card custom-fields-list">
                            <div className="business-card-heading"><div><h2>Configured fields</h2><p>Global fields come from the Super Admin. Workspace fields are managed here.</p></div></div>
                            {fields.length === 0 ? <div className="business-empty compact">No fields are configured for this module yet.</div> : fields.map((field) => (
                                <article className="custom-field-row" key={field.id}>
                                    <div><strong>{field.field_label}</strong><small>{field.field_key} · {field.field_type}{Number(field.is_required) ? " · required" : ""}</small></div>
                                    <div className="custom-field-row-actions">
                                        <span className={`custom-field-scope ${Number(field.workspace_custom) ? "workspace" : ""}`}>{Number(field.workspace_custom) ? "Workspace" : "Global"}</span>
                                        {Number(field.workspace_custom) === 1 && <button className="business-icon-button" aria-label={`${field.status === "active" ? "Deactivate" : "Activate"} ${field.field_label}`} onClick={() => toggleField(field)}><Power size={16} /></button>}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
