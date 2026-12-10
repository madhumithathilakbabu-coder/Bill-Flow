import { useState } from "react";
import { Eye, Save } from "lucide-react";
import PageHeader from "../../components/admin/PageHeader";
import { DEFAULT_PLATFORM_BRANDING } from "../../components/platformBrandingDefaults";
import { usePlatformBranding } from "../../components/platformBrandingStore";
import api from "../../services/api";

const colorFields = [
    ["primary_color", "Primary color", "Buttons and active states"],
    ["secondary_color", "Secondary color", "Navigation and deep accents"],
    ["accent_color", "Accent color", "Highlights and details"],
    ["background_color", "Page background", "Platform canvas"],
    ["surface_color", "Surface color", "Cards and panels"],
    ["text_color", "Text color", "Main platform text"]
];

export default function PlatformBranding() {
    const { branding: currentBranding, refreshBranding } = usePlatformBranding();
    const [draft, setDraft] = useState(null);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const branding = draft || currentBranding;

    const change = (event) => {
        setDraft((current) => ({ ...(current || currentBranding), [event.target.name]: event.target.value }));
        setMessage("");
        setError("");
    };

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setMessage("");
        setError("");

        try {
            const response = await api.put("/platform-branding", { branding });
            await refreshBranding();
            setDraft(null);
            setMessage(response.data.message || "Platform branding saved.");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to save platform branding.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="page-container sa-brand-editor">
            <PageHeader
                title="Platform branding"
                subtitle="Customize the software identity shown on the login screen and Super Admin console."
            />
            {error && <div className="business-alert error">{error}</div>}
            {message && <div className="business-alert success">{message}</div>}
            <form onSubmit={save} className="sa-brand-grid">
                <div className="sa-brand-form">
                    <section className="sa-brand-card">
                        <div className="sa-brand-card-heading">
                            <h2>Software identity</h2>
                            <p>These details brand the platform itself; workspace themes remain separate.</p>
                        </div>
                        <label>Platform name<input name="platform_name" value={branding.platform_name} onChange={change} maxLength={80} required /></label>
                        <label>Logo image URL<input name="logo_url" type="url" value={branding.logo_url} onChange={change} placeholder="https://example.com/logo.png" /></label>
                        <label>Favicon URL<input name="favicon_url" type="url" value={branding.favicon_url} onChange={change} placeholder="https://example.com/favicon.ico" /></label>
                        <label>Login tagline<input name="tagline" value={branding.tagline} onChange={change} maxLength={140} /></label>
                        <label>Login description<textarea name="description" value={branding.description} onChange={change} maxLength={260} rows={3} /></label>
                    </section>
                    <section className="sa-brand-card">
                        <div className="sa-brand-card-heading">
                            <h2>Platform colors</h2>
                            <p>Changes apply to login and Super Admin screens, not company workspaces.</p>
                        </div>
                        <div className="sa-brand-color-grid">
                            {colorFields.map(([name, label, description]) => (
                                <label className="sa-brand-color-field" key={name}>
                                    <span><strong>{label}</strong><small>{description}</small></span>
                                    <span className="sa-brand-color-input">
                                        <input type="color" name={name} value={branding[name]} onChange={change} />
                                        <input className="sa-brand-hex" name={name} value={branding[name]} pattern="^#[0-9A-Fa-f]{6}$" onChange={change} aria-label={`${label} hex value`} required />
                                    </span>
                                </label>
                            ))}
                        </div>
                        <div className="sa-brand-settings-grid">
                            <label>Platform font
                                <select name="font_family" value={branding.font_family} onChange={change}>
                                    {["Inter", "Roboto", "Arial", "Poppins", "Open Sans"].map((font) => <option key={font}>{font}</option>)}
                                </select>
                            </label>
                        </div>
                    </section>
                    <button className="sa-primary-btn sa-brand-save" disabled={saving}>
                        <Save size={17} />{saving ? "Saving…" : "Save platform branding"}
                    </button>
                </div>
                <aside className="sa-brand-preview-card">
                    <div className="sa-brand-card-heading"><h2><Eye size={18} /> Live preview</h2><p>Preview of your platform identity.</p></div>
                    <div
                        className="sa-brand-preview"
                        style={{
                            "--preview-primary": branding.primary_color,
                            "--preview-secondary": branding.secondary_color,
                            "--preview-accent": branding.accent_color,
                            "--preview-background": branding.background_color,
                            "--preview-surface": branding.surface_color,
                            "--preview-text": branding.text_color,
                            "--preview-font": branding.font_family,
                            "--preview-radius": "12px"
                        }}
                    >
                        <div className="sa-preview-sidebar" style={{ background: branding.surface_color, color: branding.text_color }}>
                            <div className="sa-preview-logo">
                                {branding.logo_url ? <img src={branding.logo_url} alt="Platform logo preview" /> : <span>{branding.platform_name.slice(0, 1)}</span>}
                                <strong>{branding.platform_name}</strong>
                            </div>
                            <span className="active">Dashboard</span><span>Workspaces</span><span>Settings</span>
                        </div>
                        <div className="sa-preview-page">
                            <div className="sa-preview-top"><span>Super Admin Console</span><span className="sa-preview-user" /></div>
                            <h3>{branding.tagline || DEFAULT_PLATFORM_BRANDING.tagline}</h3>
                            <p>{branding.description || DEFAULT_PLATFORM_BRANDING.description}</p>
                            <div className="sa-preview-stats"><span><small>Workspaces</small><b>24</b></span><span><small>Users</small><b>186</b></span></div>
                            <button>Manage platform</button>
                        </div>
                    </div>
                    <p className="sa-brand-preview-note">Platform colors and typography are independent of each workspace&apos;s saved brand.</p>
                </aside>
            </form>
        </div>
    );
}
