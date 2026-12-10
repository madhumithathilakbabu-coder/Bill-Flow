const db = require("../config/db");

const checkWorkspaceAdmin = async (userId, workspaceId) => {
    const [rows] = await db.query(
        `SELECT wm.id
         FROM workspace_memberships wm
         JOIN roles r ON wm.role_id = r.id
         WHERE wm.user_id = ?
         AND wm.workspace_id = ?
         AND wm.status = 'active'
         AND r.role_name = 'Workspace Admin'
         AND r.role_scope = 'workspace'
         AND r.workspace_id = ?
         AND r.status = 'active'`,
        [userId, workspaceId, workspaceId]
    );

    return rows.length > 0;
};

// GET workflows, enabled modules and workspace roles
exports.getWorkflows = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({ message: "Workspace Admin access required" });
        }

        const [workflows] = await db.query(
            `SELECT wd.*, m.module_name
             FROM workflow_definitions wd
             JOIN modules m ON wd.module_id = m.id
             WHERE wd.workspace_id = ?
             ORDER BY wd.created_at DESC`,
            [workspaceId]
        );

        for (const workflow of workflows) {
            const [steps] = await db.query(
                `SELECT ws.*, r.role_name
                 FROM workflow_steps ws
                 LEFT JOIN roles r ON ws.assigned_role_id = r.id
                 WHERE ws.workflow_id = ?
                 ORDER BY ws.step_order`,
                [workflow.id]
            );

            workflow.steps = steps;
        }

        const [modules] = await db.query(
            `SELECT m.id, m.module_name
             FROM modules m
             JOIN workspace_module_settings wms ON m.id = wms.module_id
             WHERE wms.workspace_id = ?
             AND wms.is_enabled = 1
             AND m.status = 'active'`,
            [workspaceId]
        );

        const [roles] = await db.query(
            `SELECT id, role_name
             FROM roles
             WHERE workspace_id = ?
             AND role_scope = 'workspace'
             AND status = 'active'`,
            [workspaceId]
        );

        res.json({ workflows, modules, roles });

    } catch (error) {
        console.error("Get workflows error:", error);
        res.status(500).json({ message: "Failed to load workflows" });
    }
};


// CREATE workflow with steps
exports.createWorkflow = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { workspaceId } = req.params;
        const userId = req.user.id || req.user.user_id;

        const { workflow_name, description, module_id, steps } = req.body;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({ message: "Workspace Admin access required" });
        }

        if (!workflow_name || !module_id || !Array.isArray(steps) || steps.length === 0) {
            return res.status(400).json({
                message: "Workflow name, module and at least one step are required"
            });
        }

        const [moduleRows] = await db.query(
            `SELECT id FROM workspace_module_settings
             WHERE workspace_id = ? AND module_id = ? AND is_enabled = 1`,
            [workspaceId, module_id]
        );

        if (!moduleRows.length) {
            return res.status(400).json({ message: "Selected module is not enabled" });
        }

        await connection.beginTransaction();

        const [workflowResult] = await connection.query(
            `INSERT INTO workflow_definitions
             (workspace_id, module_id, workflow_name, description, status)
             VALUES (?, ?, ?, ?, 'draft')`,
            [workspaceId, module_id, workflow_name, description || null]
        );

        const workflowId = workflowResult.insertId;

        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];

            if (!step.step_name || !step.step_name.trim()) {
                throw new Error("Every workflow step must have a name");
            }

            await connection.query(
                `INSERT INTO workflow_steps
                 (workflow_id, step_name, step_order, assigned_role_id)
                 VALUES (?, ?, ?, ?)`,
                [
                    workflowId,
                    step.step_name.trim(),
                    i + 1,
                    step.assigned_role_id || null
                ]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: "Workflow created successfully",
            workflowId
        });

    } catch (error) {
        await connection.rollback();
        console.error("Create workflow error:", error);
        res.status(500).json({ message: error.message || "Failed to create workflow" });

    } finally {
        connection.release();
    }
};


// CHANGE WORKFLOW STATUS
exports.updateWorkflowStatus = async (req, res) => {
    try {
        const { workspaceId, workflowId } = req.params;
        const userId = req.user.id || req.user.user_id;
        const { status } = req.body;

        if (!await checkWorkspaceAdmin(userId, workspaceId)) {
            return res.status(403).json({ message: "Workspace Admin access required" });
        }

        if (!["active", "inactive", "draft"].includes(status)) {
            return res.status(400).json({ message: "Invalid workflow status" });
        }

        const [result] = await db.query(
            `UPDATE workflow_definitions
             SET status = ?
             WHERE id = ? AND workspace_id = ?`,
            [status, workflowId, workspaceId]
        );

        if (!result.affectedRows) {
            return res.status(404).json({ message: "Workflow not found" });
        }

        res.json({ message: "Workflow status updated successfully" });

    } catch (error) {
        console.error("Update workflow error:", error);
        res.status(500).json({ message: "Failed to update workflow" });
    }
};