import { useEffect, useState } from "react";
import { Save, FileText } from "lucide-react";
import api from "../../services/api";
import "./InvoiceSettings.css";

export default function InvoiceSettings() {
    const workspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "{}"
    );

    const workspaceId = workspace.workspace_id;

    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        invoice_prefix: "INV",
        invoice_start_number: "1001",
        invoice_due_days: "15",
        invoice_terms: "",
        invoice_notes: "",
        invoice_show_logo: "1",
        invoice_show_tax: "1"
    });

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const response = await api.get(
                    `/workspace-invoice-settings/${workspaceId}`
                );

                setForm(prev => ({
                    ...prev,
                    ...response.data
                }));
            } catch (error) {
                alert(error.response?.data?.message || "Unable to load settings");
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
                `/workspace-invoice-settings/${workspaceId}`,
                form
            );

            alert("Invoice settings saved successfully!");
        } catch (error) {
            alert(error.response?.data?.message || "Failed to save settings");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="invoice-settings-page">

            <div className="invoice-settings-header">
                <div>
                    <h1>Invoice Settings</h1>
                    <p>Configure invoice numbering, payment terms and display options.</p>
                </div>

                <FileText size={35} color="#4f46e5" />
            </div>

            <form onSubmit={handleSave}>

                <div className="invoice-settings-card">
                    <h2>Invoice Numbering</h2>

                    <div className="invoice-settings-grid">
                        <div>
                            <label>Invoice Prefix</label>
                            <input
                                name="invoice_prefix"
                                value={form.invoice_prefix}
                                onChange={handleChange}
                                placeholder="INV"
                            />
                        </div>

                        <div>
                            <label>Starting Invoice Number</label>
                            <input
                                type="number"
                                min="1"
                                name="invoice_start_number"
                                value={form.invoice_start_number}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Payment Due Days</label>
                            <input
                                type="number"
                                min="0"
                                name="invoice_due_days"
                                value={form.invoice_due_days}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="invoice-preview">
                        <span>Invoice Number Preview</span>
                        <strong>
                            {form.invoice_prefix}-{form.invoice_start_number}
                        </strong>
                    </div>
                </div>

                <div className="invoice-settings-card">
                    <h2>Invoice Content</h2>

                    <label>Payment Terms</label>
                    <textarea
                        name="invoice_terms"
                        value={form.invoice_terms}
                        onChange={handleChange}
                        placeholder="Enter your payment terms..."
                    />

                    <label>Additional Notes</label>
                    <textarea
                        name="invoice_notes"
                        value={form.invoice_notes}
                        onChange={handleChange}
                        placeholder="Enter additional invoice notes..."
                    />
                </div>

                <div className="invoice-settings-card">
                    <h2>Display Preferences</h2>

                    <label className="invoice-checkbox">
                        <input
                            type="checkbox"
                            checked={form.invoice_show_logo === "1"}
                            onChange={e => setForm(prev => ({
                                ...prev,
                                invoice_show_logo: e.target.checked ? "1" : "0"
                            }))}
                        />
                        Display business logo on invoices
                    </label>

                    <label className="invoice-checkbox">
                        <input
                            type="checkbox"
                            checked={form.invoice_show_tax === "1"}
                            onChange={e => setForm(prev => ({
                                ...prev,
                                invoice_show_tax: e.target.checked ? "1" : "0"
                            }))}
                        />
                        Display tax details on invoices
                    </label>
                </div>

                <div className="invoice-save-container">
                    <button type="submit" disabled={saving}>
                        <Save size={17} />
                        {saving ? "Saving..." : "Save Invoice Settings"}
                    </button>
                </div>

            </form>
        </div>
    );
}