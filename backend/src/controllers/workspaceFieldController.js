const db = require("../config/db");

const fieldTypes = new Set([
    "text", "textarea", "number", "email", "phone", "date",
    "dropdown", "multi-select", "checkbox", "radio", "file", "url"
]);

const requireWorkspaceAdmin = async (userId, workspaceId) => {
    const [rows] = await db.query(
        `SELECT wm.id
         FROM workspace_memberships wm
         INNER JOIN workspaces w ON w.id = wm.workspace_id
         INNER JOIN roles r ON r.id = wm.role_id
         WHERE wm.user_id = ? AND wm.workspace_id = ?
           AND wm.status = 'active' AND r.status = 'active'
           AND w.status = 'active'
           AND r.role_scope = 'workspace' AND r.workspace_id = ?
           AND r.role_name = 'Workspace Admin'
         LIMIT 1`,
        [userId, workspaceId, workspaceId]
    );
    return rows.length > 0;
};

const requireEnabledModule = async (workspaceId, moduleId) => {
    const [rows] = await db.query(
        `SELECT m.id FROM modules m
         INNER JOIN workspace_module_settings wms
            ON wms.module_id = m.id AND wms.workspace_id = ? AND wms.is_enabled = 1
         WHERE m.id = ? AND m.status = 'active'
         LIMIT 1`,
        [workspaceId, moduleId]
    );
    return rows.length > 0;
};

const hasAdminAccess = async (req, workspaceId) => {
    if (!req.user?.is_super_admin) return requireWorkspaceAdmin(req.user?.id, workspaceId);
    const [rows] = await db.query(
        "SELECT id FROM workspaces WHERE id = ? AND status = 'active' LIMIT 1",
        [workspaceId]
    );
    return rows.length > 0;
};

exports.listFields = async (req, res) => {
    try {
        const { workspaceId, moduleId } = req.params;
        if (!await hasAdminAccess(req, workspaceId)) {
            return res.status(403).json({ success: false, message: "Workspace Admin access required" });
        }
        if (!await requireEnabledModule(workspaceId, moduleId)) {
            return res.status(404).json({ success: false, message: "Module is not enabled for this workspace" });
        }
        const [fields] = await db.query(
            `SELECT id, field_label, field_key, field_type, placeholder, default_value,
                    is_required, is_visible, display_order, options, validation_rules, status,
                    CASE WHEN workspace_id = ? THEN 1 ELSE 0 END AS workspace_custom
             FROM module_fields
             WHERE module_id = ? AND (workspace_id IS NULL OR workspace_id = ?)
             ORDER BY (workspace_id IS NULL) DESC, display_order, id`,
            [workspaceId, moduleId, workspaceId]
        );
        res.json({ success: true, fields: fields.map((field) => ({
            ...field,
            options: parseJson(field.options, []),
            validation_rules: parseJson(field.validation_rules, {})
        })) });
    } catch (error) {
        console.error("List workspace fields error:", error);
        res.status(500).json({ success: false, message: "Unable to load custom fields" });
    }
};

const parseJson = (value, fallback) => {
    if (!value) return fallback;
    if (typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
};

exports.createField = async (req, res) => {
    try {
        const { workspaceId, moduleId } = req.params;
        const {
            field_label, field_key, field_type, placeholder, default_value,
            is_required = false, is_visible = true, display_order = 0,
            options = [], validation_rules = {}
        } = req.body;

        if (!await hasAdminAccess(req, workspaceId)) {
            return res.status(403).json({ success: false, message: "Workspace Admin access required" });
        }
        if (!await requireEnabledModule(workspaceId, moduleId)) {
            return res.status(404).json({ success: false, message: "Module is not enabled for this workspace" });
        }
        if (typeof field_label !== "string" || !field_label.trim() || typeof field_key !== "string" || !field_key || typeof field_type !== "string") {
            return res.status(400).json({ success: false, message: "Field label, key and type are required" });
        }
        if (!/^[a-z][a-z0-9_]*$/.test(field_key)) {
            return res.status(400).json({ success: false, message: "Field key must start with a lowercase letter and contain only lowercase letters, numbers and underscores" });
        }
        if (!fieldTypes.has(field_type)) {
            return res.status(400).json({ success: false, message: "Unsupported field type" });
        }
        if (["dropdown", "multi-select", "radio"].includes(field_type) && (!Array.isArray(options) || !options.length)) {
            return res.status(400).json({ success: false, message: "Add at least one option for this field type" });
        }
        if (
            !Array.isArray(options) ||
            !validation_rules ||
            typeof validation_rules !== "object" ||
            Array.isArray(validation_rules) ||
            ![true, false, 0, 1].includes(is_required) ||
            ![true, false, 0, 1].includes(is_visible)
        ) {
            return res.status(400).json({ success: false, message: "Field options and validation rules have an invalid format" });
        }
        const [existing] = await db.query(
            `SELECT id FROM module_fields
             WHERE module_id = ? AND (workspace_id IS NULL OR workspace_id = ?) AND field_key = ?`,
            [moduleId, workspaceId, field_key]
        );
        if (existing.length) return res.status(409).json({ success: false, message: "This custom field key already exists" });

        const [result] = await db.query(
            `INSERT INTO module_fields
                (module_id, workspace_id, field_label, field_key, field_type, placeholder,
                 default_value, is_required, is_visible, display_order, options, validation_rules, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
            [
                moduleId, workspaceId, field_label.trim(), field_key, field_type,
                placeholder || null, default_value ?? null, is_required ? 1 : 0,
                is_visible ? 1 : 0, Number(display_order) || 0,
                JSON.stringify(options), JSON.stringify(validation_rules)
            ]
        );
        res.status(201).json({ success: true, message: "Workspace custom field created", fieldId: result.insertId });
    } catch (error) {
        console.error("Create workspace custom field error:", error);
        res.status(500).json({ success: false, message: "Unable to create custom field" });
    }
};

exports.updateFieldStatus = async (req, res) => {
    try {
        const { workspaceId, moduleId, fieldId } = req.params;
        const { status } = req.body;
        if (!["active", "inactive"].includes(status)) {
            return res.status(400).json({ success: false, message: "Status must be active or inactive" });
        }
        if (!await hasAdminAccess(req, workspaceId)) {
            return res.status(403).json({ success: false, message: "Workspace Admin access required" });
        }
        const [result] = await db.query(
            `UPDATE module_fields SET status = ?
             WHERE id = ? AND module_id = ? AND workspace_id = ?`,
            [status, fieldId, moduleId, workspaceId]
        );
        if (!result.affectedRows) return res.status(404).json({ success: false, message: "Workspace custom field not found" });
        res.json({ success: true, message: `Custom field ${status}` });
    } catch (error) {
        console.error("Update workspace field status error:", error);
        res.status(500).json({ success: false, message: "Unable to update custom field" });
    }
};
