import { useEffect, useState } from "react";
import { Save, Settings, Building2, Bell, Globe } from "lucide-react";
import api from "../../services/api";
import "./GeneralSettings.css";

export default function GeneralSettings() {
    const workspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "{}"
    );

    const workspaceId = workspace.workspace_id;

    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        workspace_name: "",
        business_type: "",
        phone: "",
        address: "",
        admin_contact_name: "",
        admin_contact_email: "",
        timezone: "Asia/Kolkata",
        date_format: "DD/MM/YYYY",
        language: "English",
        notification_email: "",
        enable_notifications: "1"
    });

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const response = await api.get(
                    `/workspace-general-settings/${workspaceId}`
                );

                const workspaceData = response.data.workspace || {};
                const settings = response.data.settings || {};

                setForm({
                    workspace_name: workspaceData.workspace_name || "",
                    business_type: workspaceData.business_type || "",
                    phone: workspaceData.phone || "",
                    address: workspaceData.address || "",
                    admin_contact_name: workspaceData.admin_contact_name || "",
                    admin_contact_email: workspaceData.admin_contact_email || "",
                    timezone: settings.general_timezone || "Asia/Kolkata",
                    date_format: settings.general_date_format || "DD/MM/YYYY",
                    language: settings.general_language || "English",
                    notification_email: settings.general_notification_email || "",
                    enable_notifications: settings.general_enable_notifications || "1"
                });

            } catch (error) {
                alert(error.response?.data?.message || "Failed to load settings");
            }
        };

        if (workspaceId) loadSettings();
    }, [workspaceId]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);

            await api.put(
                `/workspace-general-settings/${workspaceId}`,
                form
            );

            // Keep the selected workspace name in sync.
            const selected = JSON.parse(
                localStorage.getItem("selectedWorkspace") || "{}"
            );

            selected.workspace_name = form.workspace_name;

            localStorage.setItem(
                "selectedWorkspace",
                JSON.stringify(selected)
            );

            alert("General settings saved successfully!");

        } catch (error) {
            alert(error.response?.data?.message || "Failed to save settings");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="general-settings-page">

            <div className="general-settings-header">
                <div>
                    <h1>General Settings</h1>
                    <p>Manage your workspace information and preferences.</p>
                </div>
                <Settings size={36} color="#4f46e5" />
            </div>

            <form onSubmit={handleSave}>

                <div className="general-settings-card">
                    <div className="general-card-title">
                        <Building2 size={21} />
                        <h2>Workspace Information</h2>
                    </div>

                    <div className="general-settings-grid">
                        <div>
                            <label>Workspace Name *</label>
                            <input
                                name="workspace_name"
                                value={form.workspace_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>Business Type</label>
                            <input
                                name="business_type"
                                value={form.business_type}
                                onChange={handleChange}
                                placeholder="Example: Retail"
                            />
                        </div>

                        <div>
                            <label>Phone Number</label>
                            <input
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Admin Contact Name</label>
                            <input
                                name="admin_contact_name"
                                value={form.admin_contact_name}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Admin Email</label>
                            <input
                                type="email"
                                name="admin_contact_email"
                                value={form.admin_contact_email}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="general-full-width">
                            <label>Business Address</label>
                            <textarea
                                name="address"
                                value={form.address}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </div>

                <div className="general-settings-card">
                    <div className="general-card-title">
                        <Globe size={21} />
                        <h2>Regional Preferences</h2>
                    </div>

                    <div className="general-settings-grid">
                        <div>
                            <label>Timezone</label>
                            <select
                                name="timezone"
                                value={form.timezone}
                                onChange={handleChange}
                            >
                                <option value="Asia/Kolkata">India (IST)</option>
                                <option value="UTC">UTC</option>
                                <option value="America/New_York">New York</option>
                                <option value="Europe/London">London</option>
                            </select>
                        </div>

                        <div>
                            <label>Date Format</label>
                            <select
                                name="date_format"
                                value={form.date_format}
                                onChange={handleChange}
                            >
                                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                            </select>
                        </div>

                        <div>
                            <label>Language</label>
                            <select
                                name="language"
                                value={form.language}
                                onChange={handleChange}
                            >
                                <option value="English">English</option>
                                <option value="Tamil">Tamil</option>
                                <option value="Hindi">Hindi</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="general-settings-card">
                    <div className="general-card-title">
                        <Bell size={21} />
                        <h2>Notification Preferences</h2>
                    </div>

                    <div>
                        <label>Notification Email</label>
                        <input
                            type="email"
                            name="notification_email"
                            value={form.notification_email}
                            onChange={handleChange}
                            placeholder="notifications@example.com"
                        />
                    </div>

                    <label className="general-checkbox">
                        <input
                            type="checkbox"
                            checked={form.enable_notifications === "1"}
                            onChange={e => setForm(prev => ({
                                ...prev,
                                enable_notifications: e.target.checked ? "1" : "0"
                            }))}
                        />
                        Enable workspace notifications
                    </label>
                </div>

                <div className="general-save-container">
                    <button type="submit" disabled={saving}>
                        <Save size={17} />
                        {saving ? "Saving..." : "Save General Settings"}
                    </button>
                </div>

            </form>
        </div>
    );
}