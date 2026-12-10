const db = require("../config/db");

// CREATE MODULE
exports.createModule = async (req, res) => {
    try {
        const {
            module_name,
            module_key,
            category,
            description,
            icon,
            supports_create = true,
            supports_read = true,
            supports_update = true,
            supports_delete = true,
            supports_archive = false,
            status = "draft"
        } = req.body;

        if (!module_name || !module_key) {
            return res.status(400).json({
                success: false,
                message: "Module name and module key are required"
            });
        }

        const validStatuses = ["active", "inactive", "draft"];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid module status"
            });
        }

        const [existing] = await db.query(
            "SELECT id FROM modules WHERE module_key = ?",
            [module_key]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Module key already exists"
            });
        }

        const [result] = await db.query(
            `INSERT INTO modules
            (
                module_name,
                module_key,
                category,
                description,
                icon,
                supports_create,
                supports_read,
                supports_update,
                supports_delete,
                supports_archive,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                module_name,
                module_key,
                category || null,
                description || null,
                icon || null,
                supports_create ? 1 : 0,
                supports_read ? 1 : 0,
                supports_update ? 1 : 0,
                supports_delete ? 1 : 0,
                supports_archive ? 1 : 0,
                status
            ]
        );

        res.status(201).json({
            success: true,
            message: "Module created successfully",
            moduleId: result.insertId
        });

    } catch (error) {
        console.error("CREATE MODULE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create module"
        });
    }
};


// GET ALL MODULES
exports.getAllModules = async (req, res) => {
    try {
        const [modules] = await db.query(
            "SELECT * FROM modules ORDER BY created_at DESC"
        );

        res.status(200).json({
            success: true,
            count: modules.length,
            modules
        });

    } catch (error) {
        console.error("GET MODULES ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch modules"
        });
    }
};


// GET MODULE BY ID
exports.getModuleById = async (req, res) => {
    try {
        const { id } = req.params;

        const [modules] = await db.query(
            "SELECT * FROM modules WHERE id = ?",
            [id]
        );

        if (modules.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Module not found"
            });
        }

        res.status(200).json({
            success: true,
            module: modules[0]
        });

    } catch (error) {
        console.error("GET MODULE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch module"
        });
    }
};


// UPDATE MODULE
exports.updateModule = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            module_name,
            module_key,
            category,
            description,
            icon,
            supports_create,
            supports_read,
            supports_update,
            supports_delete,
            supports_archive,
            status
        } = req.body;

        if (!module_name || !module_key) {
            return res.status(400).json({
                success: false,
                message: "Module name and module key are required"
            });
        }

        const validStatuses = ["active", "inactive", "draft"];

        if (status !== undefined && !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid module status"
            });
        }

        const [existing] = await db.query(
            "SELECT id FROM modules WHERE id = ?",
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Module not found"
            });
        }

        const [duplicate] = await db.query(
            "SELECT id FROM modules WHERE module_key = ? AND id != ?",
            [module_key, id]
        );

        if (duplicate.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Module key already exists"
            });
        }

        await db.query(
            `UPDATE modules SET
                module_name = ?,
                module_key = ?,
                category = ?,
                description = ?,
                icon = ?,
                supports_create = ?,
                supports_read = ?,
                supports_update = ?,
                supports_delete = ?,
                supports_archive = ?,
                status = ?
            WHERE id = ?`,
            [
                module_name,
                module_key,
                category || null,
                description || null,
                icon || null,
                supports_create ? 1 : 0,
                supports_read ? 1 : 0,
                supports_update ? 1 : 0,
                supports_delete ? 1 : 0,
                supports_archive ? 1 : 0,
                status || "draft",
                id
            ]
        );

        res.status(200).json({
            success: true,
            message: "Module updated successfully"
        });

    } catch (error) {
        console.error("UPDATE MODULE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update module"
        });
    }
};


// UPDATE MODULE STATUS
exports.updateModuleStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ["active", "inactive", "draft"];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid module status"
            });
        }

        const [result] = await db.query(
            "UPDATE modules SET status = ? WHERE id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Module not found"
            });
        }

        res.status(200).json({
            success: true,
            message: `Module ${status} successfully`
        });

    } catch (error) {
        console.error("UPDATE MODULE STATUS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update module status"
        });
    }
};