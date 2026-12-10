import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
    ArrowLeft, ArrowUpRight, Bell, Check, ChevronDown, Download,
    Eye, Plus, Search, Send, WalletCards, X
} from "lucide-react";
import api from "../../services/api";

const currency = (amount) => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2
}).format(Number(amount || 0));
const date = (value) => value ? new Date(value).toLocaleDateString("en-IN") : "—";
const todayISO = new Date().toISOString().slice(0, 10);

const config = {
    customers: {
        title: "Customers", singular: "Customer", icon: "CU", endpoint: "customers",
        fields: [
            ["name", "Customer name", "text", true], ["company_name", "Company", "text"],
            ["email", "Email address", "email"], ["phone", "Phone number", "tel"],
            ["tax_number", "Tax / GST number", "text"], ["billing_address", "Billing address", "textarea"]
        ],
        columns: [["name", "Customer"], ["company_name", "Company"], ["email", "Email"], ["phone", "Phone"], ["status", "Status"]]
    },
    products: {
        title: "Products & services", singular: "Product / service", icon: "PR", endpoint: "products",
        fields: [
            ["name", "Name", "text", true], ["sku", "SKU / code", "text"],
            ["unit", "Unit", "text"], ["price", "Unit price (INR)", "number", true],
            ["tax_rate", "Tax rate (%)", "number"], ["description", "Description", "textarea"]
        ],
        columns: [["name", "Name"], ["sku", "SKU"], ["unit", "Unit"], ["price", "Price"], ["status", "Status"]]
    },
    invoices: { title: "Invoices", singular: "Invoice", icon: "IN", endpoint: "invoices" },
    payments: { title: "Payments", singular: "Payment", icon: "PA", endpoint: "payments" }
};

function PageHeading({ eyebrow, title, description, children }) {
    return (
        <div className="business-heading">
            <div>
                {eyebrow && <span className="business-eyebrow">{eyebrow}</span>}
                <h1>{title}</h1>
                {description && <p>{description}</p>}
            </div>
            {children && <div className="business-heading-actions">{children}</div>}
        </div>
    );
}

function Status({ value }) {
    return <span className={`business-status status-${String(value || "draft").toLowerCase()}`}>{value || "draft"}</span>;
}

function CustomerProductForm({ kind, recordId }) {
    const navigate = useNavigate();
    const settings = config[kind];
    const editing = Boolean(recordId);
    const [form, setForm] = useState({});
    const [loading, setLoading] = useState(editing);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!editing) return;
        api.get(`/business/${workspaceId()}/${settings.endpoint}/${recordId}`)
            .then((response) => setForm(response.data[kind === "customers" ? "customer" : "product"]))
            .catch((requestError) => setError(requestError.response?.data?.message || `Unable to load ${settings.singular.toLowerCase()}.`))
            .finally(() => setLoading(false));
    }, [editing, kind, recordId, settings.endpoint, settings.singular]);

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const url = `/business/${workspaceId()}/${settings.endpoint}${editing ? `/${recordId}` : ""}`;
            if (editing) await api.put(url, form);
            else await api.post(url, form);
            navigate(`/workspace/${settings.endpoint}`);
        } catch (requestError) {
            setError(requestError.response?.data?.message || `Unable to save ${settings.singular.toLowerCase()}.`);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="business-loading">Loading details…</div>;
    return (
        <section>
            <PageHeading eyebrow={settings.title} title={`${editing ? "Edit" : "Add"} ${settings.singular}`} description="Keep your workspace records accurate and up to date." />
            <form className="business-form-card" onSubmit={save}>
                {error && <div className="business-alert error">{error}</div>}
                <div className="business-form-grid">
                    {settings.fields.map(([name, label, type, required]) => (
                        <label key={name} className={type === "textarea" ? "span-two" : ""}>
                            <span>{label}{required && " *"}</span>
                            {type === "textarea" ? (
                                <textarea rows="4" value={form[name] || ""} onChange={(event) => setForm({ ...form, [name]: event.target.value })} />
                            ) : (
                                <input type={type} min={type === "number" ? "0" : undefined} step={name === "price" ? "0.01" : "any"} required={required} value={form[name] ?? (name === "tax_rate" ? 0 : "")} onChange={(event) => setForm({ ...form, [name]: event.target.value })} />
                            )}
                        </label>
                    ))}
                    {editing && (
                        <label>
                            <span>Status</span>
                            <select value={form.status || "active"} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                                <option value="active">Active</option><option value="inactive">Inactive</option>
                            </select>
                        </label>
                    )}
                </div>
                <div className="business-form-actions">
                    <button className="business-button secondary" type="button" onClick={() => navigate(`/workspace/${settings.endpoint}`)}>Cancel</button>
                    <button className="business-button primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : `Create ${settings.singular.toLowerCase()}`}</button>
                </div>
            </form>
        </section>
    );
}

function workspaceId() {
    try {
        return JSON.parse(localStorage.getItem("selectedWorkspace") || "null")?.workspace_id;
    } catch {
        return null;
    }
}

function Listing({ kind }) {
    const settings = config[kind];
    const navigate = useNavigate();
    const [records, setRecords] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setError("");
        try {
            const params = { search, status };
            const response = await api.get(`/business/${workspaceId()}/${settings.endpoint}`, { params });
            setRecords(response.data[kind] || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || `Unable to load ${settings.title.toLowerCase()}.`);
        } finally {
            setLoading(false);
        }
    }, [kind, search, settings.endpoint, settings.title, status]);

    useEffect(() => { load(); }, [load]);

    const addPath = `/workspace/${settings.endpoint}/new`;
    const columns = settings.columns || (kind === "invoices"
        ? [["invoice_number", "Invoice"], ["customer_name", "Customer"], ["issue_date", "Issued"], ["due_date", "Due"], ["total", "Amount"], ["status", "Status"]]
        : [["reference_number", "Reference"], ["invoice_number", "Invoice"], ["customer_name", "Customer"], ["payment_date", "Date"], ["amount", "Amount"], ["payment_method", "Method"]]);

    const openRecord = (record) => {
        if (kind === "invoices" || kind === "payments") navigate(`/workspace/${settings.endpoint}/${record.id}`);
        else navigate(`/workspace/${settings.endpoint}/${record.id}/edit`);
    };

    return (
        <section>
            <PageHeading eyebrow="BUSINESS OPERATIONS" title={settings.title} description={kind === "customers" ? "Manage customer records, contact details and billing information." : kind === "products" ? "Maintain your products, services, prices and tax rates." : kind === "invoices" ? "Create, issue and track invoices across your workspace." : "Review payments received and open payment details."}>
                {kind === "invoices" || kind === "payments" ? (
                    <Link className="business-button primary" to={addPath}><Plus size={17} /> {kind === "invoices" ? "Create invoice" : "Record payment"}</Link>
                ) : (
                    <Link className="business-button primary" to={addPath}><Plus size={17} /> Add {settings.singular.toLowerCase()}</Link>
                )}
            </PageHeading>
            <div className="business-list-card">
                <div className="business-list-toolbar">
                    <div className="business-search"><Search size={17} /><input placeholder={`Search ${settings.title.toLowerCase()}`} value={search} onChange={(event) => { setLoading(true); setSearch(event.target.value); }} /></div>
                    {kind !== "payments" && <label className="business-filter">Status <select value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value); }}><option value="all">All statuses</option>{kind === "invoices" ? <><option value="draft">Draft</option><option value="issued">Issued</option><option value="partially_paid">Partially paid</option><option value="paid">Paid</option><option value="overdue">Overdue</option><option value="cancelled">Cancelled</option></> : <><option value="active">Active</option><option value="inactive">Inactive</option></>}</select><ChevronDown size={14} /></label>}
                </div>
                {error && <div className="business-alert error">{error}</div>}
                {loading ? <div className="business-loading">Loading {settings.title.toLowerCase()}…</div> : records.length === 0 ? (
                    <div className="business-empty"><div className="business-empty-icon">{settings.icon}</div><h3>No {settings.title.toLowerCase()} yet</h3><p>Create your first record to get started. It will be visible only in this workspace.</p><Link className="business-button primary" to={addPath}><Plus size={16} /> Create first {settings.singular.toLowerCase()}</Link></div>
                ) : (
                    <div className="business-table-scroll"><table className="business-table"><thead><tr>{columns.map(([key, label]) => <th key={key}>{label}</th>)}<th aria-label="Actions" /></tr></thead><tbody>
                        {records.map((record) => <tr key={record.id} onClick={() => openRecord(record)} tabIndex={0} onKeyDown={(event) => event.key === "Enter" && openRecord(record)}>
                            {columns.map(([key]) => <td key={key}>{key === "status" ? <Status value={record[key]} /> : key === "price" || ["amount", "total"].includes(key) ? currency(record[key]) : ["issue_date", "due_date", "payment_date"].includes(key) ? date(record[key]) : record[key] || "—"}</td>)}
                            <td><button className="business-icon-button" aria-label="Open details" onClick={(event) => { event.stopPropagation(); openRecord(record); }}><Eye size={17} /></button></td>
                        </tr>)}
                    </tbody></table></div>
                )}
            </div>
        </section>
    );
}

function InvoiceForm({ recordId }) {
    const navigate = useNavigate();
    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);
    const [customerId, setCustomerId] = useState("");
    const [issueDate, setIssueDate] = useState(todayISO);
    const [dueDate, setDueDate] = useState("");
    const [notes, setNotes] = useState("");
    const [items, setItems] = useState([{ description: "", quantity: 1, unit_price: 0, discount_amount: 0, tax_rate: 0 }]);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(Boolean(recordId));
    const [error, setError] = useState("");

    useEffect(() => {
        const requests = [
            api.get(`/business/${workspaceId()}/customers`, { params: { status: "active" } }),
            api.get(`/business/${workspaceId()}/products`, { params: { status: "active" } })
        ];
        if (recordId) requests.push(api.get(`/business/${workspaceId()}/invoices/${recordId}`));
        Promise.all(requests).then(([customerResponse, productResponse, invoiceResponse]) => {
            setCustomers(customerResponse.data.customers || []);
            setProducts(productResponse.data.products || []);
            if (invoiceResponse) {
                const invoice = invoiceResponse.data.invoice;
                if (invoice.status !== "draft") {
                    setError("Only draft invoices can be edited.");
                    return;
                }
                setCustomerId(String(invoice.customer_id));
                setIssueDate(String(invoice.issue_date || todayISO).slice(0, 10));
                setDueDate(invoice.due_date ? String(invoice.due_date).slice(0, 10) : "");
                setNotes(invoice.notes || "");
                setItems(invoice.items.map((item) => ({
                    product_id: item.product_id || "",
                    description: item.description,
                    quantity: Number(item.quantity),
                    unit_price: Number(item.unit_price),
                    discount_amount: Number(item.discount_amount || 0),
                    tax_rate: Number(item.tax_rate || 0)
                })));
            }
        }).catch((requestError) => setError(requestError.response?.data?.message || "Unable to load customers and products."))
            .finally(() => setLoading(false));
    }, [recordId]);

    const totals = useMemo(() => items.reduce((result, item) => {
        const subtotal = Number(item.quantity || 0) * Number(item.unit_price || 0);
        const discount = Math.min(Number(item.discount_amount || 0), subtotal);
        result.subtotal += subtotal;
        result.discount += discount;
        result.tax += (subtotal - discount) * Number(item.tax_rate || 0) / 100;
        return result;
    }, { subtotal: 0, discount: 0, tax: 0 }), [items]);

    const updateItem = (index, key, value) => setItems((current) => current.map((item, currentIndex) => currentIndex === index ? { ...item, [key]: value } : item));
    const selectProduct = (index, productId) => {
        const product = products.find((item) => String(item.id) === productId);
        if (product) setItems((current) => current.map((item, currentIndex) => currentIndex === index ? { ...item, product_id: product.id, description: product.name, unit_price: product.price, tax_rate: product.tax_rate } : item));
    };

    const save = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);
        try {
            const payload = { customer_id: customerId, issue_date: issueDate, due_date: dueDate || null, notes, items };
            const response = recordId
                ? await api.put(`/business/${workspaceId()}/invoices/${recordId}`, payload)
                : await api.post(`/business/${workspaceId()}/invoices`, payload);
            navigate(`/workspace/invoices/${response.data.invoice.id || recordId}`);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to create invoice.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="business-loading">Loading invoice…</div>;
    return (
        <section>
            <PageHeading eyebrow="INVOICES" title={recordId ? "Edit draft invoice" : "Create invoice"} description="Build a draft invoice from workspace customers and products." />
            <form onSubmit={save} className="business-form-card">
                {error && <div className="business-alert error">{error}</div>}
                <div className="business-form-grid">
                    <label><span>Customer *</span><select required value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">Choose customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.company_name ? ` · ${customer.company_name}` : ""}</option>)}</select></label>
                    <label><span>Issue date *</span><input type="date" required value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /></label>
                    <label><span>Due date</span><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
                </div>
                <div className="business-form-section-heading"><div><h2>Line items</h2><p>Select a saved product or enter a custom service.</p></div><button type="button" className="business-button secondary" onClick={() => setItems([...items, { description: "", quantity: 1, unit_price: 0, discount_amount: 0, tax_rate: 0 }])}><Plus size={16} /> Add item</button></div>
                <div className="business-invoice-items">
                    {items.map((item, index) => <div className="business-invoice-item" key={index}>
                        <label className="span-two"><span>Product / service</span><select value={item.product_id || ""} onChange={(event) => selectProduct(index, event.target.value)}><option value="">Custom item</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select><input required placeholder="Description" value={item.description} onChange={(event) => updateItem(index, "description", event.target.value)} /></label>
                        <label><span>Quantity</span><input type="number" min="0.001" step="0.001" required value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} /></label>
                        <label><span>Unit price</span><input type="number" min="0" step="0.01" required value={item.unit_price} onChange={(event) => updateItem(index, "unit_price", event.target.value)} /></label>
                        <label><span>Discount amount</span><input type="number" min="0" max={Number(item.quantity || 0) * Number(item.unit_price || 0)} step="0.01" value={item.discount_amount || 0} onChange={(event) => updateItem(index, "discount_amount", event.target.value)} /></label>
                        <label><span>Tax %</span><input type="number" min="0" max="100" step="0.01" value={item.tax_rate} onChange={(event) => updateItem(index, "tax_rate", event.target.value)} /></label>
                        <button type="button" className="business-icon-button remove-item" aria-label="Remove item" disabled={items.length === 1} onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))}><X size={17} /></button>
                    </div>)}
                </div>
                <label className="business-notes-field"><span>Notes</span><textarea rows="3" value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
                <div className="business-invoice-total"><span>Subtotal <strong>{currency(totals.subtotal)}</strong></span><span>Discount <strong>-{currency(totals.discount)}</strong></span><span>Tax <strong>{currency(totals.tax)}</strong></span><span>Total due <strong>{currency(totals.subtotal - totals.discount + totals.tax)}</strong></span></div>
                <div className="business-form-actions"><Link className="business-button secondary" to="/workspace/invoices">Cancel</Link><button className="business-button primary" disabled={saving}>{saving ? "Saving…" : recordId ? "Save draft changes" : "Create draft invoice"}</button></div>
            </form>
        </section>
    );
}

function InvoiceDetails({ id }) {
    const [invoice, setInvoice] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const navigate = useNavigate();
    const load = useCallback(async () => {
        try {
            const response = await api.get(`/business/${workspaceId()}/invoices/${id}`);
            setInvoice(response.data.invoice);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to load invoice.");
        }
    }, [id]);
    useEffect(() => { load(); }, [load]);

    const issue = async () => {
        setBusy(true);
        try {
            await api.patch(`/business/${workspaceId()}/invoices/${id}/issue`);
            await load();
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to issue invoice.");
        } finally { setBusy(false); }
    };
    const cancelInvoice = async () => {
        if (!window.confirm("Cancel this invoice? An unpaid cancelled invoice will remain in the audit history.")) return;
        setBusy(true);
        setError("");
        try {
            await api.patch(`/business/${workspaceId()}/invoices/${id}/cancel`);
            await load();
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to cancel invoice.");
        } finally { setBusy(false); }
    };
    if (!invoice && !error) return <div className="business-loading">Loading invoice…</div>;
    return (
        <section>
            <PageHeading eyebrow="INVOICE DETAILS" title={invoice?.invoice_number || "Invoice"} description={invoice?.customer_name}>
                <button className="business-button secondary" onClick={() => navigate("/workspace/invoices")}><ArrowLeft size={16} /> All invoices</button>
                {invoice?.status === "draft" && <Link className="business-button secondary" to={`/workspace/invoices/${id}/edit`}>Edit draft</Link>}
                {invoice?.status === "draft" && <button className="business-button primary" disabled={busy} onClick={issue}><Send size={16} /> {busy ? "Issuing…" : "Issue invoice"}</button>}
                {invoice && ["draft", "issued", "partially_paid", "overdue"].includes(invoice.status) && Number(invoice.paid_amount) === 0 && <button className="business-button secondary" disabled={busy} onClick={cancelInvoice}>Cancel invoice</button>}
                {invoice && !["draft", "paid", "cancelled", "void"].includes(invoice.status) && <Link className="business-button primary" to={`/workspace/payments/new?invoice=${invoice.id}`}><WalletCards size={16} /> Record payment</Link>}
                {invoice && <button className="business-button secondary" onClick={() => window.print()}><Download size={16} /> Print / save PDF</button>}
            </PageHeading>
            {error && <div className="business-alert error">{error}</div>}
            {invoice && <article className="business-detail-card">
                <div className="business-detail-header"><div><span className="business-eyebrow">{invoice.workspace_name || "INVOICE"}</span><h2>{invoice.invoice_number}</h2><p>{invoice.customer_name} · {invoice.customer_email || "No email"} · {invoice.customer_phone || "No phone"}</p></div><Status value={invoice.status} /></div>
                <div className="business-detail-meta"><div><span>Issue date</span><strong>{date(invoice.issue_date)}</strong></div><div><span>Due date</span><strong>{date(invoice.due_date)}</strong></div><div><span>Billing address</span><strong>{invoice.customer_address || "—"}</strong></div></div>
                <div className="business-table-scroll"><table className="business-table"><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Discount</th><th>Tax</th><th>Total</th></tr></thead><tbody>{invoice.items.map((item) => <tr key={item.id}><td>{item.description}</td><td>{item.quantity}</td><td>{currency(item.unit_price)}</td><td>{currency(item.discount_amount)}</td><td>{currency(item.line_tax)}</td><td>{currency(item.line_total)}</td></tr>)}</tbody></table></div>
                <div className="business-invoice-total"><span>Subtotal <strong>{currency(invoice.subtotal)}</strong></span><span>Discount <strong>-{currency(invoice.discount_amount)}</strong></span><span>Tax <strong>{currency(invoice.tax_amount)}</strong></span><span>Paid <strong>{currency(invoice.paid_amount)}</strong></span><span>Balance due <strong>{currency(Number(invoice.total) - Number(invoice.paid_amount))}</strong></span><span>Total <strong>{currency(invoice.total)}</strong></span></div>
                {invoice.notes && <p className="business-note">{invoice.notes}</p>}
                {invoice.payments?.length > 0 && <div className="business-payment-history"><h3>Payments received</h3>{invoice.payments.map((payment) => <div key={payment.id}><span>{payment.reference_number || "Payment"} · {date(payment.payment_date)}</span><strong>{currency(payment.amount)}</strong></div>)}</div>}
            </article>}
        </section>
    );
}

function PaymentForm() {
    const navigate = useNavigate();
    const [invoices, setInvoices] = useState([]);
    const [form, setForm] = useState({ invoice_id: new URLSearchParams(window.location.search).get("invoice") || "", amount: "", payment_method: "bank_transfer", payment_date: todayISO, reference_number: "", note: "" });
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get(`/business/${workspaceId()}/invoices`).then((response) => setInvoices((response.data.invoices || []).filter((invoice) => ["issued", "partially_paid", "overdue"].includes(invoice.status)))).catch((requestError) => setError(requestError.response?.data?.message || "Unable to load outstanding invoices."));
    }, []);
    const selected = invoices.find((invoice) => String(invoice.id) === String(form.invoice_id));
    const balance = selected ? Number(selected.total) - Number(selected.paid_amount) : 0;
    const save = async (event) => {
        event.preventDefault();
        setSaving(true); setError("");
        try {
            const response = await api.post(`/business/${workspaceId()}/payments`, form);
            navigate(`/workspace/payments/${response.data.payment.id}`);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to record payment.");
        } finally { setSaving(false); }
    };
    return (
        <section>
            <PageHeading eyebrow="PAYMENTS" title="Record a payment" description="Apply a received payment to an issued invoice." />
            <form onSubmit={save} className="business-form-card">
                {error && <div className="business-alert error">{error}</div>}
                <div className="business-form-grid">
                    <label className="span-two"><span>Invoice *</span><select required value={form.invoice_id} onChange={(event) => setForm({ ...form, invoice_id: event.target.value, amount: "" })}><option value="">Select an outstanding invoice</option>{invoices.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.invoice_number} · {invoice.customer_name} · balance {currency(Number(invoice.total) - Number(invoice.paid_amount))}</option>)}</select></label>
                    {selected && <div className="business-balance-callout"><span>Remaining balance</span><strong>{currency(balance)}</strong></div>}
                    <label><span>Amount received *</span><input type="number" min="0.01" max={balance || undefined} step="0.01" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
                    <label><span>Payment method *</span><select value={form.payment_method} onChange={(event) => setForm({ ...form, payment_method: event.target.value })}><option value="bank_transfer">Bank transfer</option><option value="upi">UPI</option><option value="card">Card</option><option value="cash">Cash</option><option value="other">Other</option></select></label>
                    <label><span>Payment date *</span><input type="date" required value={form.payment_date} onChange={(event) => setForm({ ...form, payment_date: event.target.value })} /></label>
                    <label><span>Reference number</span><input value={form.reference_number} onChange={(event) => setForm({ ...form, reference_number: event.target.value })} /></label>
                    <label className="span-two"><span>Note</span><textarea rows="3" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></label>
                </div>
                <div className="business-form-actions"><Link className="business-button secondary" to="/workspace/payments">Cancel</Link><button className="business-button primary" disabled={saving}>{saving ? "Recording…" : "Record payment"}</button></div>
            </form>
        </section>
    );
}

function PaymentDetails({ id }) {
    const [payment, setPayment] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        api.get(`/business/${workspaceId()}/payments/${id}`)
            .then((response) => setPayment(response.data.payment))
            .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load payment."));
    }, [id]);
    if (!payment && !error) return <div className="business-loading">Loading payment…</div>;
    return (
        <section>
            <PageHeading eyebrow="PAYMENT DETAILS" title={payment?.reference_number || `Payment #${id}`} description="Receipt and payment allocation." />
            {error ? <div className="business-alert error">{error}</div> : <article className="business-detail-card receipt-card">
                <div className="receipt-icon"><Check size={23} /></div><h2>Payment recorded</h2><p>{payment.customer_name}</p>
                <div className="receipt-amount">{currency(payment.amount)}</div>
                <div className="business-detail-meta"><div><span>Invoice</span><strong>{payment.invoice_number}</strong></div><div><span>Date</span><strong>{date(payment.payment_date)}</strong></div><div><span>Method</span><strong>{payment.payment_method?.replace("_", " ")}</strong></div><div><span>Reference</span><strong>{payment.reference_number || "—"}</strong></div></div>
                <Link className="business-button secondary" to={`/workspace/invoices/${payment.invoice_id || ""}`}>View invoice <ArrowUpRight size={16} /></Link>
                <button className="business-button secondary" onClick={() => window.print()}><Download size={16} /> Print receipt</button>
            </article>}
        </section>
    );
}

function ReportsPage({ report = "overview" }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    useEffect(() => {
        const endpoint = report === "sales" ? "reports/sales" : report === "payments" ? "reports/payments" : "reports";
        api.get(`/business/${workspaceId()}/${endpoint}`, { params: { from: from || undefined, to: to || undefined } })
            .then((response) => setData(response.data))
            .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load report."));
    }, [from, report, to]);

    if (error) return <section><PageHeading title="Reports" /><div className="business-alert error">{error}</div></section>;
    if (!data) return <div className="business-loading">Loading reports…</div>;

    if (report === "overview") {
        const stats = [
            ["Customers", data.summary.customers, "Active customer accounts"],
            ["Invoices", data.summary.invoices, "All invoice records"],
            ["Billed", currency(data.summary.billed), "Invoices excluding cancelled"],
            ["Outstanding", currency(data.summary.outstanding), "Amount yet to be collected"]
        ];
        return <section>
            <PageHeading eyebrow="ANALYTICS" title="Reports dashboard" description="A clear view of business billing activity across this workspace." />
            <div className="business-stats-grid">{stats.map(([label, value, detail]) => <article className="business-stat-card" key={label}><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>)}</div>
            <article className="business-list-card"><div className="business-card-heading"><div><h2>Monthly sales</h2><p>Issued invoice value and collected amount for the last 12 months.</p></div><Link to="/workspace/reports/sales">View sales report <ArrowUpRight size={15} /></Link></div>
                {data.monthly.length ? <div className="business-chart">{data.monthly.map((month) => {
                    const max = Math.max(...data.monthly.map((value) => Number(value.sales)), 1);
                    return <div className="business-chart-column" key={month.month}><div className="business-chart-bars"><span style={{ height: `${Math.max(3, Number(month.sales) / max * 100)}%` }} title={`Sales ${currency(month.sales)}`} /><span className="collected" style={{ height: `${Math.max(3, Number(month.collected) / max * 100)}%` }} title={`Collected ${currency(month.collected)}`} /></div><small>{month.month}</small></div>;
                })}</div> : <div className="business-empty compact">No invoice activity yet.</div>}
                <div className="business-chart-legend"><span>Sales</span><span>Collected</span></div>
            </article>
        </section>;
    }

    const rows = report === "sales" ? data.sales : data.payments;
    const columns = report === "sales" ? [["invoice_number", "Invoice"], ["customer_name", "Customer"], ["issue_date", "Date"], ["total", "Billed"], ["paid_amount", "Collected"], ["status", "Status"]] : [["reference_number", "Reference"], ["invoice_number", "Invoice"], ["customer_name", "Customer"], ["payment_date", "Date"], ["payment_method", "Method"], ["amount", "Amount"]];
    return <section>
        <PageHeading eyebrow="ANALYTICS" title={report === "sales" ? "Sales report" : "Payment report"} description={report === "sales" ? "Daily and monthly invoice sales with collected and outstanding balances." : "Payment receipts by date, method and customer."}>
            <button className="business-button secondary" onClick={() => window.print()}><Download size={16} /> Export / print</button>
        </PageHeading>
        <div className="business-report-filters"><label>From <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>To <input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label></div>
        <div className="business-report-total">{report === "sales" ? <><span>Billed <strong>{currency(data.totals.billed)}</strong></span><span>Collected <strong>{currency(data.totals.collected)}</strong></span><span>Outstanding <strong>{currency(data.totals.outstanding)}</strong></span></> : <span>Total collected <strong>{currency(data.total_collected)}</strong></span>}</div>
        <div className="business-list-card"><div className="business-table-scroll"><table className="business-table"><thead><tr>{columns.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}>{columns.map(([key]) => <td key={key}>{key === "status" ? <Status value={row[key]} /> : ["amount", "total", "paid_amount"].includes(key) ? currency(row[key]) : ["issue_date", "payment_date"].includes(key) ? date(row[key]) : row[key] || "—"}</td>)}</tr>)}</tbody></table>{rows.length === 0 && <div className="business-empty compact">No records match this period.</div>}</div></div>
    </section>;
}

function NotificationsPage() {
    const [records, setRecords] = useState([]);
    const [error, setError] = useState("");
    const load = useCallback(() => api.get(`/business/${workspaceId()}/notifications`)
        .then((response) => setRecords(response.data.notifications || []))
        .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load notifications.")), []);
    useEffect(() => { load(); }, [load]);
    const markRead = async (id) => {
        try {
            await api.patch(`/business/${workspaceId()}/notifications/${id}/read`);
            await load();
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to mark notification as read.");
        }
    };
    return <section><PageHeading eyebrow="WORKSPACE UPDATES" title="Notifications" description="Invoice, payment and system activity for your workspace." />{error && <div className="business-alert error">{error}</div>}<div className="business-notifications">{records.length === 0 ? <div className="business-empty"><div className="business-empty-icon"><Bell /></div><h3>You're all caught up</h3><p>New invoice and payment updates will appear here.</p></div> : records.map((item) => <article className={`business-notification${item.read_at ? " read" : ""}`} key={item.id}><span className="business-notification-icon"><Bell size={18} /></span><div><h3>{item.title}</h3><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString("en-IN")}</small></div>{!item.read_at && <button className="business-button secondary" onClick={() => markRead(item.id)}><Check size={15} /> Mark read</button>}</article>)}</div></section>;
}

function ProfilePage() {
    const [profile, setProfile] = useState(null);
    const [name, setName] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        api.get(`/business/${workspaceId()}/profile`)
            .then((response) => { setProfile(response.data.profile); setName(response.data.profile.full_name); })
            .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load profile."));
    }, []);
    const save = async (event) => {
        event.preventDefault(); setSaving(true); setError(""); setMessage("");
        try {
            const response = await api.put(`/business/${workspaceId()}/profile`, { full_name: name });
            setProfile({ ...profile, ...response.data.profile });
            const user = JSON.parse(localStorage.getItem("user") || "{}");
            localStorage.setItem("user", JSON.stringify({ ...user, name }));
            setMessage(response.data.message);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to update profile.");
        } finally { setSaving(false); }
    };
    return <section><PageHeading eyebrow="ACCOUNT" title="My profile" description="Update your account name and review your sign-in details." />{error && <div className="business-alert error">{error}</div>}{message && <div className="business-alert success">{message}</div>}{!profile ? <div className="business-loading">Loading profile…</div> : <form onSubmit={save} className="business-form-card profile-card"><div className="profile-large-avatar">{profile.full_name.slice(0, 1).toUpperCase()}</div><div className="business-form-grid"><label><span>Full name *</span><input required value={name} onChange={(event) => setName(event.target.value)} /></label><label><span>Email address</span><input value={profile.email} disabled /><small>Email updates require account verification.</small></label></div><div className="business-form-actions"><button className="business-button primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button></div></form>}</section>;
}

export default function BusinessPage({ section, view = "list", report }) {
    const { id } = useParams();
    const { branding } = useOutletContext();
    if (section === "reports") return <ReportsPage report={report} />;
    if (section === "notifications") return <NotificationsPage />;
    if (section === "profile") return <ProfilePage />;
    if (view === "form" && (section === "customers" || section === "products")) return <CustomerProductForm key={`${section}-${id || "new"}`} kind={section} recordId={id} />;
    if (view === "form" && section === "invoices") return <InvoiceForm recordId={id} />;
    if (view === "form" && section === "payments") return <PaymentForm />;
    if (view === "details" && section === "invoices") return <InvoiceDetails id={id} />;
    if (view === "details" && section === "payments") return <PaymentDetails id={id} />;
    return <Listing key={section} kind={section} branding={branding} />;
}
