import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import api from "../services/api";

const choicesFor = (field) => (Array.isArray(field.options) ? field.options : []).map((option) => (
    typeof option === "string" ? { label: option, value: option } : { label: option.label ?? option.value, value: option.value }
));

const initialValue = (field) => {
    if (field.default_value !== null && field.default_value !== undefined) {
        if (field.field_type === "checkbox") return ["true", "1", true, 1].includes(field.default_value);
        if (field.field_type === "multi-select" && typeof field.default_value === "string") {
            try {
                const parsed = JSON.parse(field.default_value);
                return Array.isArray(parsed) ? parsed : [field.default_value];
            } catch {
                return field.default_value ? [field.default_value] : [];
            }
        }
        return field.default_value;
    }
    if (field.field_type === "checkbox") return false;
    if (field.field_type === "multi-select") return [];
    return "";
};

export default function DynamicForm({ module, fields, record, recordId, basePath }) {
    const navigate = useNavigate();
    const [values, setValues] = useState({});
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const visibleFields = useMemo(() => fields.filter((field) => Number(field.is_visible) === 1), [fields]);

    useEffect(() => {
        const defaults = Object.fromEntries(visibleFields.map((field) => [field.field_key, initialValue(field)]));
        setValues({ ...defaults, ...(record?.data || {}) });
    }, [record, visibleFields]);

    const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));

    const renderField = (field) => {
        const value = values[field.field_key] ?? "";
        const common = {
            id: `dynamic-${field.field_key}`,
            required: Number(field.is_required) === 1,
            placeholder: field.placeholder || "",
            onChange: (event) => change(field.field_key, event.target.value)
        };
        if (field.field_type === "textarea") return <textarea {...common} rows="4" value={value} />;
        if (field.field_type === "dropdown") {
            return <select {...common} value={value}>
                <option value="">Choose an option</option>
                {choicesFor(field).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>;
        }
        if (field.field_type === "multi-select") {
            return <select
                {...common}
                multiple
                value={Array.isArray(value) ? value : []}
                onChange={(event) => change(field.field_key, Array.from(event.target.selectedOptions, (option) => option.value))}
            >
                {choicesFor(field).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>;
        }
        if (field.field_type === "checkbox") {
            return <input id={common.id} type="checkbox" required={common.required} checked={Boolean(value)} onChange={(event) => change(field.field_key, event.target.checked)} />;
        }
        if (field.field_type === "radio") {
            return <div className="dynamic-radio-group">{choicesFor(field).map((option) => (
                <label key={option.value}>
                    <input type="radio" name={field.field_key} value={option.value} required={common.required} checked={value === option.value} onChange={() => change(field.field_key, option.value)} />
                    {option.label}
                </label>
            ))}</div>;
        }
        const types = { number: "number", email: "email", phone: "tel", date: "date", url: "url" };
        return <input
            {...common}
            type={types[field.field_type] || "text"}
            value={value}
            min={field.validation_rules?.min}
            max={field.validation_rules?.max}
            maxLength={field.validation_rules?.maxLength ?? field.validation_rules?.max_length}
        />;
    };

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const path = `${basePath}/records${recordId ? `/${recordId}` : ""}`;
            if (recordId) await api.put(path, { data: values });
            else await api.post(path, { data: values });
            navigate(basePath);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to save this record.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="dynamic-module-page">
            <div className="business-heading">
                <div>
                    <span className="business-eyebrow">{module.module_name}</span>
                    <h1>{recordId ? "Edit record" : "Create record"}</h1>
                    <p>Complete the configured fields for this workspace module.</p>
                </div>
                <Link className="business-button secondary" to={basePath}><ArrowLeft size={16} /> Back to list</Link>
            </div>
            <form className="business-form-card" onSubmit={save}>
                {error && <div className="business-alert error">{error}</div>}
                {visibleFields.length === 0 ? (
                    <div className="business-empty compact">No active visible fields are configured. Ask your administrator to add fields before creating records.</div>
                ) : (
                    <div className="business-form-grid">
                        {visibleFields.map((field) => (
                            <label key={field.id} className={field.field_type === "textarea" ? "span-two" : ""} htmlFor={`dynamic-${field.field_key}`}>
                                <span>{field.field_label}{Number(field.is_required) === 1 && " *"}</span>
                                {renderField(field)}
                                {field.field_type === "file" && <small>Enter a file URL. Direct file uploads are not configured.</small>}
                            </label>
                        ))}
                    </div>
                )}
                <div className="business-form-actions">
                    <Link className="business-button secondary" to={basePath}>Cancel</Link>
                    <button className="business-button primary" disabled={saving || visibleFields.length === 0}>
                        <Save size={16} /> {saving ? "Saving…" : recordId ? "Save changes" : "Create record"}
                    </button>
                </div>
            </form>
        </section>
    );
}