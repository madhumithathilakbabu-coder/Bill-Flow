import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Palette } from "lucide-react";
import api from "../../services/api";

const initialBranding = {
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
    login_background_url: "",
    welcome_message: "",
    border_radius: "8px"
};

export default function CreateWorkspace() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        workspace_name: "",
        business_type: "",
        admin_name: "",
        admin_email: "",
        phone: "",
        address: ""
    });

    const [branding, setBranding] = useState(initialBranding);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleBrandingChange = (e) => {
        setBranding({
            ...branding,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);

            const response = await api.post("/workspaces", {
                ...formData,
                branding
            });

            alert(response.data.message);

            navigate("/super-admin/workspaces");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to create workspace"
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container">

            <div className="page-header">
                <div>
                    <button
                        className="secondary-btn"
                        onClick={() => navigate("/super-admin/workspaces")}
                    >
                        <ArrowLeft size={16} /> Back
                    </button>

                    <h1>Create Workspace</h1>
                    <p>
                        Create a business workspace and configure its
                        identity.
                    </p>
                </div>
            </div>

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="form-card">

                {/* WORKSPACE INFORMATION */}

                <h3>Workspace Information</h3>

                <div className="form-grid">

                    <div className="form-group">
                        <label>Workspace Name *</label>
                        <input
                            type="text"
                            name="workspace_name"
                            value={formData.workspace_name}
                            onChange={handleChange}
                            placeholder="Enter workspace name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Business Type</label>
                        <select
                            name="business_type"
                            value={formData.business_type}
                            onChange={handleChange}
                        >
                            <option value="">Select Business Type</option>
                            <option value="Hotel">Hotel</option>
                            <option value="Construction">Construction</option>
                            <option value="Retail">Retail</option>
                            <option value="IT Services">IT Services</option>
                            <option value="Healthcare">Healthcare</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                </div>

                {/* ADMIN CONTACT */}

                <h3>Workspace Admin Contact</h3>

                <div className="form-grid">

                    <div className="form-group">
                        <label>Admin Name *</label>
                        <input
                            type="text"
                            name="admin_name"
                            value={formData.admin_name}
                            onChange={handleChange}
                            placeholder="Enter admin name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Admin Email *</label>
                        <input
                            type="email"
                            name="admin_email"
                            value={formData.admin_email}
                            onChange={handleChange}
                            placeholder="Enter admin email"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Phone Number</label>
                        <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="Enter phone number"
                        />
                    </div>

                    <div className="form-group">
                        <label>Address</label>
                        <textarea
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            placeholder="Enter business address"
                        />
                    </div>

                </div>

                {/* BRANDING CONFIGURATION */}

                <div className="branding-section">

                    <div className="branding-heading">
                        <div className="branding-icon">
                            <Palette size={22} />
                        </div>

                        <div>
                            <h3>Branding & Appearance</h3>
                            <p>
                                Customize the workspace identity, colors
                                and appearance.
                            </p>
                        </div>
                    </div>

                    <h4>Brand Assets</h4>

                    <div className="form-grid">

                        <div className="form-group">
                            <label>Company Logo URL</label>
                            <input
                                type="url"
                                name="logo_url"
                                value={branding.logo_url}
                                onChange={handleBrandingChange}
                                placeholder="https://example.com/logo.png"
                            />
                        </div>

                        <div className="form-group">
                            <label>Favicon URL</label>
                            <input
                                type="url"
                                name="favicon_url"
                                value={branding.favicon_url}
                                onChange={handleBrandingChange}
                                placeholder="https://example.com/favicon.ico"
                            />
                        </div>

                        <div className="form-group">
                            <label>Login Background Image URL</label>
                            <input
                                type="url"
                                name="login_background_url"
                                value={branding.login_background_url}
                                onChange={handleBrandingChange}
                                placeholder="https://example.com/background.jpg"
                            />
                        </div>

                        <div className="form-group">
                            <label>Welcome Message</label>
                            <input
                                type="text"
                                name="welcome_message"
                                value={branding.welcome_message}
                                onChange={handleBrandingChange}
                                placeholder="Welcome to your workspace"
                                maxLength={255}
                            />
                        </div>

                    </div>

                    <h4>Brand Colors</h4>

                    <div className="branding-color-grid">

                        {[
                            ["primary_color", "Primary Color"],
                            ["secondary_color", "Secondary Color"],
                            ["accent_color", "Accent Color"],
                            ["background_color", "Background Color"],
                            ["surface_color", "Surface Color"],
                            ["text_color", "Text Color"]
                        ].map(([name, label]) => (
                            <div className="branding-color-field" key={name}>
                                <label>{label}</label>

                                <div className="color-input-wrapper">
                                    <input
                                        type="color"
                                        name={name}
                                        value={branding[name]}
                                        onChange={handleBrandingChange}
                                    />

                                    <span>{branding[name]}</span>
                                </div>
                            </div>
                        ))}

                    </div>

                    <h4>Theme Preferences</h4>

                    <div className="form-grid">

                        <div className="form-group">
                            <label>Font Family</label>
                            <select
                                name="font_family"
                                value={branding.font_family}
                                onChange={handleBrandingChange}
                            >
                                <option value="Inter">Inter</option>
                                <option value="Roboto">Roboto</option>
                                <option value="Arial">Arial</option>
                                <option value="Poppins">Poppins</option>
                                <option value="Open Sans">Open Sans</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Theme Mode</label>
                            <select
                                name="theme_mode"
                                value={branding.theme_mode}
                                onChange={handleBrandingChange}
                            >
                                <option value="light">Light</option>
                                <option value="dark">Dark</option>
                                <option value="system">System</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Sidebar Style</label>
                            <select
                                name="sidebar_style"
                                value={branding.sidebar_style}
                                onChange={handleBrandingChange}
                            >
                                <option value="light">Light</option>
                                <option value="dark">Dark</option>
                                <option value="brand">Brand Color</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Border Radius</label>
                            <select
                                name="border_radius"
                                value={branding.border_radius}
                                onChange={handleBrandingChange}
                            >
                                <option value="6px">6px</option>
                                <option value="8px">8px</option>
                                <option value="10px">10px</option>
                                <option value="12px">12px</option>
                                <option value="16px">16px</option>
                            </select>
                        </div>

                    </div>

                    {/* LIVE BRAND PREVIEW */}

                    <h4>Brand Preview</h4>

                    <div
                        className="branding-preview"
                        style={{
                            backgroundColor: branding.background_color,
                            borderRadius: branding.border_radius,
                            fontFamily: branding.font_family
                        }}
                    >
                        <div
                            className="branding-preview-sidebar"
                            style={{
                                backgroundColor:
                                    branding.sidebar_style === "dark"
                                        ? "#17221A"
                                        : branding.sidebar_style === "brand"
                                            ? branding.primary_color
                                            : branding.surface_color
                            }}
                        >
                            {branding.logo_url ? (
                                <img
                                    src={branding.logo_url}
                                    alt="Brand logo"
                                />
                            ) : (
                                <strong
                                    style={{
                                        color:
                                            branding.sidebar_style === "dark"
                                                ? "#FFFFFF"
                                                : branding.sidebar_style === "brand"
                                                    ? "#FFFFFF"
                                                    : branding.text_color
                                    }}
                                >
                                    {formData.workspace_name || "Your Brand"}
                                </strong>
                            )}
                        </div>

                        <div className="branding-preview-content">
                            <span
                                style={{ color: branding.text_color }}
                            >
                                {branding.welcome_message ||
                                    "Welcome to your workspace"}
                            </span>

                            <button
                                type="button"
                                style={{
                                    backgroundColor: branding.primary_color,
                                    borderRadius: branding.border_radius
                                }}
                            >
                                Sample Button
                            </button>

                            <div
                                className="branding-preview-accent"
                                style={{
                                    backgroundColor: branding.accent_color
                                }}
                            />
                        </div>
                    </div>

                </div>

                {/* FORM ACTIONS */}

                <div className="form-actions">

                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => navigate("/super-admin/workspaces")}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="primary-btn"
                        disabled={loading}
                    >
                        <Save size={16} />
                        {loading ? "Creating..." : "Create Workspace"}
                    </button>

                </div>

            </form>
        </div>
    );
}