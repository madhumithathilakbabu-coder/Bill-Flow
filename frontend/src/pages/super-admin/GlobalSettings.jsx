import { useEffect, useState } from "react";
import {
    Settings,
    Globe,
    Bell,
    ShieldCheck,
    Save,
    RefreshCw
} from "lucide-react";
import api from "../../services/api";
import { usePlatformBranding } from "../../components/platformBrandingStore";

const initialSettings = {
    platform_name: "BillFlow",
    contact_email: "",
    support_phone: "",
    default_currency: "INR",
    timezone: "Asia/Kolkata",
    date_format: "DD-MM-YYYY",
    maintenance_mode: "false",
    user_registration: "true",
    email_notifications: "true",
    system_notifications: "true"
};

export default function GlobalSettings() {
    const { refreshBranding } = usePlatformBranding();
    const [settings, setSettings] = useState(initialSettings);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const response = await api.get("/global-settings");

            setSettings(prev => ({
                ...prev,
                ...response.data.settings
            }));

        } catch (error) {
            console.error(error);
            alert("Unable to load global settings.");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value, checked, type } = e.target;

        setSettings(prev => ({
            ...prev,
            [name]: type === "checkbox"
                ? String(checked)
                : value
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);

            await api.put("/global-settings", { settings });
            try {
                await refreshBranding();
            } catch (brandingError) {
                console.error("Global settings saved, but platform branding could not refresh:", brandingError);
            }

            alert("Global settings saved successfully!");

        } catch (error) {
            console.error(error);
            alert(
                error.response?.data?.message ||
                "Unable to save settings."
            );
        } finally {
            setSaving(false);
        }
    };

    const Toggle = ({ name, label, description }) => (
        <div className="gs-toggle-row">
            <div>
                <strong>{label}</strong>
                <p>{description}</p>
            </div>

            <label className="gs-switch">
                <input
                    type="checkbox"
                    name={name}
                    checked={settings[name] === "true"}
                    onChange={handleChange}
                />
                <span className="gs-slider"></span>
            </label>
        </div>
    );

    if (loading) {
        return <div className="gs-loading">Loading settings...</div>;
    }

    return (
        <div className="gs-page">

            <div className="gs-header">
                <div>
                    <h1>Global Settings</h1>
                    <p>Configure platform-wide preferences and controls.</p>
                </div>

                <button
                    className="gs-save-btn"
                    onClick={handleSave}
                    disabled={saving}
                >
                    <Save size={17} />
                    {saving ? "Saving..." : "Save Changes"}
                </button>
            </div>

            <form onSubmit={handleSave}>

                {/* GENERAL SETTINGS */}
                <section className="gs-card">
                    <div className="gs-section-heading">
                        <div className="gs-icon purple">
                            <Settings size={20} />
                        </div>
                        <div>
                            <h3>General Settings</h3>
                            <p>Basic information about your platform.</p>
                        </div>
                    </div>

                    <div className="gs-grid">

                        <div className="gs-field">
                            <label>Platform Name</label>
                            <input
                                name="platform_name"
                                value={settings.platform_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="gs-field">
                            <label>Contact Email</label>
                            <input
                                type="email"
                                name="contact_email"
                                value={settings.contact_email}
                                onChange={handleChange}
                                placeholder="support@example.com"
                            />
                        </div>

                        <div className="gs-field">
                            <label>Support Phone</label>
                            <input
                                name="support_phone"
                                value={settings.support_phone}
                                onChange={handleChange}
                                placeholder="+91 9876543210"
                            />
                        </div>

                    </div>
                </section>

                {/* REGIONAL SETTINGS */}
                <section className="gs-card">
                    <div className="gs-section-heading">
                        <div className="gs-icon blue">
                            <Globe size={20} />
                        </div>
                        <div>
                            <h3>Regional Settings</h3>
                            <p>Configure default currency, timezone and date format.</p>
                        </div>
                    </div>

                    <div className="gs-grid">

                        <div className="gs-field">
                            <label>Default Currency</label>
                            <select
                                name="default_currency"
                                value={settings.default_currency}
                                onChange={handleChange}
                            >
                                <option value="INR">INR - Indian Rupee</option>
                                <option value="USD">USD - US Dollar</option>
                                <option value="EUR">EUR - Euro</option>
                                <option value="GBP">GBP - British Pound</option>
                            </select>
                        </div>

                        <div className="gs-field">
                            <label>Timezone</label>
                            <select
                                name="timezone"
                                value={settings.timezone}
                                onChange={handleChange}
                            >
                                <option value="Asia/Kolkata">Asia/Kolkata</option>
                                <option value="UTC">UTC</option>
                                <option value="America/New_York">America/New_York</option>
                                <option value="Europe/London">Europe/London</option>
                            </select>
                        </div>

                        <div className="gs-field">
                            <label>Date Format</label>
                            <select
                                name="date_format"
                                value={settings.date_format}
                                onChange={handleChange}
                            >
                                <option value="DD-MM-YYYY">DD-MM-YYYY</option>
                                <option value="MM-DD-YYYY">MM-DD-YYYY</option>
                                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                            </select>
                        </div>

                    </div>
                </section>

                {/* NOTIFICATIONS */}
                <section className="gs-card">
                    <div className="gs-section-heading">
                        <div className="gs-icon orange">
                            <Bell size={20} />
                        </div>
                        <div>
                            <h3>Notification Settings</h3>
                            <p>Control platform-wide notification preferences.</p>
                        </div>
                    </div>

                    <Toggle
                        name="email_notifications"
                        label="Email Notifications"
                        description="Enable platform email notifications."
                    />

                    <Toggle
                        name="system_notifications"
                        label="System Notifications"
                        description="Enable in-app system notifications."
                    />
                </section>

                {/* PLATFORM CONTROLS */}
                <section className="gs-card">
                    <div className="gs-section-heading">
                        <div className="gs-icon green">
                            <ShieldCheck size={20} />
                        </div>
                        <div>
                            <h3>Platform Controls</h3>
                            <p>Manage platform access and availability settings.</p>
                        </div>
                    </div>

                    <Toggle
                        name="user_registration"
                        label="User Registration"
                        description="Allow new user registrations."
                    />

                    <Toggle
                        name="maintenance_mode"
                        label="Maintenance Mode"
                        description="Set the platform maintenance flag."
                    />
                </section>

                <div className="gs-bottom-actions">
                    <button
                        type="button"
                        className="gs-reset-btn"
                        onClick={fetchSettings}
                    >
                        <RefreshCw size={16} />
                        Reload Settings
                    </button>

                    <button
                        type="submit"
                        className="gs-save-btn"
                        disabled={saving}
                    >
                        <Save size={17} />
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </div>

            </form>
        </div>
    );
}