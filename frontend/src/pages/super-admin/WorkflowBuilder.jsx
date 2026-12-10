import { useEffect, useState } from "react";
import {
    Plus, Search, Pencil, Trash2, Workflow,
    X, Save, RefreshCw, ArrowRight, ListChecks
} from "lucide-react";
import api from "../../services/api";

export default function WorkflowBuilder() {
    const [workflows, setWorkflows] = useState([]);
    const [modules, setModules] = useState([]);
    const [roles, setRoles] = useState([]);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const initialForm = {
        workflow_name: "",
        description: "",
        module_id: "",
        status: "draft",
        steps: [
            {
                step_name: "",
                step_order: 1,
                assigned_role_id: "",
                next_step_order: null
            }
        ]
    };

    const [form, setForm] = useState(initialForm);

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            setLoading(true);

            const [workflowRes, moduleRes, roleRes] = await Promise.all([
                api.get("/workflows"),
                api.get("/modules"),
                api.get("/roles")
            ]);

            setWorkflows(workflowRes.data.workflows || []);
            setModules(moduleRes.data.modules || []);
            setRoles(roleRes.data.roles || []);

        } catch (error) {
            console.error(error);
            alert("Unable to load workflow information.");
        } finally {
            setLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditingId(null);
        setForm(initialForm);
        setShowModal(true);
    };

    const openEditModal = async (id) => {
        try {
            const response = await api.get(`/workflows/${id}`);

            const workflow = response.data.workflow;
            const steps = response.data.steps || [];

            setEditingId(id);

            setForm({
                workflow_name: workflow.workflow_name,
                description: workflow.description || "",
                module_id: String(workflow.module_id),
                status: workflow.status,
                steps: steps.map((step, index) => ({
                    step_name: step.step_name,
                    step_order: Number(step.step_order),
                    assigned_role_id: step.assigned_role_id
                        ? String(step.assigned_role_id)
                        : "",
                    next_step_order: step.next_step_id
                        ? Number(
                            steps.find(
                                item => Number(item.id) === Number(step.next_step_id)
                            )?.step_order
                        )
                        : null
                }))
            });

            setShowModal(true);

        } catch (error) {
            console.error(error);
            alert("Unable to load workflow details.");
        }
    };

    const handleBasicChange = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleStepChange = (index, field, value) => {
        const updatedSteps = [...form.steps];

        updatedSteps[index] = {
            ...updatedSteps[index],
            [field]: value
        };

        setForm(prev => ({
            ...prev,
            steps: updatedSteps
        }));
    };

    const addStep = () => {
        const nextOrder = form.steps.length + 1;

        setForm(prev => ({
            ...prev,
            steps: [
                ...prev.steps,
                {
                    step_name: "",
                    step_order: nextOrder,
                    assigned_role_id: "",
                    next_step_order: null
                }
            ]
        }));
    };

    const removeStep = (index) => {
        if (form.steps.length <= 1) {
            alert("A workflow must have at least one step.");
            return;
        }

        const updatedSteps = form.steps
            .filter((_, i) => i !== index)
            .map((step, i) => ({
                ...step,
                step_order: i + 1
            }));

        setForm(prev => ({
            ...prev,
            steps: updatedSteps.map(step => ({
                ...step,
                next_step_order:
                    step.next_step_order === null
                        ? null
                        : Number(step.next_step_order) > updatedSteps.length
                            ? null
                            : step.next_step_order
            }))
        }));
    };

    const moveStep = (index, direction) => {
        const newIndex = index + direction;

        if (newIndex < 0 || newIndex >= form.steps.length) return;

        const updatedSteps = [...form.steps];

        [updatedSteps[index], updatedSteps[newIndex]] =
            [updatedSteps[newIndex], updatedSteps[index]];

        const reorderedSteps = updatedSteps.map((step, i) => ({
            ...step,
            step_order: i + 1
        }));

        setForm(prev => ({
            ...prev,
            steps: reorderedSteps
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.workflow_name.trim() || !form.module_id) {
            alert("Please enter workflow name and select a module.");
            return;
        }

        if (form.steps.some(step => !step.step_name.trim())) {
            alert("Please enter a name for every workflow stage.");
            return;
        }

        const orders = form.steps.map(step => Number(step.step_order));

        if (new Set(orders).size !== orders.length) {
            alert("Workflow stage orders must be unique.");
            return;
        }

        const payload = {
            ...form,
            module_id: Number(form.module_id),
            steps: form.steps.map(step => ({
                ...step,
                step_order: Number(step.step_order),
                assigned_role_id: step.assigned_role_id
                    ? Number(step.assigned_role_id)
                    : null,
                next_step_order: step.next_step_order
                    ? Number(step.next_step_order)
                    : null
            }))
        };

        try {
            setSaving(true);

            if (editingId) {
                await api.put(`/workflows/${editingId}`, payload);
                alert("Workflow updated successfully.");
            } else {
                await api.post("/workflows", payload);
                alert("Workflow created successfully.");
            }

            setShowModal(false);
            setForm(initialForm);
            setEditingId(null);

            fetchInitialData();

        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || "Unable to save workflow.");
        } finally {
            setSaving(false);
        }
    };

    const changeStatus = async (id, status) => {
        try {
            await api.patch(`/workflows/${id}/status`, { status });
            fetchInitialData();
        } catch (error) {
            alert(error.response?.data?.message || "Unable to update status.");
        }
    };

    const deleteWorkflow = async (id) => {
        if (!window.confirm("Are you sure you want to delete this workflow?")) {
            return;
        }

        try {
            await api.delete(`/workflows/${id}`);
            fetchInitialData();
        } catch (error) {
            alert(error.response?.data?.message || "Unable to delete workflow.");
        }
    };

    const filteredWorkflows = workflows.filter(workflow =>
        workflow.workflow_name.toLowerCase().includes(search.toLowerCase()) ||
        (workflow.module_name || "").toLowerCase().includes(search.toLowerCase())
    );

    const activeCount = workflows.filter(w => w.status === "active").length;
    const draftCount = workflows.filter(w => w.status === "draft").length;

    return (
        <div className="workflow-page">

            <div className="workflow-header">
                <div>
                    <h1>Workflow Builder</h1>
                    <p>Design and manage approval workflows for your modules.</p>
                </div>

                <button className="workflow-primary-btn" onClick={openCreateModal}>
                    <Plus size={18} />
                    Create Workflow
                </button>
            </div>

            <div className="workflow-stats">
                <div className="workflow-stat-card">
                    <div className="workflow-stat-icon purple">
                        <Workflow size={21} />
                    </div>
                    <div>
                        <span>Total Workflows</span>
                        <h2>{workflows.length}</h2>
                    </div>
                </div>

                <div className="workflow-stat-card">
                    <div className="workflow-stat-icon green">
                        <ListChecks size={21} />
                    </div>
                    <div>
                        <span>Active Workflows</span>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="workflow-stat-card">
                    <div className="workflow-stat-icon orange">
                        <RefreshCw size={21} />
                    </div>
                    <div>
                        <span>Draft Workflows</span>
                        <h2>{draftCount}</h2>
                    </div>
                </div>
            </div>

            <div className="workflow-content">

                <div className="workflow-toolbar">
                    <div>
                        <h3>All Workflows</h3>
                        <p>Manage your configured workflow processes.</p>
                    </div>

                    <div className="workflow-search">
                        <Search size={17} />
                        <input
                            type="text"
                            placeholder="Search workflows..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="workflow-empty">Loading workflows...</div>
                ) : filteredWorkflows.length === 0 ? (
                    <div className="workflow-empty">
                        <Workflow size={38} />
                        <h3>No workflows found</h3>
                        <p>Create your first workflow to get started.</p>
                    </div>
                ) : (
                    <div className="workflow-table-wrapper">
                        <table className="workflow-table">
                            <thead>
                                <tr>
                                    <th>Workflow Name</th>
                                    <th>Module</th>
                                    <th>Stages</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredWorkflows.map(workflow => (
                                    <tr key={workflow.id}>
                                        <td>
                                            <strong>{workflow.workflow_name}</strong>
                                            <small>{workflow.description || "No description"}</small>
                                        </td>

                                        <td>{workflow.module_name || "—"}</td>

                                        <td>
                                            <span className="workflow-stage-count">
                                                {workflow.total_steps || 0} stages
                                            </span>
                                        </td>

                                        <td>
                                            <select
                                                className={`workflow-status-select ${workflow.status}`}
                                                value={workflow.status}
                                                onChange={e =>
                                                    changeStatus(workflow.id, e.target.value)
                                                }
                                            >
                                                <option value="draft">Draft</option>
                                                <option value="active">Active</option>
                                                <option value="inactive">Inactive</option>
                                            </select>
                                        </td>

                                        <td>
                                            {workflow.created_at
                                                ? new Date(workflow.created_at).toLocaleDateString()
                                                : "—"}
                                        </td>

                                        <td>
                                            <div className="workflow-actions">
                                                <button
                                                    title="Edit workflow"
                                                    onClick={() => openEditModal(workflow.id)}
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    className="delete"
                                                    title="Delete workflow"
                                                    onClick={() => deleteWorkflow(workflow.id)}
                                                >
                                                    <Trash2 size={16} />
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

            {showModal && (
                <div className="workflow-modal-overlay">
                    <div className="workflow-modal">

                        <div className="workflow-modal-header">
                            <div>
                                <h2>{editingId ? "Edit Workflow" : "Create Workflow"}</h2>
                                <p>Configure workflow details and stages.</p>
                            </div>

                            <button
                                className="workflow-close-btn"
                                onClick={() => setShowModal(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>

                            <div className="workflow-form-grid">
                                <div className="workflow-form-group">
                                    <label>Workflow Name *</label>
                                    <input
                                        name="workflow_name"
                                        value={form.workflow_name}
                                        onChange={handleBasicChange}
                                        placeholder="Example: Invoice Approval"
                                        required
                                    />
                                </div>

                                <div className="workflow-form-group">
                                    <label>Module *</label>
                                    <select
                                        name="module_id"
                                        value={form.module_id}
                                        onChange={handleBasicChange}
                                        required
                                    >
                                        <option value="">Select Module</option>
                                        {modules.map(module => (
                                            <option key={module.id} value={module.id}>
                                                {module.module_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="workflow-form-group full">
                                    <label>Description</label>
                                    <textarea
                                        name="description"
                                        value={form.description}
                                        onChange={handleBasicChange}
                                        placeholder="Describe what this workflow does..."
                                        rows="3"
                                    />
                                </div>

                                <div className="workflow-form-group">
                                    <label>Initial Status</label>
                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleBasicChange}
                                    >
                                        <option value="draft">Draft</option>
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>

                            <div className="workflow-stage-section">
                                <div className="workflow-stage-heading">
                                    <div>
                                        <h3>Workflow Stages</h3>
                                        <p>Define each stage and its next transition.</p>
                                    </div>

                                    <button
                                        type="button"
                                        className="workflow-add-stage"
                                        onClick={addStep}
                                    >
                                        <Plus size={16} />
                                        Add Stage
                                    </button>
                                </div>

                                {form.steps.map((step, index) => (
                                    <div className="workflow-stage-card" key={index}>

                                        <div className="workflow-stage-top">
                                            <div className="workflow-stage-number">
                                                {index + 1}
                                            </div>

                                            <div>
                                                <strong>Stage {index + 1}</strong>
                                                <span>Configure stage details</span>
                                            </div>

                                            <div className="workflow-stage-move">
                                                <button
                                                    type="button"
                                                    disabled={index === 0}
                                                    onClick={() => moveStep(index, -1)}
                                                    title="Move up"
                                                >
                                                    ↑
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={index === form.steps.length - 1}
                                                    onClick={() => moveStep(index, 1)}
                                                    title="Move down"
                                                >
                                                    ↓
                                                </button>

                                                <button
                                                    type="button"
                                                    className="remove"
                                                    onClick={() => removeStep(index)}
                                                    title="Remove stage"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="workflow-form-grid">
                                            <div className="workflow-form-group">
                                                <label>Stage Name *</label>
                                                <input
                                                    value={step.step_name}
                                                    onChange={e =>
                                                        handleStepChange(
                                                            index,
                                                            "step_name",
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Example: Pending Approval"
                                                    required
                                                />
                                            </div>

                                            <div className="workflow-form-group">
                                                <label>Assigned Role</label>
                                                <select
                                                    value={step.assigned_role_id}
                                                    onChange={e =>
                                                        handleStepChange(
                                                            index,
                                                            "assigned_role_id",
                                                            e.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="">No specific role</option>
                                                    {roles.map(role => (
                                                        <option key={role.id} value={role.id}>
                                                            {role.role_name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="workflow-form-group full">
                                                <label>Next Stage</label>
                                                <select
                                                    value={step.next_step_order ?? ""}
                                                    onChange={e =>
                                                        handleStepChange(
                                                            index,
                                                            "next_step_order",
                                                            e.target.value
                                                                ? Number(e.target.value)
                                                                : null
                                                        )
                                                    }
                                                >
                                                    <option value="">End of workflow</option>

                                                    {form.steps
                                                        .filter(
                                                            item =>
                                                                Number(item.step_order) !==
                                                                Number(step.step_order)
                                                        )
                                                        .map(item => (
                                                            <option
                                                                key={item.step_order}
                                                                value={item.step_order}
                                                            >
                                                                {item.step_name ||
                                                                    `Stage ${item.step_order}`}
                                                            </option>
                                                        ))}
                                                </select>
                                            </div>
                                        </div>

                                        {index < form.steps.length - 1 && (
                                            <div className="workflow-stage-connector">
                                                <ArrowRight size={15} />
                                                Transition to next stage
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="workflow-modal-footer">
                                <button
                                    type="button"
                                    className="workflow-cancel-btn"
                                    onClick={() => setShowModal(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="workflow-primary-btn"
                                    disabled={saving}
                                >
                                    <Save size={17} />
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Workflow"
                                            : "Save Workflow"}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}