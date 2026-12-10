const db = require("../config/db");
const writeAuditLog = require("../services/auditLogService");

const isEmail = (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const positiveNumber = (value) => Number.isFinite(Number(value)) && Number(value) > 0;
const nonNegativeNumber = (value) => Number.isFinite(Number(value)) && Number(value) >= 0;

const sendError = (res, error, message) => {
    console.error(`${message}:`, error);
    res.status(500).json({ success: false, message });
};

const scopedRows = async (res, query, values, message) => {
    try {
        const [rows] = await db.query(query, values);
        return rows;
    } catch (error) {
        sendError(res, error, message);
        return null;
    }
};

const calculateInvoiceItems = (items) => {
    if (!Array.isArray(items) || items.length === 0) return { error: "At least one invoice item is required" };
    if (items.some((item) =>
        !item.description?.trim() ||
        !positiveNumber(item.quantity) ||
        !nonNegativeNumber(item.unit_price) ||
        !nonNegativeNumber(item.tax_rate || 0) ||
        Number(item.tax_rate || 0) > 100 ||
        !nonNegativeNumber(item.discount_amount || 0) ||
        Number(item.discount_amount || 0) > Number(item.quantity) * Number(item.unit_price)
    )) {
        return { error: "Each item needs a description, positive quantity, valid price, valid discount and tax rate from 0 to 100" };
    }
    if (items.some((item) => item.product_id && (!Number.isInteger(Number(item.product_id)) || Number(item.product_id) < 1))) {
        return { error: "Invoice product IDs must be valid positive integers" };
    }
    const calculated = items.map((item) => {
        const quantity = Number(item.quantity);
        const unitPrice = Number(item.unit_price);
        const taxRate = Number(item.tax_rate || 0);
        const lineSubtotal = Number((quantity * unitPrice).toFixed(2));
        const discountAmount = Number(Number(item.discount_amount || 0).toFixed(2));
        const taxable = Number((lineSubtotal - discountAmount).toFixed(2));
        const tax = Number((taxable * taxRate / 100).toFixed(2));
        return {
            ...item, quantity, unitPrice, taxRate, lineSubtotal, discountAmount, tax,
            total: Number((taxable + tax).toFixed(2))
        };
    });
    return {
        calculated,
        subtotal: Number(calculated.reduce((sum, item) => sum + item.lineSubtotal, 0).toFixed(2)),
        discountAmount: Number(calculated.reduce((sum, item) => sum + item.discountAmount, 0).toFixed(2)),
        taxAmount: Number(calculated.reduce((sum, item) => sum + item.tax, 0).toFixed(2)),
        total: Number(calculated.reduce((sum, item) => sum + item.total, 0).toFixed(2))
    };
};

const insertInvoiceItems = async (connection, workspaceId, invoiceId, items) => {
    for (const item of items) {
        await connection.query(
            `INSERT INTO business_invoice_items
                (workspace_id, invoice_id, product_id, description, quantity, unit_price,
                 discount_amount, tax_rate, line_subtotal, line_tax, line_total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                workspaceId, invoiceId, item.product_id || null, item.description.trim(),
                item.quantity, item.unitPrice, item.discountAmount, item.taxRate,
                item.lineSubtotal, item.tax, item.total
            ]
        );
    }
};

exports.listCustomers = async (req, res) => {
    const search = `%${String(req.query.search || "").trim()}%`;
    const status = req.query.status;
    const rows = await scopedRows(
        res,
        `SELECT id, customer_code, name, company_name, email, phone, billing_address, tax_number, status, created_at
         FROM business_customers
         WHERE workspace_id = ?
           AND (? = 'all' OR status = ?)
           AND (? = '%%' OR name LIKE ? OR company_name LIKE ? OR email LIKE ? OR phone LIKE ?)
         ORDER BY created_at DESC`,
        [req.workspaceId, status || "all", status || "all", search, search, search, search, search],
        "Unable to load customers"
    );
    if (rows) res.json({ success: true, count: rows.length, customers: rows });
};

exports.createCustomer = async (req, res) => {
    const { name, company_name, email, phone, billing_address, tax_number } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: "Customer name is required" });
    if (!isEmail(email)) return res.status(400).json({ success: false, message: "Enter a valid email address" });
    try {
        const [result] = await db.query(
            `INSERT INTO business_customers (workspace_id, name, company_name, email, phone, billing_address, tax_number)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [req.workspaceId, name.trim(), company_name || null, email || null, phone || null, billing_address || null, tax_number || null]
        );
        const [rows] = await db.query(
            "SELECT * FROM business_customers WHERE id = ? AND workspace_id = ?",
            [result.insertId, req.workspaceId]
        );
        res.status(201).json({ success: true, customer: rows[0] });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "Customer email already exists in this workspace" });
        sendError(res, error, "Unable to create customer");
    }
};

exports.getCustomer = async (req, res) => {
    const rows = await scopedRows(
        res,
        "SELECT * FROM business_customers WHERE id = ? AND workspace_id = ?",
        [req.params.id, req.workspaceId],
        "Unable to load customer"
    );
    if (!rows) return;
    if (!rows.length) return res.status(404).json({ success: false, message: "Customer not found" });
    res.json({ success: true, customer: rows[0] });
};

exports.updateCustomer = async (req, res) => {
    const { name, company_name, email, phone, billing_address, tax_number, status } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: "Customer name is required" });
    if (!isEmail(email)) return res.status(400).json({ success: false, message: "Enter a valid email address" });
    if (status && !["active", "inactive"].includes(status)) return res.status(400).json({ success: false, message: "Status must be active or inactive" });
    try {
        const [existing] = await db.query(
            "SELECT id FROM business_customers WHERE id = ? AND workspace_id = ?",
            [req.params.id, req.workspaceId]
        );
        if (!existing.length) return res.status(404).json({ success: false, message: "Customer not found" });
        await db.query(
            `UPDATE business_customers
             SET name = ?, company_name = ?, email = ?, phone = ?, billing_address = ?, tax_number = ?, status = COALESCE(?, status)
             WHERE id = ? AND workspace_id = ?`,
            [name.trim(), company_name || null, email || null, phone || null, billing_address || null, tax_number || null, status || null, req.params.id, req.workspaceId]
        );
        const [rows] = await db.query("SELECT * FROM business_customers WHERE id = ? AND workspace_id = ?", [req.params.id, req.workspaceId]);
        res.json({ success: true, customer: rows[0] });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "Customer email already exists in this workspace" });
        sendError(res, error, "Unable to update customer");
    }
};

exports.listProducts = async (req, res) => {
    const search = `%${String(req.query.search || "").trim()}%`;
    const rows = await scopedRows(
        res,
        `SELECT id, name, sku, description, unit, price, tax_rate, status, created_at
         FROM business_products
         WHERE workspace_id = ?
           AND (? = 'all' OR status = ?)
           AND (? = '%%' OR name LIKE ? OR sku LIKE ? OR description LIKE ?)
         ORDER BY created_at DESC`,
        [req.workspaceId, req.query.status || "all", req.query.status || "all", search, search, search, search],
        "Unable to load products"
    );
    if (rows) res.json({ success: true, count: rows.length, products: rows });
};

exports.createProduct = async (req, res) => {
    const { name, sku, description, unit, price, tax_rate = 0 } = req.body;
    if (!name?.trim() || !nonNegativeNumber(price) || !nonNegativeNumber(tax_rate) || Number(tax_rate) > 100) {
        return res.status(400).json({ success: false, message: "Name, a valid non-negative price, and tax rate from 0 to 100 are required" });
    }
    try {
        const [result] = await db.query(
            `INSERT INTO business_products (workspace_id, name, sku, description, unit, price, tax_rate)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [req.workspaceId, name.trim(), sku || null, description || null, unit || "unit", Number(price), Number(tax_rate)]
        );
        const [rows] = await db.query("SELECT * FROM business_products WHERE id = ? AND workspace_id = ?", [result.insertId, req.workspaceId]);
        res.status(201).json({ success: true, product: rows[0] });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "SKU already exists in this workspace" });
        sendError(res, error, "Unable to create product");
    }
};

exports.getProduct = async (req, res) => {
    const rows = await scopedRows(res, "SELECT * FROM business_products WHERE id = ? AND workspace_id = ?", [req.params.id, req.workspaceId], "Unable to load product");
    if (!rows) return;
    if (!rows.length) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, product: rows[0] });
};

exports.updateProduct = async (req, res) => {
    const { name, sku, description, unit, price, tax_rate, status } = req.body;
    if (!name?.trim() || !nonNegativeNumber(price) || !nonNegativeNumber(tax_rate) || Number(tax_rate) > 100) {
        return res.status(400).json({ success: false, message: "Name, a valid non-negative price, and tax rate from 0 to 100 are required" });
    }
    if (status && !["active", "inactive"].includes(status)) return res.status(400).json({ success: false, message: "Status must be active or inactive" });
    try {
        const [existing] = await db.query(
            "SELECT id FROM business_products WHERE id = ? AND workspace_id = ?",
            [req.params.id, req.workspaceId]
        );
        if (!existing.length) return res.status(404).json({ success: false, message: "Product not found" });
        await db.query(
            `UPDATE business_products SET name = ?, sku = ?, description = ?, unit = ?, price = ?, tax_rate = ?, status = COALESCE(?, status)
             WHERE id = ? AND workspace_id = ?`,
            [name.trim(), sku || null, description || null, unit || "unit", Number(price), Number(tax_rate), status || null, req.params.id, req.workspaceId]
        );
        const [rows] = await db.query("SELECT * FROM business_products WHERE id = ? AND workspace_id = ?", [req.params.id, req.workspaceId]);
        res.json({ success: true, product: rows[0] });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "SKU already exists in this workspace" });
        sendError(res, error, "Unable to update product");
    }
};

exports.listInvoices = async (req, res) => {
    const search = `%${String(req.query.search || "").trim()}%`;
    const rows = await scopedRows(
        res,
        `SELECT i.id, i.invoice_number, i.customer_id, c.name AS customer_name, i.issue_date, i.due_date,
                i.status, i.subtotal, i.tax_amount, i.total, i.paid_amount, i.created_at
         FROM business_invoices i
         INNER JOIN business_customers c ON c.id = i.customer_id AND c.workspace_id = i.workspace_id
         WHERE i.workspace_id = ? AND (? = 'all' OR i.status = ?)
           AND (? = '%%' OR i.invoice_number LIKE ? OR c.name LIKE ?)
         ORDER BY i.created_at DESC`,
        [req.workspaceId, req.query.status || "all", req.query.status || "all", search, search, search],
        "Unable to load invoices"
    );
    if (rows) res.json({ success: true, count: rows.length, invoices: rows });
};

exports.createInvoice = async (req, res) => {
    const { customer_id, issue_date, due_date, notes, items } = req.body;
    if (!customer_id || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: "Customer and at least one invoice item are required" });
    }
    const totals = calculateInvoiceItems(items);
    if (totals.error) return res.status(400).json({ success: false, message: totals.error });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        await connection.query("SELECT id FROM workspaces WHERE id = ? FOR UPDATE", [req.workspaceId]);
        const [customers] = await connection.query(
            "SELECT id FROM business_customers WHERE id = ? AND workspace_id = ? AND status = 'active'",
            [customer_id, req.workspaceId]
        );
        if (!customers.length) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: "Select an active customer from this workspace" });
        }
        const productIds = [...new Set(items.map((item) => Number(item.product_id)).filter((id) => Number.isInteger(id) && id > 0))];
        if (productIds.length) {
            const [products] = await connection.query(
                `SELECT id FROM business_products WHERE workspace_id = ? AND status = 'active' AND id IN (${productIds.map(() => "?").join(",")})`,
                [req.workspaceId, ...productIds]
            );
            if (products.length !== productIds.length) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: "Invoice items may only reference active products from this workspace" });
            }
        }
        const [invoiceSettings] = await connection.query(
            `SELECT setting_key, setting_value FROM workspace_settings
             WHERE workspace_id = ? AND setting_key IN ('invoice_prefix', 'invoice_start_number')`,
            [req.workspaceId]
        );
        const settings = Object.fromEntries(invoiceSettings.map((setting) => [setting.setting_key, setting.setting_value]));
        const [invoiceCount] = await connection.query(
            "SELECT COUNT(*) AS count FROM business_invoices WHERE workspace_id = ?",
            [req.workspaceId]
        );
        const invoicePrefix = String(settings.invoice_prefix || "INV").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12) || "INV";
        const startNumber = Number.parseInt(settings.invoice_start_number, 10);
        const sequence = Math.max(1, Number.isNaN(startNumber) ? 1 : startNumber) + Number(invoiceCount[0].count);
        const [created] = await connection.query(
            `INSERT INTO business_invoices
                (workspace_id, customer_id, issue_date, due_date, notes, subtotal, discount_amount, tax_amount, total, created_by)
             VALUES (?, ?, COALESCE(?, CURDATE()), ?, ?, ?, ?, ?, ?, ?)`,
            [req.workspaceId, customer_id, issue_date || null, due_date || null, notes || null, totals.subtotal, totals.discountAmount, totals.taxAmount, totals.total, req.user.id]
        );
        const invoiceNumber = `${invoicePrefix}-${new Date().toISOString().slice(0, 7).replace("-", "")}-${String(sequence).padStart(6, "0")}`;
        await connection.query(
            "UPDATE business_invoices SET invoice_number = ? WHERE id = ? AND workspace_id = ?",
            [invoiceNumber, created.insertId, req.workspaceId]
        );
        await insertInvoiceItems(connection, req.workspaceId, created.insertId, totals.calculated);
        await connection.query(
            `INSERT INTO business_notifications (workspace_id, user_id, title, message, type)
             VALUES (?, ?, ?, ?, 'invoice')`,
            [req.workspaceId, req.user.id, "Invoice created", `Invoice ${invoiceNumber} was created for ${totals.total.toFixed(2)}.`]
        );
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "invoice.created",
            entityType: "invoice",
            entityId: created.insertId,
            summary: { invoice_number: invoiceNumber, total: totals.total },
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        const [rows] = await db.query("SELECT * FROM business_invoices WHERE id = ? AND workspace_id = ?", [created.insertId, req.workspaceId]);
        res.status(201).json({ success: true, invoice: rows[0] });
    } catch (error) {
        if (connection) await connection.rollback();
        sendError(res, error, "Unable to create invoice");
    } finally {
        if (connection) connection.release();
    }
};

exports.updateDraftInvoice = async (req, res) => {
    const { customer_id, issue_date, due_date, notes, items } = req.body;
    if (!customer_id) return res.status(400).json({ success: false, message: "Customer is required" });
    const totals = calculateInvoiceItems(items);
    if (totals.error) return res.status(400).json({ success: false, message: totals.error });
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [invoices] = await connection.query(
            "SELECT id, status, issue_date, invoice_number, paid_amount FROM business_invoices WHERE id = ? AND workspace_id = ? FOR UPDATE",
            [req.params.id, req.workspaceId]
        );
        if (!invoices.length) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Invoice not found" });
        }
        if (invoices[0].status !== "draft") {
            await connection.rollback();
            return res.status(409).json({ success: false, message: "Only draft invoices can be edited" });
        }
        if (Number(invoices[0].paid_amount) > 0) {
            await connection.rollback();
            return res.status(409).json({ success: false, message: "Invoices with payment history cannot be edited" });
        }
        const [payments] = await connection.query(
            "SELECT id FROM business_payments WHERE invoice_id = ? AND workspace_id = ? LIMIT 1",
            [req.params.id, req.workspaceId]
        );
        if (payments.length) {
            await connection.rollback();
            return res.status(409).json({ success: false, message: "Invoices with payment history cannot be edited" });
        }
        const [customers] = await connection.query(
            "SELECT id FROM business_customers WHERE id = ? AND workspace_id = ? AND status = 'active'",
            [customer_id, req.workspaceId]
        );
        if (!customers.length) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: "Select an active customer from this workspace" });
        }
        const productIds = [...new Set(items.map((item) => Number(item.product_id)).filter((id) => Number.isInteger(id) && id > 0))];
        if (productIds.length) {
            const [products] = await connection.query(
                `SELECT id FROM business_products
                 WHERE workspace_id = ? AND status = 'active' AND id IN (${productIds.map(() => "?").join(",")})`,
                [req.workspaceId, ...productIds]
            );
            if (products.length !== productIds.length) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: "Invoice items may only reference active products from this workspace" });
            }
        }
        await connection.query(
            `UPDATE business_invoices
             SET customer_id = ?, issue_date = COALESCE(?, issue_date), due_date = ?,
                 notes = ?, subtotal = ?, discount_amount = ?, tax_amount = ?, total = ?
             WHERE id = ? AND workspace_id = ? AND status = 'draft'`,
            [
                customer_id, issue_date || null, due_date || null, notes || null,
                totals.subtotal, totals.discountAmount, totals.taxAmount, totals.total,
                req.params.id, req.workspaceId
            ]
        );
        await connection.query(
            "DELETE FROM business_invoice_items WHERE invoice_id = ? AND workspace_id = ?",
            [req.params.id, req.workspaceId]
        );
        await insertInvoiceItems(connection, req.workspaceId, req.params.id, totals.calculated);
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "invoice.updated",
            entityType: "invoice",
            entityId: req.params.id,
            summary: { invoice_number: invoices[0].invoice_number, total: totals.total },
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        const [rows] = await db.query(
            "SELECT * FROM business_invoices WHERE id = ? AND workspace_id = ?",
            [req.params.id, req.workspaceId]
        );
        res.json({ success: true, invoice: rows[0] });
    } catch (error) {
        if (connection) await connection.rollback();
        sendError(res, error, "Unable to update draft invoice");
    } finally {
        if (connection) connection.release();
    }
};

exports.getInvoice = async (req, res) => {
    try {
        const [invoices] = await db.query(
            `SELECT i.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
                    c.billing_address AS customer_address
             FROM business_invoices i
             INNER JOIN business_customers c ON c.id = i.customer_id AND c.workspace_id = i.workspace_id
             WHERE i.id = ? AND i.workspace_id = ?`,
            [req.params.id, req.workspaceId]
        );
        if (!invoices.length) return res.status(404).json({ success: false, message: "Invoice not found" });
        const [items] = await db.query("SELECT * FROM business_invoice_items WHERE invoice_id = ? AND workspace_id = ? ORDER BY id", [req.params.id, req.workspaceId]);
        const [payments] = await db.query("SELECT id, reference_number, amount, payment_method, payment_date FROM business_payments WHERE invoice_id = ? AND workspace_id = ? ORDER BY payment_date DESC", [req.params.id, req.workspaceId]);
        res.json({ success: true, invoice: { ...invoices[0], items, payments } });
    } catch (error) {
        sendError(res, error, "Unable to load invoice");
    }
};

exports.issueInvoice = async (req, res) => {
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [result] = await connection.query(
            `UPDATE business_invoices SET status = 'issued'
             WHERE id = ? AND workspace_id = ? AND status = 'draft'`,
            [req.params.id, req.workspaceId]
        );
        if (!result.affectedRows) {
            const [existing] = await connection.query("SELECT status FROM business_invoices WHERE id = ? AND workspace_id = ?", [req.params.id, req.workspaceId]);
            await connection.rollback();
            if (!existing.length) return res.status(404).json({ success: false, message: "Invoice not found" });
            return res.status(409).json({ success: false, message: `Only draft invoices can be issued (current status: ${existing[0].status})` });
        }
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "invoice.issued",
            entityType: "invoice",
            entityId: req.params.id,
            summary: {},
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        res.json({ success: true, message: "Invoice issued successfully" });
    } catch (error) {
        if (connection) await connection.rollback();
        sendError(res, error, "Unable to issue invoice");
    } finally {
        if (connection) connection.release();
    }
};

exports.cancelInvoice = async (req, res) => {
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [invoices] = await connection.query(
            "SELECT id, status, paid_amount, invoice_number FROM business_invoices WHERE id = ? AND workspace_id = ? FOR UPDATE",
            [req.params.id, req.workspaceId]
        );
        if (!invoices.length) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Invoice not found" });
        }
        const invoice = invoices[0];
        if (!["draft", "issued", "overdue"].includes(invoice.status) || Number(invoice.paid_amount) > 0) {
            await connection.rollback();
            return res.status(409).json({ success: false, message: "Only unpaid draft or issued invoices can be cancelled" });
        }
        const [payments] = await connection.query(
            "SELECT id FROM business_payments WHERE invoice_id = ? AND workspace_id = ? LIMIT 1",
            [req.params.id, req.workspaceId]
        );
        if (payments.length) {
            await connection.rollback();
            return res.status(409).json({ success: false, message: "Invoices with payment history cannot be cancelled" });
        }
        await connection.query(
            "UPDATE business_invoices SET status = 'cancelled' WHERE id = ? AND workspace_id = ?",
            [req.params.id, req.workspaceId]
        );
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "invoice.cancelled",
            entityType: "invoice",
            entityId: req.params.id,
            summary: { invoice_number: invoice.invoice_number },
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        res.json({ success: true, message: "Invoice cancelled" });
    } catch (error) {
        if (connection) await connection.rollback();
        sendError(res, error, "Unable to cancel invoice");
    } finally {
        if (connection) connection.release();
    }
};

exports.listPayments = async (req, res) => {
    const search = `%${String(req.query.search || "").trim()}%`;
    const rows = await scopedRows(
        res,
        `SELECT p.*, i.invoice_number, c.name AS customer_name
         FROM business_payments p
         INNER JOIN business_invoices i ON i.id = p.invoice_id AND i.workspace_id = p.workspace_id
         INNER JOIN business_customers c ON c.id = i.customer_id AND c.workspace_id = p.workspace_id
         WHERE p.workspace_id = ?
           AND (? = '%%' OR p.reference_number LIKE ? OR i.invoice_number LIKE ? OR c.name LIKE ?)
         ORDER BY p.payment_date DESC, p.id DESC`,
        [req.workspaceId, search, search, search, search],
        "Unable to load payments"
    );
    if (rows) res.json({ success: true, count: rows.length, payments: rows });
};

exports.recordPayment = async (req, res) => {
    const { invoice_id, amount, payment_method, payment_date, note, reference_number } = req.body;
    const allowedMethods = ["cash", "bank_transfer", "card", "upi", "other"];
    if (!invoice_id || !positiveNumber(amount) || !allowedMethods.includes(payment_method)) {
        return res.status(400).json({ success: false, message: "Invoice, positive amount, and a valid payment method are required" });
    }
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [invoices] = await connection.query(
            "SELECT id, total, paid_amount, status FROM business_invoices WHERE id = ? AND workspace_id = ? FOR UPDATE",
            [invoice_id, req.workspaceId]
        );
        if (!invoices.length) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Invoice not found" });
        }
        const invoice = invoices[0];
        const balance = Number(invoice.total) - Number(invoice.paid_amount);
        if (!["issued", "partially_paid", "overdue"].includes(invoice.status)) {
            await connection.rollback();
            return res.status(409).json({ success: false, message: "Payments can only be recorded against issued invoices" });
        }
        if (Number(amount) > balance + 0.005) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: `Payment exceeds the outstanding balance of ${balance.toFixed(2)}` });
        }
        const [result] = await connection.query(
            `INSERT INTO business_payments (workspace_id, invoice_id, reference_number, amount, payment_method, payment_date, note, recorded_by)
             VALUES (?, ?, ?, ?, ?, COALESCE(?, CURDATE()), ?, ?)`,
            [req.workspaceId, invoice_id, reference_number || null, Number(amount), payment_method, payment_date || null, note || null, req.user.id]
        );
        const paidAmount = Number((Number(invoice.paid_amount) + Number(amount)).toFixed(2));
        await connection.query(
            `UPDATE business_invoices SET paid_amount = ?,
             status = CASE WHEN ? + 0.005 >= total THEN 'paid'
                           WHEN due_date < CURDATE() THEN 'overdue'
                           WHEN ? > 0 THEN 'partially_paid'
                           ELSE 'issued' END
             WHERE id = ? AND workspace_id = ?`,
            [paidAmount, paidAmount, paidAmount, invoice_id, req.workspaceId]
        );
        await connection.query(
            `INSERT INTO business_notifications (workspace_id, user_id, title, message, type)
             VALUES (?, ?, ?, ?, 'payment')`,
            [req.workspaceId, req.user.id, "Payment recorded", `A payment of ${Number(amount).toFixed(2)} was recorded against invoice ${invoice_id}.`]
        );
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "payment.recorded",
            entityType: "payment",
            entityId: result.insertId,
            summary: { invoice_id: Number(invoice_id), amount: Number(amount) },
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        const [rows] = await db.query("SELECT * FROM business_payments WHERE id = ? AND workspace_id = ?", [result.insertId, req.workspaceId]);
        res.status(201).json({ success: true, payment: rows[0], outstanding_balance: Number((Number(invoice.total) - paidAmount).toFixed(2)) });
    } catch (error) {
        if (connection) await connection.rollback();
        sendError(res, error, "Unable to record payment");
    } finally {
        if (connection) connection.release();
    }
};

exports.getPayment = async (req, res) => {
    const rows = await scopedRows(
        res,
        `SELECT p.*, i.invoice_number, i.total AS invoice_total, c.name AS customer_name
         FROM business_payments p
         INNER JOIN business_invoices i ON i.id = p.invoice_id AND i.workspace_id = p.workspace_id
         INNER JOIN business_customers c ON c.id = i.customer_id AND c.workspace_id = p.workspace_id
         WHERE p.id = ? AND p.workspace_id = ?`,
        [req.params.id, req.workspaceId],
        "Unable to load payment"
    );
    if (!rows) return;
    if (!rows.length) return res.status(404).json({ success: false, message: "Payment not found" });
    res.json({ success: true, payment: rows[0] });
};

exports.getReports = async (req, res) => {
    try {
        const [summary] = await db.query(
            `SELECT
                (SELECT COUNT(*) FROM business_customers WHERE workspace_id = ? AND status = 'active') AS customers,
                (SELECT COUNT(*) FROM business_products WHERE workspace_id = ? AND status = 'active') AS products,
                (SELECT COUNT(*) FROM business_invoices WHERE workspace_id = ?) AS invoices,
                (SELECT COALESCE(SUM(total), 0) FROM business_invoices WHERE workspace_id = ? AND status NOT IN ('cancelled', 'void')) AS billed,
                (SELECT COALESCE(SUM(paid_amount), 0) FROM business_invoices WHERE workspace_id = ? AND status NOT IN ('cancelled', 'void')) AS collected,
                (SELECT COALESCE(SUM(total - paid_amount), 0) FROM business_invoices WHERE workspace_id = ? AND status IN ('issued', 'partially_paid', 'overdue')) AS outstanding`,
            Array(6).fill(req.workspaceId)
        );
        const [monthly] = await db.query(
            `SELECT DATE_FORMAT(issue_date, '%Y-%m') AS month, SUM(total) AS sales, SUM(paid_amount) AS collected
             FROM business_invoices WHERE workspace_id = ? AND status NOT IN ('cancelled', 'void')
             AND issue_date >= DATE_SUB(CURDATE(), INTERVAL 11 MONTH)
             GROUP BY DATE_FORMAT(issue_date, '%Y-%m') ORDER BY month`,
            [req.workspaceId]
        );
        res.json({ success: true, summary: summary[0], monthly });
    } catch (error) {
        sendError(res, error, "Unable to load reports");
    }
};

exports.getSalesReport = async (req, res) => {
    const { from, to } = req.query;
    const rows = await scopedRows(
        res,
        `SELECT i.id, i.invoice_number, i.issue_date, i.due_date, i.status, i.subtotal, i.tax_amount, i.total, i.paid_amount,
                c.name AS customer_name
         FROM business_invoices i INNER JOIN business_customers c ON c.id = i.customer_id AND c.workspace_id = i.workspace_id
         WHERE i.workspace_id = ? AND i.status NOT IN ('cancelled', 'void')
           AND (? IS NULL OR i.issue_date >= ?) AND (? IS NULL OR i.issue_date <= ?)
         ORDER BY i.issue_date DESC`,
        [req.workspaceId, from || null, from || null, to || null, to || null],
        "Unable to load sales report"
    );
    if (rows) res.json({ success: true, sales: rows, totals: rows.reduce((totals, row) => ({
        billed: totals.billed + Number(row.total),
        collected: totals.collected + Number(row.paid_amount),
        outstanding: totals.outstanding + Number(row.total) - Number(row.paid_amount)
    }), { billed: 0, collected: 0, outstanding: 0 }) });
};

exports.getPaymentReport = async (req, res) => {
    const rows = await scopedRows(
        res,
        `SELECT p.id, p.reference_number, p.amount, p.payment_method, p.payment_date,
                i.invoice_number, c.name AS customer_name
         FROM business_payments p
         INNER JOIN business_invoices i ON i.id = p.invoice_id AND i.workspace_id = p.workspace_id
         INNER JOIN business_customers c ON c.id = i.customer_id AND c.workspace_id = p.workspace_id
         WHERE p.workspace_id = ? AND (? IS NULL OR p.payment_date >= ?) AND (? IS NULL OR p.payment_date <= ?)
         ORDER BY p.payment_date DESC`,
        [req.workspaceId, req.query.from || null, req.query.from || null, req.query.to || null, req.query.to || null],
        "Unable to load payment report"
    );
    if (rows) res.json({ success: true, payments: rows, total_collected: rows.reduce((sum, row) => sum + Number(row.amount), 0) });
};

exports.listAuditLogs = async (req, res) => {
    try {
        const isWorkspaceAdmin = req.workspaceRole?.role_name === "Workspace Admin"
            && req.workspaceRole?.role_scope === "workspace"
            && Number(req.workspaceRole?.role_workspace_id) === Number(req.workspaceId);
        if (!req.user?.is_super_admin && !isWorkspaceAdmin) {
            return res.status(403).json({ success: false, message: "Workspace Admin access required" });
        }
        const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 250);
        const [rows] = await db.query(
            `SELECT id, user_id AS actor_user_id, action, entity_type, entity_id, description, ip_address, created_at
             FROM audit_logs
             WHERE workspace_id = ?
             ORDER BY created_at DESC, id DESC
             LIMIT ?`,
            [req.workspaceId, limit]
        );
        res.json({
            success: true,
            count: rows.length,
            logs: rows.map((row) => ({
                ...row,
                summary: parseAuditDescription(row.description)
            }))
        });
    } catch (error) {
        sendError(res, error, "Unable to load audit logs");
    }
};

function parseAuditDescription(description) {
    if (!description) return null;
    try {
        return JSON.parse(description);
    } catch {
        return { message: description };
    }
}

exports.listNotifications = async (req, res) => {
    const rows = await scopedRows(
        res,
        `SELECT id, title, message, type, read_at, created_at
         FROM business_notifications
         WHERE workspace_id = ? AND (user_id IS NULL OR user_id = ?)
         ORDER BY created_at DESC LIMIT 100`,
        [req.workspaceId, req.user.id],
        "Unable to load notifications"
    );
    if (rows) res.json({ success: true, count: rows.length, notifications: rows });
};

exports.readNotification = async (req, res) => {
    try {
        const [existing] = await db.query(
            "SELECT id FROM business_notifications WHERE id = ? AND workspace_id = ? AND (user_id IS NULL OR user_id = ?)",
            [req.params.id, req.workspaceId, req.user.id]
        );
        if (!existing.length) return res.status(404).json({ success: false, message: "Notification not found" });
        await db.query(
            "UPDATE business_notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ? AND workspace_id = ?",
            [req.params.id, req.workspaceId]
        );
        res.json({ success: true, message: "Notification marked as read" });
    } catch (error) {
        sendError(res, error, "Unable to update notification");
    }
};

exports.getProfile = async (req, res) => {
    const rows = await scopedRows(
        res,
        "SELECT id, full_name, email FROM users WHERE id = ?",
        [req.user.id],
        "Unable to load profile"
    );
    if (!rows) return;
    if (!rows.length) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, profile: rows[0] });
};

exports.updateProfile = async (req, res) => {
    const fullName = String(req.body.full_name || "").trim();
    if (!fullName) return res.status(400).json({ success: false, message: "Full name is required" });
    const rows = await scopedRows(
        res,
        "UPDATE users SET full_name = ? WHERE id = ?",
        [fullName, req.user.id],
        "Unable to update profile"
    );
    if (rows) res.json({ success: true, message: "Profile updated successfully", profile: { id: req.user.id, full_name: fullName } });
};
