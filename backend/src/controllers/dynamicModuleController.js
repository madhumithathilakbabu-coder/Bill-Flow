const db = require("../config/db");
const writeAuditLog = require("../services/auditLogService");

const fieldTypes = new Set([
    "text", "textarea", "number", "email", "phone", "date",
    "dropdown", "multi-select", "checkbox", "radio", "file", "url"
]);

const parseJson = (value, fallback) => {
    if (!value) return fallback;
    if (typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
};

const loadModule = async (workspaceId, moduleKey) => {
    const [rows] = await db.query(
        `SELECT m.*
         FROM modules m
         INNER JOIN workspace_module_settings wms
            ON wms.module_id = m.id AND wms.workspace_id = ? AND wms.is_enabled = 1
         WHERE m.module_key = ? AND m.status = 'active'
         LIMIT 1`,
        [workspaceId, moduleKey]
    );
    return rows[0] || null;
};

const loadFields = async (moduleId, workspaceId) => {
    const [rows] = await db.query(
        `SELECT id, field_label, field_key, field_type, placeholder, default_value,
                is_required, is_visible, display_order, options, validation_rules, workspace_id
         FROM module_fields
         WHERE module_id = ? AND status = 'active'
           AND (workspace_id IS NULL OR workspace_id = ?)
         ORDER BY (workspace_id IS NULL) DESC, display_order, id`,
        [moduleId, workspaceId]
    );
    const fieldMap = new Map();
    rows.forEach((field) => {
        field.options = parseJson(field.options, []);
        field.validation_rules = parseJson(field.validation_rules, {});
        fieldMap.set(field.field_key, field);
    });
    return [...fieldMap.values()];
};

const parseRecord = (record) => ({
    ...record,
    data: parseJson(record.data, {})
});

const validateData = (fields, rawData) => {
    if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) {
        return { error: "Record values must be a JSON object" };
    }
    const visibleFields = fields.filter((field) => Number(field.is_visible) === 1);
    const knownKeys = new Set(visibleFields.map((field) => field.field_key));
    const unknownKeys = Object.keys(rawData).filter((key) => !knownKeys.has(key));
    if (unknownKeys.length) return { error: `Unknown field(s): ${unknownKeys.join(", ")}` };

    const data = {};
    for (const field of visibleFields) {
        const present = Object.prototype.hasOwnProperty.call(rawData, field.field_key);
        let value = present ? rawData[field.field_key] : field.default_value;
        if (!present && field.field_type === "checkbox" && ["true", "false", "1", "0"].includes(String(value).toLowerCase())) {
            value = ["true", "1"].includes(String(value).toLowerCase());
        }
        if (!present && field.field_type === "multi-select" && typeof value === "string") {
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed)) value = parsed;
            } catch {
                value = value ? [value] : [];
            }
        }
        if ((value === undefined || value === null || value === "") && Boolean(field.is_required)) {
            return { error: `${field.field_label} is required` };
        }
        if (value === undefined) continue;
        if (value === null || value === "") {
            data[field.field_key] = value;
            continue;
        }
        const rules = field.validation_rules || {};
        const options = Array.isArray(field.options) ? field.options.map((option) => typeof option === "string" ? option : option.value) : [];
        if (field.field_type === "number") {
            const number = Number(value);
            if (!Number.isFinite(number)) return { error: `${field.field_label} must be a valid number` };
            if (rules.min !== undefined && number < Number(rules.min)) return { error: `${field.field_label} must be at least ${rules.min}` };
            if (rules.max !== undefined && number > Number(rules.max)) return { error: `${field.field_label} must be no more than ${rules.max}` };
            data[field.field_key] = number;
            continue;
        }
        if (field.field_type === "checkbox") {
            if (typeof value === "string" && ["true", "false"].includes(value.toLowerCase())) {
                value = value.toLowerCase() === "true";
            }
            if (typeof value !== "boolean") return { error: `${field.field_label} must be true or false` };
            data[field.field_key] = value;
            continue;
        }
        if (["dropdown", "radio"].includes(field.field_type) && !options.includes(value)) {
            return { error: `${field.field_label} must match one of the configured options` };
        }
        if (field.field_type === "multi-select") {
            if (!Array.isArray(value) || value.some((option) => !options.includes(option))) {
                return { error: `${field.field_label} must contain configured options` };
            }
        }
        if (["email", "url"].includes(field.field_type) && typeof value === "string") {
            const valid = field.field_type === "email"
                ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
                : /^https?:\/\/\S+$/i.test(value);
            if (!valid) return { error: `${field.field_label} must be a valid ${field.field_type}` };
        }
        if (["text", "textarea", "email", "phone", "date", "dropdown", "radio", "file", "url"].includes(field.field_type) && typeof value !== "string") {
            return { error: `${field.field_label} must be text` };
        }
        const maxLength = rules.maxLength ?? rules.max_length;
        if (rules.minLength !== undefined && String(value).length < Number(rules.minLength)) {
            return { error: `${field.field_label} must be at least ${rules.minLength} characters` };
        }
        if (maxLength !== undefined && String(value).length > Number(maxLength)) {
            return { error: `${field.field_label} must be no longer than ${maxLength} characters` };
        }
        data[field.field_key] = value;
    }
    return { data };
};

exports.listModules = async (req, res) => {
    try {
        const isWorkspaceAdmin = req.workspaceRole?.role_name === "Workspace Admin"
            && req.workspaceRole?.role_scope === "workspace"
            && Number(req.workspaceRole?.role_workspace_id) === Number(req.workspaceId);
        const [modules] = await db.query(
            `SELECT m.id, m.module_name, m.module_key, m.description, m.category, m.icon,
                    m.supports_create, m.supports_read, m.supports_update, m.supports_archive
             FROM modules m
             INNER JOIN workspace_module_settings wms
                ON wms.module_id = m.id AND wms.workspace_id = ? AND wms.is_enabled = 1
             WHERE m.status = 'active' AND m.supports_read = 1
               AND ( ? = 1 OR EXISTS (
                    SELECT 1 FROM permissions p
                    INNER JOIN role_permissions rp ON rp.permission_id = p.id AND rp.allowed = 1
                    WHERE rp.role_id = ? AND p.module_key = m.module_key AND p.action_name = 'read'
               ))
             ORDER BY m.module_name`,
            [
                req.workspaceId,
                req.user.is_super_admin || isWorkspaceAdmin ? 1 : 0,
                req.workspaceRole?.role_id || null
            ]
        );
        res.json({ success: true, count: modules.length, modules });
    } catch (error) {
        console.error("List dynamic modules error:", error);
        res.status(500).json({ success: false, message: "Unable to load enabled modules" });
    }
};

exports.getModule = async (req, res) => {
    try {
        const module = await loadModule(req.workspaceId, req.params.moduleKey);
        if (!module) return res.status(404).json({ success: false, message: "Module is not active for this workspace" });
        if (!module.supports_read) return res.status(403).json({ success: false, message: "Reading records is disabled for this module" });
        const fields = await loadFields(module.id, req.workspaceId);
        res.json({
            success: true,
            module: {
                id: module.id,
                module_name: module.module_name,
                module_key: module.module_key,
                description: module.description,
                icon: module.icon,
                supports_create: Boolean(module.supports_create),
                supports_read: Boolean(module.supports_read),
                supports_update: Boolean(module.supports_update),
                supports_archive: Boolean(module.supports_archive)
            },
            fields
        });
    } catch (error) {
        console.error("Get dynamic module error:", error);
        res.status(500).json({ success: false, message: "Unable to load module configuration" });
    }
};

exports.listRecords = async (req, res) => {
    try {
        const module = await loadModule(req.workspaceId, req.params.moduleKey);
        if (!module) return res.status(404).json({ success: false, message: "Module is not active for this workspace" });
        if (!module.supports_read) return res.status(403).json({ success: false, message: "Reading records is disabled for this module" });
        const fields = await loadFields(module.id, req.workspaceId);
        const [rows] = await db.query(
            `SELECT id, data, created_at, updated_at
             FROM dynamic_records
             WHERE workspace_id = ? AND module_id = ? AND archived_at IS NULL
             ORDER BY updated_at DESC LIMIT 500`,
            [req.workspaceId, module.id]
        );
        const search = String(req.query.search || "").trim().toLowerCase();
        const records = rows.map(parseRecord).filter((record) => !search || fields.some((field) => {
            const value = record.data[field.field_key];
            return value !== undefined && String(value).toLowerCase().includes(search);
        }));
        res.json({ success: true, count: records.length, records });
    } catch (error) {
        console.error("List dynamic records error:", error);
        res.status(500).json({ success: false, message: "Unable to load module records" });
    }
};

exports.createRecord = async (req, res) => {
    let connection;
    try {
        const module = await loadModule(req.workspaceId, req.params.moduleKey);
        if (!module) return res.status(404).json({ success: false, message: "Module is not active for this workspace" });
        if (!module.supports_create) return res.status(403).json({ success: false, message: "Record creation is disabled for this module" });
        const fields = await loadFields(module.id, req.workspaceId);
        const { data, error } = validateData(fields, req.body.data);
        if (error) return res.status(400).json({ success: false, message: error });
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [result] = await connection.query(
            `INSERT INTO dynamic_records (workspace_id, module_id, data, created_by, updated_by)
             VALUES (?, ?, ?, ?, ?)`,
            [req.workspaceId, module.id, JSON.stringify(data), req.user.id, req.user.id]
        );
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "record.created",
            entityType: module.module_key,
            entityId: result.insertId,
            summary: { module_name: module.module_name },
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        res.status(201).json({
            success: true,
            record: { id: result.insertId, module_id: module.id, data }
        });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Create dynamic record error:", error);
        res.status(500).json({ success: false, message: "Unable to create module record" });
    } finally {
        if (connection) connection.release();
    }
};

exports.getRecord = async (req, res) => {
    try {
        const module = await loadModule(req.workspaceId, req.params.moduleKey);
        if (!module) return res.status(404).json({ success: false, message: "Module is not active for this workspace" });
        if (!module.supports_read) return res.status(403).json({ success: false, message: "Reading records is disabled for this module" });
        const [rows] = await db.query(
            `SELECT id, data, created_at, updated_at
             FROM dynamic_records
             WHERE id = ? AND workspace_id = ? AND module_id = ? AND archived_at IS NULL`,
            [req.params.recordId, req.workspaceId, module.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: "Record not found" });
        res.json({ success: true, record: parseRecord(rows[0]) });
    } catch (error) {
        console.error("Get dynamic record error:", error);
        res.status(500).json({ success: false, message: "Unable to load module record" });
    }
};

exports.updateRecord = async (req, res) => {
    let connection;
    try {
        const module = await loadModule(req.workspaceId, req.params.moduleKey);
        if (!module) return res.status(404).json({ success: false, message: "Module is not active for this workspace" });
        if (!module.supports_update) return res.status(403).json({ success: false, message: "Record editing is disabled for this module" });
        const fields = await loadFields(module.id, req.workspaceId);
        const { data, error } = validateData(fields, req.body.data);
        if (error) return res.status(400).json({ success: false, message: error });
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [existing] = await connection.query(
            "SELECT id, data FROM dynamic_records WHERE id = ? AND workspace_id = ? AND module_id = ? AND archived_at IS NULL FOR UPDATE",
            [req.params.recordId, req.workspaceId, module.id]
        );
        if (!existing.length) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Record not found" });
        }
        const existingData = parseJson(existing[0].data, {});
        const visibleKeys = new Set(fields.filter((field) => Number(field.is_visible) === 1).map((field) => field.field_key));
        const preservedData = Object.fromEntries(
            Object.entries(existingData).filter(([key]) => !visibleKeys.has(key))
        );
        const updatedData = { ...preservedData, ...data };
        await connection.query(
            `UPDATE dynamic_records SET data = ?, updated_by = ?
             WHERE id = ? AND workspace_id = ? AND module_id = ?`,
            [JSON.stringify(updatedData), req.user.id, req.params.recordId, req.workspaceId, module.id]
        );
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "record.updated",
            entityType: module.module_key,
            entityId: req.params.recordId,
            summary: { module_name: module.module_name },
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        res.json({ success: true, record: { id: Number(req.params.recordId), module_id: module.id, data: updatedData } });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Update dynamic record error:", error);
        res.status(500).json({ success: false, message: "Unable to update module record" });
    } finally {
        if (connection) connection.release();
    }
};

exports.archiveRecord = async (req, res) => {
    let connection;
    try {
        const module = await loadModule(req.workspaceId, req.params.moduleKey);
        if (!module) return res.status(404).json({ success: false, message: "Module is not active for this workspace" });
        if (!module.supports_archive) return res.status(403).json({ success: false, message: "Archiving is disabled for this module" });
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [result] = await connection.query(
            `UPDATE dynamic_records SET archived_at = NOW(), updated_by = ?
             WHERE id = ? AND workspace_id = ? AND module_id = ? AND archived_at IS NULL`,
            [req.user.id, req.params.recordId, req.workspaceId, module.id]
        );
        if (!result.affectedRows) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Record not found" });
        }
        await writeAuditLog(connection, {
            workspaceId: req.workspaceId,
            userId: req.user.id,
            action: "record.archived",
            entityType: module.module_key,
            entityId: req.params.recordId,
            summary: { module_name: module.module_name },
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });
        await connection.commit();
        res.json({ success: true, message: "Record archived" });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Archive dynamic record error:", error);
        res.status(500).json({ success: false, message: "Unable to archive module record" });
    } finally {
        if (connection) connection.release();
    }
};
