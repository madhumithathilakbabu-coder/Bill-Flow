import { useEffect, useState } from "react";
import api from "../../services/api";
import {
    Plus, Workflow, Trash2, Save, RefreshCw
} from "lucide-react";
import "./WorkflowSettings.css";

export default function WorkflowSettings() {
    const workspace = JSON.parse(localStorage.getItem("selectedWorkspace") || "{}");
    const workspaceId = workspace.workspace_id;

    const [workflows, setWorkflows] = useState([]);
    const [modules, setModules] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);

    const [form, setForm] = useState({
        workflow_name: "",
        description: "",
        module_id: "",
        steps: [{ step_name: "", assigned_role_id: "" }]
    });

    const loadData = async () => {
        try {
            const response = await api.get(`/workspace-workflows/${workspaceId}`);

            setWorkflows(response.data.workflows || []);
            setModules(response.data.modules || []);
            setRoles(response.data.roles || []);
        } catch (error) {
            alert(error.response?.data?.message || "Failed to load workflows");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (workspaceId) loadData();
    }, [workspaceId]);

    const updateStep = (index, field, value) => {
        const updated = [...form.steps];
        updated[index][field] = value;

        setForm({ ...form, steps: updated });
    };

    const addStep = () => {
        setForm({
            ...form,
            steps: [...form.steps, { step_name: "", assigned_role_id: "" }]
        });
    };

    const removeStep = (index) => {
        if (form.steps.length === 1) return;

        setForm({
            ...form,
            steps: form.steps.filter((_, i) => i !== index)
        });
    };

    const createWorkflow = async (e) => {
        e.preventDefault();

        if (!form.workflow_name.trim() || !form.module_id) {
            alert("Enter workflow name and select a module");
            return;
        }

        if (form.steps.some(step => !step.step_name.trim())) {
            alert("Enter a name for every workflow step");
            return;
        }

        try {
            setSaving(true);

            await api.post(`/workspace-workflows/${workspaceId}`, {
                ...form,
                steps: form.steps.map(step => ({
                    ...step,
                    assigned_role_id: step.assigned_role_id || null
                }))
            });

            alert("Workflow created successfully!");

            setForm({
                workflow_name: "",
                description: "",
                module_id: "",
                steps: [{ step_name: "", assigned_role_id: "" }]
            });

            setShowForm(false);
            loadData();

        } catch (error) {
            alert(error.response?.data?.message || "Failed to create workflow");
        } finally {
            setSaving(false);
        }
    };

    const changeStatus = async (workflowId, status) => {
        try {
            await api.patch(
                `/workspace-workflows/${workspaceId}/${workflowId}/status`,
                { status }
            );

            loadData();
        } catch (error) {
            alert(error.response?.data?.message || "Status update failed");
        }
    };

    if (loading) return <div className="workflow-loading">Loading workflows...</div>;

    return (
        <div className="workflow-page">

            <div className="workflow-header">
                <div>
                    <h1>Workflow Settings</h1>
                    <p>Create and manage approval workflows for your workspace.</p>
                </div>

                <button
                    className="workflow-primary-btn"
                    onClick={() => setShowForm(!showForm)}
                >
                    <Plus size={18} />
                    Create Workflow
                </button>
            </div>

            {showForm && (
                <form className="workflow-form" onSubmit={createWorkflow}>

                    <h2>Create New Workflow</h2>

                    <div className="workflow-form-grid">
                        <div>
                            <label>Workflow Name *</label>
                            <input
                                value={form.workflow_name}
                                onChange={e => setForm({
                                    ...form,
                                    workflow_name: e.target.value
                                })}
                                placeholder="Example: Invoice Approval"
                                required
                            />
                        </div>

                        <div>
                            <label>Select Module *</label>
                            <select
                                value={form.module_id}
                                onChange={e => setForm({
                                    ...form,
                                    module_id: e.target.value
                                })}
                                required
                            >
                                <option value="">Choose Module</option>
                                {modules.map(module => (
                                    <option key={module.id} value={module.id}>
                                        {module.module_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="workflow-description">
                        <label>Description</label>
                        <textarea
                            value={form.description}
                            onChange={e => setForm({
                                ...form,
                                description: e.target.value
                            })}
                            placeholder="Describe this workflow..."
                        />
                    </div>

                    <div className="workflow-steps-heading">
                        <h3>Workflow Steps</h3>
                        <button type="button" onClick={addStep}>
                            <Plus size={16} /> Add Step
                        </button>
                    </div>

                    {form.steps.map((step, index) => (
                        <div className="workflow-step-row" key={index}>

                            <span className="step-number">{index + 1}</span>

                            <input
                                placeholder="Step name"
                                value={step.step_name}
                                onChange={e => updateStep(
                                    index,
                                    "step_name",
                                    e.target.value
                                )}
                            />

                            <select
                                value={step.assigned_role_id}
                                onChange={e => updateStep(
                                    index,
                                    "assigned_role_id",
                                    e.target.value
                                )}
                            >
                                <option value="">No assigned role</option>
                                {roles.map(role => (
                                    <option key={role.id} value={role.id}>
                                        {role.role_name}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="button"
                                className="workflow-delete-step"
                                onClick={() => removeStep(index)}
                                title="Remove step"
                            >
                                <Trash2 size={17} />
                            </button>
                        </div>
                    ))}

                    <div className="workflow-form-actions">
                        <button
                            type="button"
                            className="workflow-cancel-btn"
                            onClick={() => setShowForm(false)}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="workflow-primary-btn"
                            disabled={saving}
                        >
                            <Save size={17} />
                            {saving ? "Saving..." : "Save Workflow"}
                        </button>
                    </div>
                </form>
            )}

            <div className="workflow-list-header">
                <h2>Existing Workflows</h2>
                <button onClick={loadData} className="workflow-refresh-btn">
                    <RefreshCw size={16} /> Refresh
                </button>
            </div>

            {workflows.length === 0 ? (
                <div className="workflow-empty">
                    <Workflow size={42} />
                    <h3>No workflows created yet</h3>
                    <p>Create your first workflow to manage business processes.</p>
                </div>
            ) : (
                <div className="workflow-cards">
                    {workflows.map(workflow => (
                        <div className="workflow-card" key={workflow.id}>

                            <div className="workflow-card-top">
                                <div className="workflow-icon">
                                    <Workflow size={22} />
                                </div>

                                <span className={`workflow-status ${workflow.status}`}>
                                    {workflow.status}
                                </span>
                            </div>

                            <h3>{workflow.workflow_name}</h3>

                            <p>{workflow.description || "No description provided"}</p>

                            <div className="workflow-meta">
                                <span>Module: {workflow.module_name}</span>
                                <span>{workflow.steps?.length || 0} Steps</span>
                            </div>

                            <div className="workflow-card-steps">
                                {workflow.steps?.map(step => (
                                    <div key={step.id} className="workflow-card-step">
                                        <span>{step.step_order}</span>
                                        <div>
                                            <strong>{step.step_name}</strong>
                                            <small>{step.role_name || "No assigned role"}</small>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="workflow-card-actions">
                                {workflow.status !== "active" ? (
                                    <button
                                        onClick={() => changeStatus(workflow.id, "active")}
                                    >
                                        Activate
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => changeStatus(workflow.id, "inactive")}
                                        className="deactivate-btn"
                                    >
                                        Deactivate
                                    </button>
                                )}
                            </div>

                        </div>
                    ))}
                </div>
            )}

        </div>
    );
}