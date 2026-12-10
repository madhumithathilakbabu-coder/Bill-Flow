import { useEffect, useState } from "react";
import { ArrowLeft, Eye, Save } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import PageHeader from "../../components/admin/PageHeader";
import api from "../../services/api";

const initial = {
    logo_url: "",
    favicon_url: "",
    primary_color: "#52785A",
    secondary_color: "#35523A",
    accent_color: "#E6C969",
    background_color: "#F1F7F0",
    surface_color: "#FBFDF9",
    text_color: "#17221A",
    font_family: "Inter",
    theme_mode: "light",
    sidebar_style: "light",
    welcome_message: "",
    border_radius: "8px"
};
const colorFields = [
    ["primary_color", "Primary color", "Buttons, links and active states"],
    ["secondary_color", "Secondary color", "Navigation and brand accents"],
    ["accent_color", "Accent color", "Highlights and status accents"],
    ["background_color", "Page background", "Workspace page canvas"],
    ["surface_color", "Surface color", "Cards, menus and panels"],
    ["text_color", "Text color", "Default workspace text"]
];

export default function WorkspaceBrandingEditor() {
    const { id } = useParams();
    const [branding, setBranding] = useState(initial);
    const [workspaceName, setWorkspaceName] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([api.get(`/branding/${id}`), api.get(`/workspaces/${id}`)])
            .then(([brandResponse, workspaceResponse]) => {
                setBranding({ ...initial, ...brandResponse.data.branding });
                setWorkspaceName(workspaceResponse.data.workspace.workspace_name || "");
            })
            .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load workspace branding."))
            .finally(() => setLoading(false));
    }, [id]);

    const change = (event) => {
        setBranding((current) => ({ ...current, [event.target.name]: event.target.value }));
        setMessage("");
    };

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");
        try {
            const response = await api.put(`/branding/${id}`, branding);
            setMessage(response.data.message || "Workspace brand saved. Changes apply to all workspace screens.");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to save workspace branding.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="page-container">Loading workspace brand…</div>;

    return (
        <div className="page-container sa-brand-editor">
            <PageHeader title="Workspace branding" subtitle={`Set the company identity and visual theme for ${workspaceName || "this workspace"}.`} />
            <Link to={`/super-admin/workspaces/${id}`} className="sa-brand-back"><ArrowLeft size={16} /> Back to workspace</Link>
            {error && <div className="business-alert error">{error}</div>}
            {message && <div className="business-alert success">{message}</div>}
            <form onSubmit={save} className="sa-brand-grid">
                <div className="sa-brand-form">
                    <section className="sa-brand-card">
                        <div className="sa-brand-card-heading"><h2>Company identity</h2><p>Logo and welcome copy used throughout the workspace.</p></div>
                        <label>Logo image URL<input name="logo_url" type="url" value={branding.logo_url || ""} onChange={change} placeholder="https://company.example/logo.png" /></label>
                        <label>Favicon URL<input name="favicon_url" type="url" value={branding.favicon_url || ""} onChange={change} placeholder="https://company.example/favicon.ico" /></label>
                        <label>Welcome text<input name="welcome_message" value={branding.welcome_message || ""} onChange={change} placeholder={`Welcome to ${workspaceName || "your workspace"}`} /></label>
                    </section>
                    <section className="sa-brand-card">
                        <div className="sa-brand-card-heading"><h2>Brand colors</h2><p>Set the system colors used by the business screens.</p></div>
                        <div className="sa-brand-color-grid">
                            {colorFields.map(([name, label, description]) => <label className="sa-brand-color-field" key={name}>
                                <span><strong>{label}</strong><small>{description}</small></span>
                                <span className="sa-brand-color-input"><input type="color" name={name} value={branding[name] || initial[name]} onChange={change} /><input className="sa-brand-hex" name={name} value={branding[name] || initial[name]} pattern="^#[0-9A-Fa-f]{6}$" onChange={change} aria-label={`${label} hex value`} required /></span>
                            </label>)}
                        </div>
                    </section>
                    <section className="sa-brand-card">
                        <div className="sa-brand-card-heading"><h2>Typography and layout</h2><p>Consistent display settings on every workspace screen.</p></div>
                        <div className="sa-brand-settings-grid">
                            <label>Font family<select name="font_family" value={branding.font_family} onChange={change}>{["Inter", "Roboto", "Arial", "Poppins", "Open Sans"].map((font) => <option key={font}>{font}</option>)}</select></label>
                            <label>Theme<select name="theme_mode" value={branding.theme_mode} onChange={change}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label>
                            <label>Navigation style<select name="sidebar_style" value={branding.sidebar_style} onChange={change}><option value="light">Light</option><option value="dark">Dark</option><option value="brand">Brand color</option></select></label>
                            <label>Corner radius<select name="border_radius" value={branding.border_radius} onChange={change}>{["6px", "8px", "10px", "12px", "16px"].map((radius) => <option key={radius}>{radius}</option>)}</select></label>
                        </div>
                    </section>
                    <button className="sa-primary-btn sa-brand-save" disabled={saving}><Save size={17} />{saving ? "Saving…" : "Save workspace theme"}</button>
                </div>
                <aside className="sa-brand-preview-card">
                    <div className="sa-brand-card-heading"><h2><Eye size={18} /> Live preview</h2><p>Preview of the tenant operations view.</p></div>
                    <div className="sa-brand-preview" style={{ "--preview-primary": branding.primary_color, "--preview-secondary": branding.secondary_color, "--preview-accent": branding.accent_color, "--preview-background": branding.background_color, "--preview-surface": branding.surface_color, "--preview-text": branding.text_color, "--preview-font": branding.font_family, "--preview-radius": branding.border_radius }}>
                        <div className="sa-preview-sidebar" style={{ background: branding.sidebar_style === "brand" ? branding.primary_color : branding.sidebar_style === "dark" ? "#172033" : branding.surface_color, color: branding.sidebar_style === "light" ? branding.text_color : "#fff" }}>
                            <div className="sa-preview-logo">{branding.logo_url ? <img src={branding.logo_url} alt="Workspace logo preview" /> : <span>{workspaceName.slice(0, 1) || "W"}</span>}<strong>{workspaceName || "Workspace"}</strong></div>
                            <span className="active">Overview</span><span>Customers</span><span>Invoices</span><span>Reports</span>
                        </div>
                        <div className={`sa-preview-page ${branding.theme_mode === "dark" ? "dark" : ""}`}>
                            <div className="sa-preview-top"><span>Workspace overview</span><span className="sa-preview-user" /></div>
                            <h3>{branding.welcome_message || `Welcome to ${workspaceName || "your workspace"}`}</h3>
                            <p>Business overview</p>
                            <div className="sa-preview-stats"><span><small>Collected</small><b>₹82,450</b></span><span><small>Invoices</small><b>28</b></span></div>
                            <button>Create invoice</button>
                        </div>
                    </div>
                    <p className="sa-brand-preview-note">The saved theme loads from the workspace branding record after sign-in. Logo URL must be publicly reachable by workspace users.</p>
                </aside>
            </form>
        </div>
    );
}
