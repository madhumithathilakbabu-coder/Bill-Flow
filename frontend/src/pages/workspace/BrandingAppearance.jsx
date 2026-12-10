import { Palette } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";

export default function BrandingAppearance() {
    const { branding } = useOutletContext();
    const tokens = [
        ["Primary color", branding.primary_color],
        ["Secondary color", branding.secondary_color],
        ["Accent color", branding.accent_color],
        ["Text color", branding.text_color],
        ["Font family", branding.font_family],
        ["Theme", branding.theme_mode]
    ];

    return (
        <main className="workspace-branding-readonly">
            <header>
                <span className="workspace-branding-icon"><Palette size={22} /></span>
                <div><h1>Branding & appearance</h1><p>Your workspace identity is managed centrally.</p></div>
            </header>
            <div className="workspace-branding-notice">
                The platform Super Admin manages workspace logos, colors, fonts and display settings. These settings are applied automatically across your workspace.
            </div>
            <section className="workspace-branding-card">
                <div className="workspace-branding-summary">
                    {branding.logo_url ? <img src={branding.logo_url} alt={`${branding.workspace_name} logo`} /> : <span>{branding.workspace_name?.slice(0, 1) || "W"}</span>}
                    <div><h2>{branding.workspace_name}</h2><p>{branding.welcome_message || "Workspace theme preview"}</p></div>
                </div>
                <div className="workspace-branding-tokens">
                    {tokens.map(([label, value]) => <div key={label}>
                        <span>{label}</span>
                        <strong>{label.toLowerCase().includes("color") && <i style={{ backgroundColor: value }} />}{value || "—"}</strong>
                    </div>)}
                </div>
            </section>
            <Link to="/workspace/dashboard" className="workspace-branding-return">Return to dashboard</Link>
        </main>
    );
}
