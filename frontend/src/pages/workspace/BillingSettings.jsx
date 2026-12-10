import { useEffect, useState } from "react";
import { Save, CreditCard } from "lucide-react";
import api from "../../services/api";
import "./BillingSettings.css";

export default function BillingSettings() {
    const workspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "{}"
    );

    const workspaceId = workspace.workspace_id;

    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        billing_currency: "INR",
        billing_tax_rate: "18",
        billing_tax_type: "GST",
        billing_payment_method: "Bank Transfer",
        billing_payment_status: "enabled",
        billing_reminder_days: "7",
        billing_late_fee: "0",
        billing_enable_tax: "1",
        billing_enable_reminders: "1"
    });

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const response = await api.get(
                    `/workspace-billing-settings/${workspaceId}`
                );

                setForm(prev => ({
                    ...prev,
                    ...response.data
                }));
            } catch (error) {
                alert(error.response?.data?.message || "Unable to load billing settings");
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

        if (Number(form.billing_tax_rate) < 0 ||
            Number(form.billing_tax_rate) > 100) {
            alert("Tax rate must be between 0 and 100");
            return;
        }

        if (Number(form.billing_reminder_days) < 0 ||
            Number(form.billing_late_fee) < 0) {
            alert("Reminder days and late fee cannot be negative");
            return;
        }

        try {
            setSaving(true);

            await api.put(
                `/workspace-billing-settings/${workspaceId}`,
                form
            );

            alert("Billing settings saved successfully!");
        } catch (error) {
            alert(error.response?.data?.message || "Failed to save billing settings");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="billing-settings-page">

            <div className="billing-settings-header">
                <div>
                    <h1>Billing Settings</h1>
                    <p>Configure currency, tax, payment and billing reminders.</p>
                </div>
                <CreditCard size={36} color="#4f46e5" />
            </div>

            <form onSubmit={handleSave}>

                <div className="billing-settings-card">
                    <h2>Currency & Tax</h2>

                    <div className="billing-settings-grid">
                        <div>
                            <label>Currency</label>
                            <select
                                name="billing_currency"
                                value={form.billing_currency}
                                onChange={handleChange}
                            >
                                <option value="INR">INR - Indian Rupee</option>
                                <option value="USD">USD - US Dollar</option>
                                <option value="EUR">EUR - Euro</option>
                                <option value="GBP">GBP - British Pound</option>
                            </select>
                        </div>

                        <div>
                            <label>Tax Type</label>
                            <select
                                name="billing_tax_type"
                                value={form.billing_tax_type}
                                onChange={handleChange}
                            >
                                <option value="GST">GST</option>
                                <option value="VAT">VAT</option>
                                <option value="Sales Tax">Sales Tax</option>
                                <option value="None">None</option>
                            </select>
                        </div>

                        <div>
                            <label>Tax Rate (%)</label>
                            <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                name="billing_tax_rate"
                                value={form.billing_tax_rate}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <label className="billing-checkbox">
                        <input
                            type="checkbox"
                            checked={form.billing_enable_tax === "1"}
                            onChange={e => setForm(prev => ({
                                ...prev,
                                billing_enable_tax: e.target.checked ? "1" : "0"
                            }))}
                        />
                        Enable tax calculation
                    </label>
                </div>

                <div className="billing-settings-card">
                    <h2>Payment Configuration</h2>

                    <div className="billing-settings-grid">
                        <div>
                            <label>Default Payment Method</label>
                            <select
                                name="billing_payment_method"
                                value={form.billing_payment_method}
                                onChange={handleChange}
                            >
                                <option>Bank Transfer</option>
                                <option>Cash</option>
                                <option>UPI</option>
                                <option>Card</option>
                                <option>Cheque</option>
                            </select>
                        </div>

                        <div>
                            <label>Payment Status</label>
                            <select
                                name="billing_payment_status"
                                value={form.billing_payment_status}
                                onChange={handleChange}
                            >
                                <option value="enabled">Enabled</option>
                                <option value="disabled">Disabled</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="billing-settings-card">
                    <h2>Payment Reminders & Late Fees</h2>

                    <div className="billing-settings-grid">
                        <div>
                            <label>Reminder Before Due Date (Days)</label>
                            <input
                                type="number"
                                min="0"
                                name="billing_reminder_days"
                                value={form.billing_reminder_days}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Late Fee Amount</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                name="billing_late_fee"
                                value={form.billing_late_fee}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <label className="billing-checkbox">
                        <input
                            type="checkbox"
                            checked={form.billing_enable_reminders === "1"}
                            onChange={e => setForm(prev => ({
                                ...prev,
                                billing_enable_reminders: e.target.checked ? "1" : "0"
                            }))}
                        />
                        Enable payment reminders
                    </label>
                </div>

                <div className="billing-save-container">
                    <button type="submit" disabled={saving}>
                        <Save size={17} />
                        {saving ? "Saving..." : "Save Billing Settings"}
                    </button>
                </div>

            </form>
        </div>
    );
}