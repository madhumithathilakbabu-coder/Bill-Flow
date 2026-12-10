import { useEffect, useState } from "react";
import {
    Plus,
    Search,
    Edit,
    Eye,
    EyeOff,
    RefreshCw,
    X,
    Save,
    Layers,
    Trash2
} from "lucide-react";

import api from "../../services/api";

const fieldTypes = [
    "text",
    "textarea",
    "number",
    "email",
    "phone",
    "date",
    "dropdown",
    "multi-select",
    "checkbox",
    "radio",
    "file",
    "url"
];

const emptyField = {
    field_label: "",
    field_key: "",
    field_type: "text",
    placeholder: "",
    default_value: "",
    is_required: false,
    is_visible: true,
    display_order: 0,
    options: [],
    validation_rules: {
        min: "",
        max: "",
        minLength: "",
        maxLength: ""
    }
};

function FormBuilder() {
    const [modules, setModules] = useState([]);
    const [selectedModule, setSelectedModule] = useState("");
    const [fields, setFields] = useState([]);

    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyField);
    const [optionsText, setOptionsText] = useState("");

    // Fetch modules
    const fetchModules = async () => {
        try {
            const response = await api.get("/modules");

            const activeModules = (response.data.modules || []).filter(
                (module) => module.status === "active"
            );

            setModules(activeModules);

            if (activeModules.length > 0) {
                setSelectedModule((current) =>
                    current || String(activeModules[0].id)
                );
            }

        } catch (error) {
            setError("Unable to load modules.");
        }
    };

    // Fetch fields
    const fetchFields = async () => {
        if (!selectedModule) {
            setFields([]);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                `/modules/${selectedModule}/fields`
            );

            setFields(response.data.fields || []);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load fields."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchModules();
    }, []);

    useEffect(() => {
        fetchFields();
    }, [selectedModule]);

    // Generate field key
    const generateKey = (value) =>
        value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");

    // Input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "field_label" && !editingId
                ? { field_key: generateKey(value) }
                : {})
        }));
    };

    // Open create form
    const openCreateForm = () => {
        setEditingId(null);

        setForm({
            ...emptyField,
            display_order: fields.length + 1
        });

        setOptionsText("");
        setError("");
        setShowForm(true);
    };

    // Open edit form
    const openEditForm = (field) => {
        setEditingId(field.id);

        const rules = field.validation_rules || {};

        setForm({
            field_label: field.field_label,
            field_key: field.field_key,
            field_type: field.field_type,
            placeholder: field.placeholder || "",
            default_value: field.default_value || "",
            is_required: Boolean(field.is_required),
            is_visible: Boolean(field.is_visible),
            display_order: field.display_order || 0,
            options: field.options || [],
            validation_rules: {
                min: rules.min ?? "",
                max: rules.max ?? "",
                minLength: rules.minLength ?? "",
                maxLength: rules.maxLength ?? ""
            }
        });

        setOptionsText(
            (field.options || []).join(", ")
        );

        setError("");
        setShowForm(true);
    };

    // Save field
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedModule) {
            setError("Please select a module.");
            return;
        }

        const needsOptions = [
            "dropdown",
            "multi-select",
            "radio"
        ].includes(form.field_type);

        const options = needsOptions
            ? optionsText.split(",").map((item) => item.trim()).filter(Boolean)
            : [];

        if (needsOptions && options.length === 0) {
            setError("Please enter at least one option.");
            return;
        }

        const validation_rules = Object.fromEntries(
            Object.entries(form.validation_rules)
                .filter(([, value]) => value !== "")
                .map(([key, value]) => [
                    key,
                    Number(value)
                ])
        );

        const payload = {
            ...form,
            options,
            validation_rules,
            display_order: Number(form.display_order) || 0
        };

        try {
            setSaving(true);
            setError("");

            if (editingId) {
                await api.put(
                    `/modules/${selectedModule}/fields/${editingId}`,
                    payload
                );
            } else {
                await api.post(
                    `/modules/${selectedModule}/fields`,
                    payload
                );
            }

            setShowForm(false);
            setEditingId(null);

            await fetchFields();

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to save field."
            );
        } finally {
            setSaving(false);
        }
    };

    // Change field status
    const toggleFieldStatus = async (field) => {
        const newStatus =
            field.status === "active" ? "inactive" : "active";

        if (!window.confirm(`Change field status to ${newStatus}?`)) {
            return;
        }

        try {
            await api.patch(
                `/modules/${selectedModule}/fields/${field.id}/status`,
                { status: newStatus }
            );

            await fetchFields();

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to update field status."
            );
        }
    };

    // Search
    const filteredFields = fields.filter((field) =>
        field.field_label.toLowerCase().includes(search.toLowerCase()) ||
        field.field_key.toLowerCase().includes(search.toLowerCase())
    );

    const selectedModuleData = modules.find(
        (module) => String(module.id) === String(selectedModule)
    );

    return (
        <div className="page-container form-builder">

            {/* Header */}
            <div className="form-builder-header">
                <div>
                    <h1>Dynamic Form Builder</h1>
                    <p>
                        Configure custom fields for your application modules.
                    </p>
                </div>

                <button
                    className="form-add-btn"
                    onClick={openCreateForm}
                    disabled={!selectedModule}
                >
                    <Plus size={17} />
                    Add New Field
                </button>
            </div>

            {/* Module Selection */}
            <div className="form-module-selector">

                <div className="form-module-icon">
                    <Layers size={22} />
                </div>

                <div className="form-module-select">
                    <label>Select Module</label>

                    <select
                        value={selectedModule}
                        onChange={(e) => {
                            setSelectedModule(e.target.value);
                            setShowForm(false);
                        }}
                    >
                        {modules.length === 0 && (
                            <option value="">No active modules available</option>
                        )}

                        {modules.map((module) => (
                            <option key={module.id} value={module.id}>
                                {module.module_name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="form-module-count">
                    <strong>{fields.length}</strong>
                    <span>Configured Fields</span>
                </div>

            </div>

            {error && (
                <div className="form-builder-error">
                    {error}
                    <button onClick={() => setError("")}>
                        <X size={15} />
                    </button>
                </div>
            )}

            {/* Field Editor */}
            {showForm && (

                <div className="field-editor-card">

                    <div className="field-editor-header">
                        <div>
                            <h3>
                                {editingId ? "Edit Field" : "Create New Field"}
                            </h3>
                            <p>
                                {selectedModuleData?.module_name}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="field-close-btn"
                            onClick={() => setShowForm(false)}
                        >
                            <X size={19} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="field-editor-grid">

                            <div className="field-form-group">
                                <label>Field Label *</label>
                                <input
                                    name="field_label"
                                    value={form.field_label}
                                    onChange={handleChange}
                                    placeholder="Example: Customer Name"
                                    required
                                />
                            </div>

                            <div className="field-form-group">
                                <label>Field Key *</label>
                                <input
                                    name="field_key"
                                    value={form.field_key}
                                    onChange={handleChange}
                                    placeholder="customer_name"
                                    required
                                    readOnly={!editingId}
                                />
                            </div>

                            <div className="field-form-group">
                                <label>Field Type *</label>

                                <select
                                    name="field_type"
                                    value={form.field_type}
                                    onChange={handleChange}
                                >
                                    {fieldTypes.map((type) => (
                                        <option key={type} value={type}>
                                            {type.charAt(0).toUpperCase() + type.slice(1)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="field-form-group">
                                <label>Placeholder</label>
                                <input
                                    name="placeholder"
                                    value={form.placeholder}
                                    onChange={handleChange}
                                    placeholder="Enter placeholder"
                                />
                            </div>

                            <div className="field-form-group">
                                <label>Default Value</label>
                                <input
                                    name="default_value"
                                    value={form.default_value}
                                    onChange={handleChange}
                                    placeholder="Optional default value"
                                />
                            </div>

                            <div className="field-form-group">
                                <label>Display Order</label>
                                <input
                                    type="number"
                                    min="0"
                                    name="display_order"
                                    value={form.display_order}
                                    onChange={handleChange}
                                />
                            </div>

                            {["dropdown", "multi-select", "radio"].includes(form.field_type) && (

                                <div className="field-form-group full-width">
                                    <label>Options *</label>
                                    <textarea
                                        value={optionsText}
                                        onChange={(e) => setOptionsText(e.target.value)}
                                        placeholder="Individual, Business, Enterprise"
                                        rows={3}
                                        required
                                    />
                                    <small>
                                        Separate each option with a comma.
                                    </small>
                                </div>

                            )}

                            {form.field_type === "number" && (
                                <>
                                    <div className="field-form-group">
                                        <label>Minimum Value</label>
                                        <input
                                            type="number"
                                            value={form.validation_rules.min}
                                            onChange={(e) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    validation_rules: {
                                                        ...previous.validation_rules,
                                                        min: e.target.value
                                                    }
                                                }))
                                            }
                                        />
                                    </div>

                                    <div className="field-form-group">
                                        <label>Maximum Value</label>
                                        <input
                                            type="number"
                                            value={form.validation_rules.max}
                                            onChange={(e) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    validation_rules: {
                                                        ...previous.validation_rules,
                                                        max: e.target.value
                                                    }
                                                }))
                                            }
                                        />
                                    </div>
                                </>
                            )}

                            {["text", "textarea"].includes(form.field_type) && (
                                <>
                                    <div className="field-form-group">
                                        <label>Minimum Length</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={form.validation_rules.minLength}
                                            onChange={(e) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    validation_rules: {
                                                        ...previous.validation_rules,
                                                        minLength: e.target.value
                                                    }
                                                }))
                                            }
                                        />
                                    </div>

                                    <div className="field-form-group">
                                        <label>Maximum Length</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={form.validation_rules.maxLength}
                                            onChange={(e) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    validation_rules: {
                                                        ...previous.validation_rules,
                                                        maxLength: e.target.value
                                                    }
                                                }))
                                            }
                                        />
                                    </div>
                                </>
                            )}

                        </div>

                        <div className="field-checkboxes">

                            <label>
                                <input
                                    type="checkbox"
                                    checked={form.is_required}
                                    onChange={(e) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            is_required: e.target.checked
                                        }))
                                    }
                                />
                                Required Field
                            </label>

                            <label>
                                <input
                                    type="checkbox"
                                    checked={form.is_visible}
                                    onChange={(e) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            is_visible: e.target.checked
                                        }))
                                    }
                                />
                                Visible Field
                            </label>

                        </div>

                        <div className="field-editor-actions">

                            <button
                                type="button"
                                className="field-cancel-btn"
                                onClick={() => setShowForm(false)}
                                disabled={saving}
                            >
                                <X size={16} />
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="field-save-btn"
                                disabled={saving}
                            >
                                <Save size={16} />
                                {saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Save Changes"
                                        : "Create Field"}
                            </button>

                        </div>

                    </form>

                </div>

            )}

            {/* Fields List */}
            <div className="configured-fields-card">

                <div className="configured-fields-header">

                    <div>
                        <h3>Configured Fields</h3>
                        <p>
                            Fields configured for{" "}
                            {selectedModuleData?.module_name || "the selected module"}.
                        </p>
                    </div>

                    <div className="configured-fields-tools">

                        <div className="configured-search">
                            <Search size={16} />

                            <input
                                placeholder="Search fields..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <button
                            className="configured-refresh-btn"
                            onClick={fetchFields}
                            disabled={loading}
                        >
                            <RefreshCw
                                size={16}
                                className={loading ? "refresh-spinning" : ""}
                            />
                        </button>

                    </div>

                </div>

                {loading ? (

                    <div className="field-list-message">
                        Loading fields...
                    </div>

                ) : filteredFields.length === 0 ? (

                    <div className="field-list-empty">
                        <Layers size={35} />
                        <h3>No Fields Configured</h3>
                        <p>Add your first custom field to this module.</p>

                        <button
                            onClick={openCreateForm}
                            disabled={!selectedModule}
                        >
                            <Plus size={16} />
                            Add Field
                        </button>
                    </div>

                ) : (

                    <div className="configured-fields-table-wrap">

                        <table className="configured-fields-table">

                            <thead>
                                <tr>
                                    <th>Field</th>
                                    <th>Type</th>
                                    <th>Required</th>
                                    <th>Visibility</th>
                                    <th>Order</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredFields.map((field) => (

                                    <tr key={field.id}>

                                        <td>
                                            <strong>{field.field_label}</strong>
                                            <small>{field.field_key}</small>
                                        </td>

                                        <td>
                                            <span className="field-type-badge">
                                                {field.field_type}
                                            </span>
                                        </td>

                                        <td>
                                            {field.is_required
                                                ? "Required"
                                                : "Optional"}
                                        </td>

                                        <td>
                                            {field.is_visible
                                                ? "Visible"
                                                : "Hidden"}
                                        </td>

                                        <td>{field.display_order}</td>

                                        <td>
                                            <span className={`field-status ${field.status}`}>
                                                {field.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="field-row-actions">

                                                <button
                                                    title="Edit field"
                                                    onClick={() => openEditForm(field)}
                                                >
                                                    <Edit size={15} />
                                                </button>

                                                <button
                                                    title={field.status === "active"
                                                        ? "Deactivate field"
                                                        : "Activate field"}
                                                    onClick={() => toggleFieldStatus(field)}
                                                >
                                                    {field.status === "active"
                                                        ? <EyeOff size={15} />
                                                        : <Eye size={15} />}
                                                </button>

                                            </div>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}

export default FormBuilder;