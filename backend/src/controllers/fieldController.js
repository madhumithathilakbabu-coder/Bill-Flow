const db = require("../config/db");

const allowedTypes = [
    "text",
    "textarea",
    "number",
    "email",
    "phone",
    "date",
    "dropdown",
    "multi-select",
    "checkbox",
    "radio",
    "file",
    "url"
];

const parseJson = (value, fallback) => {
    if (!value) return fallback;

    if (typeof value === "object") return value;

    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
};

// GET ALL FIELDS FOR A MODULE
exports.getModuleFields = async (req, res) => {
    try {
        const { moduleId } = req.params;

        const [modules] = await db.query(
            "SELECT id FROM modules WHERE id = ?",
            [moduleId]
        );

        if (!modules.length) {
            return res.status(404).json({
                success: false,
                message: "Module not found"
            });
        }

        const [fields] = await db.query(
            `SELECT * FROM module_fields
             WHERE module_id = ? AND workspace_id IS NULL
             ORDER BY display_order ASC, id ASC`,
            [moduleId]
        );

        const formattedFields = fields.map((field) => ({
            ...field,
            options: parseJson(field.options, []),
            validation_rules: parseJson(field.validation_rules, {})
        }));

        res.status(200).json({
            success: true,
            count: formattedFields.length,
            fields: formattedFields
        });

    } catch (error) {
        console.error("GET MODULE FIELDS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch module fields"
        });
    }
};


// CREATE FIELD
exports.createField = async (req, res) => {
    try {
        const { moduleId } = req.params;

        const {
            field_label,
            field_key,
            field_type,
            placeholder,
            default_value,
            is_required = false,
            is_visible = true,
            display_order = 0,
            options = [],
            validation_rules = {}
        } = req.body;

        if (!field_label || !field_key || !field_type) {
            return res.status(400).json({
                success: false,
                message: "Field label, key and type are required"
            });
        }

        if (!allowedTypes.includes(field_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid field type"
            });
        }

        if (!/^[a-z][a-z0-9_]*$/.test(field_key)) {
            return res.status(400).json({
                success: false,
                message: "Field key must start with a letter and contain only lowercase letters, numbers and underscores"
            });
        }

        const [modules] = await db.query(
            "SELECT id FROM modules WHERE id = ?",
            [moduleId]
        );

        if (!modules.length) {
            return res.status(404).json({
                success: false,
                message: "Module not found"
            });
        }

        const [duplicate] = await db.query(
            `SELECT id FROM module_fields
             WHERE module_id = ?
             AND workspace_id IS NULL
             AND field_key = ?`,
            [moduleId, field_key]
        );

        if (duplicate.length) {
            return res.status(409).json({
                success: false,
                message: "Field key already exists in this module"
            });
        }

        if (
            ["dropdown", "multi-select", "radio"].includes(field_type) &&
            (!Array.isArray(options) || options.length === 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Options are required for this field type"
            });
        }

        const [result] = await db.query(
            `INSERT INTO module_fields
            (
                module_id,
                workspace_id,
                field_label,
                field_key,
                field_type,
                placeholder,
                default_value,
                is_required,
                is_visible,
                display_order,
                options,
                validation_rules,
                status
            )
            VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
            [
                moduleId,
                field_label,
                field_key,
                field_type,
                placeholder || null,
                default_value || null,
                is_required ? 1 : 0,
                is_visible ? 1 : 0,
                Number(display_order) || 0,
                JSON.stringify(options),
                JSON.stringify(validation_rules)
            ]
        );

        res.status(201).json({
            success: true,
            message: "Field created successfully",
            fieldId: result.insertId
        });

    } catch (error) {
        console.error("CREATE FIELD ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create field"
        });
    }
};


// UPDATE FIELD
exports.updateField = async (req, res) => {
    try {
        const { moduleId, fieldId } = req.params;

        const {
            field_label,
            field_key,
            field_type,
            placeholder,
            default_value,
            is_required,
            is_visible,
            display_order,
            options = [],
            validation_rules = {}
        } = req.body;

        if (!field_label || !field_key || !field_type) {
            return res.status(400).json({
                success: false,
                message: "Field label, key and type are required"
            });
        }

        if (!allowedTypes.includes(field_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid field type"
            });
        }

        if (!/^[a-z][a-z0-9_]*$/.test(field_key)) {
            return res.status(400).json({
                success: false,
                message: "Invalid field key"
            });
        }

        if (
            ["dropdown", "multi-select", "radio"].includes(field_type) &&
            (!Array.isArray(options) || options.length === 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Options are required for this field type"
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM module_fields
             WHERE id = ? AND module_id = ? AND workspace_id IS NULL`,
            [fieldId, moduleId]
        );

        if (!existing.length) {
            return res.status(404).json({
                success: false,
                message: "Field not found"
            });
        }

        const [duplicate] = await db.query(
            `SELECT id FROM module_fields
             WHERE module_id = ?
             AND workspace_id IS NULL
             AND field_key = ?
             AND id != ?`,
            [moduleId, field_key, fieldId]
        );

        if (duplicate.length) {
            return res.status(409).json({
                success: false,
                message: "Another field already uses this key"
            });
        }

        await db.query(
            `UPDATE module_fields SET
                field_label = ?,
                field_key = ?,
                field_type = ?,
                placeholder = ?,
                default_value = ?,
                is_required = ?,
                is_visible = ?,
                display_order = ?,
                options = ?,
                validation_rules = ?
             WHERE id = ? AND module_id = ? AND workspace_id IS NULL`,
            [
                field_label,
                field_key,
                field_type,
                placeholder || null,
                default_value || null,
                is_required ? 1 : 0,
                is_visible ? 1 : 0,
                Number(display_order) || 0,
                JSON.stringify(options),
                JSON.stringify(validation_rules),
                fieldId,
                moduleId
            ]
        );

        res.status(200).json({
            success: true,
            message: "Field updated successfully"
        });

    } catch (error) {
        console.error("UPDATE FIELD ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update field"
        });
    }
};


// ACTIVATE / DEACTIVATE FIELD
exports.updateFieldStatus = async (req, res) => {
    try {
        const { moduleId, fieldId } = req.params;
        const { status } = req.body;

        if (!["active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid field status"
            });
        }

        const [result] = await db.query(
            `UPDATE module_fields
             SET status = ?
             WHERE id = ? AND module_id = ? AND workspace_id IS NULL`,
            [status, fieldId, moduleId]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Field not found"
            });
        }

        res.status(200).json({
            success: true,
            message: `Field ${status} successfully`
        });

    } catch (error) {
        console.error("UPDATE FIELD STATUS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update field status"
        });
    }
};