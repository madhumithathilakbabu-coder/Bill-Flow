const db = require("../config/db");

// GET ALL WORKFLOWS
exports.getWorkflows = async (req, res) => {
    try {
        const [workflows] = await db.query(`
            SELECT 
                w.*,
                m.module_name,
                COUNT(s.id) AS total_steps
            FROM workflow_definitions w
            LEFT JOIN modules m ON w.module_id = m.id
            LEFT JOIN workflow_steps s ON w.id = s.workflow_id
            WHERE w.workspace_id IS NULL
            GROUP BY w.id
            ORDER BY w.id DESC
        `);

        res.json({
            success: true,
            workflows
        });

    } catch (error) {
        console.error("Get workflows error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch workflows"
        });
    }
};


// GET WORKFLOW BY ID
exports.getWorkflowById = async (req, res) => {
    try {
        const { id } = req.params;

        const [workflows] = await db.query(
            `SELECT w.*, m.module_name
             FROM workflow_definitions w
             LEFT JOIN modules m ON w.module_id = m.id
             WHERE w.id = ? AND w.workspace_id IS NULL`,
            [id]
        );

        if (workflows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workflow not found"
            });
        }

        const [steps] = await db.query(
            `SELECT 
                s.*,
                r.role_name,
                ns.step_name AS next_step_name
             FROM workflow_steps s
             LEFT JOIN roles r ON s.assigned_role_id = r.id
             LEFT JOIN workflow_steps ns ON s.next_step_id = ns.id
             WHERE s.workflow_id = ?
             ORDER BY s.step_order ASC`,
            [id]
        );

        res.json({
            success: true,
            workflow: workflows[0],
            steps
        });

    } catch (error) {
        console.error("Get workflow error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch workflow"
        });
    }
};


// CREATE WORKFLOW
exports.createWorkflow = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const {
            workflow_name,
            description,
            module_id,
            status = "draft",
            steps = []
        } = req.body;

        if (!workflow_name || !module_id || !Array.isArray(steps) || steps.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Workflow name, module and at least one step are required"
            });
        }

        if (!["active", "inactive", "draft"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workflow status"
            });
        }

        const [modules] = await connection.query(
            "SELECT id FROM modules WHERE id = ?",
            [module_id]
        );

        if (modules.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid module"
            });
        }

        await connection.beginTransaction();

        const [workflowResult] = await connection.query(
            `INSERT INTO workflow_definitions
             (workflow_name, description, module_id, status, workspace_id)
             VALUES (?, ?, ?, ?, NULL)`,
            [workflow_name.trim(), description || null, module_id, status]
        );

        const workflowId = workflowResult.insertId;

        // Validate and insert steps
        const stepIds = {};

        for (const step of steps) {
            if (!step.step_name || step.step_order === undefined) {
                throw new Error("Every step requires a name and order");
            }

            if (step.assigned_role_id) {
                const [roles] = await connection.query(
                    "SELECT id FROM roles WHERE id = ?",
                    [step.assigned_role_id]
                );

                if (roles.length === 0) {
                    throw new Error(`Invalid role ID: ${step.assigned_role_id}`);
                }
            }

            const [stepResult] = await connection.query(
                `INSERT INTO workflow_steps
                 (workflow_id, step_name, step_order, assigned_role_id, next_step_id)
                 VALUES (?, ?, ?, ?, NULL)`,
                [
                    workflowId,
                    step.step_name.trim(),
                    step.step_order,
                    step.assigned_role_id || null
                ]
            );

            stepIds[Number(step.step_order)] = stepResult.insertId;
        }

        // Connect steps using next_step_order
        for (const step of steps) {
            if (step.next_step_order !== undefined && step.next_step_order !== null) {
                const nextStepId = stepIds[Number(step.next_step_order)];

                if (!nextStepId) {
                    throw new Error(
                        `Next step order ${step.next_step_order} does not exist`
                    );
                }

                await connection.query(
                    `UPDATE workflow_steps
                     SET next_step_id = ?
                     WHERE workflow_id = ? AND step_order = ?`,
                    [nextStepId, workflowId, step.step_order]
                );
            }
        }

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Workflow created successfully",
            workflow_id: workflowId
        });

    } catch (error) {
        await connection.rollback();

        console.error("Create workflow error:", error);

        res.status(500).json({
            success: false,
            message: error.message || "Failed to create workflow"
        });

    } finally {
        connection.release();
    }
};


// UPDATE WORKFLOW
exports.updateWorkflow = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { id } = req.params;

        const {
            workflow_name,
            description,
            module_id,
            status = "draft",
            steps = []
        } = req.body;

        if (!workflow_name || !module_id || !Array.isArray(steps) || steps.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Workflow name, module and at least one step are required"
            });
        }

        if (!["active", "inactive", "draft"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workflow status"
            });
        }

        await connection.beginTransaction();

        const [existing] = await connection.query(
            `SELECT id FROM workflow_definitions
             WHERE id = ? AND workspace_id IS NULL`,
            [id]
        );

        if (existing.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Workflow not found"
            });
        }

        const [modules] = await connection.query(
            "SELECT id FROM modules WHERE id = ?",
            [module_id]
        );

        if (modules.length === 0) {
            throw new Error("Invalid module");
        }

        await connection.query(
            `UPDATE workflow_definitions
             SET workflow_name = ?, description = ?, module_id = ?, status = ?
             WHERE id = ?`,
            [workflow_name.trim(), description || null, module_id, status, id]
        );

        // Replace previous steps
        await connection.query(
            "DELETE FROM workflow_steps WHERE workflow_id = ?",
            [id]
        );

        const stepIds = {};

        for (const step of steps) {
            if (!step.step_name || step.step_order === undefined) {
                throw new Error("Every step requires a name and order");
            }

            if (step.assigned_role_id) {
                const [roles] = await connection.query(
                    "SELECT id FROM roles WHERE id = ?",
                    [step.assigned_role_id]
                );

                if (roles.length === 0) {
                    throw new Error(`Invalid role ID: ${step.assigned_role_id}`);
                }
            }

            const [result] = await connection.query(
                `INSERT INTO workflow_steps
                 (workflow_id, step_name, step_order, assigned_role_id, next_step_id)
                 VALUES (?, ?, ?, ?, NULL)`,
                [
                    id,
                    step.step_name.trim(),
                    step.step_order,
                    step.assigned_role_id || null
                ]
            );

            stepIds[Number(step.step_order)] = result.insertId;
        }

        for (const step of steps) {
            if (step.next_step_order !== undefined && step.next_step_order !== null) {
                const nextStepId = stepIds[Number(step.next_step_order)];

                if (!nextStepId) {
                    throw new Error(
                        `Next step order ${step.next_step_order} does not exist`
                    );
                }

                await connection.query(
                    `UPDATE workflow_steps
                     SET next_step_id = ?
                     WHERE workflow_id = ? AND step_order = ?`,
                    [nextStepId, id, step.step_order]
                );
            }
        }

        await connection.commit();

        res.json({
            success: true,
            message: "Workflow updated successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Update workflow error:", error);

        res.status(500).json({
            success: false,
            message: error.message || "Failed to update workflow"
        });

    } finally {
        connection.release();
    }
};


// UPDATE WORKFLOW STATUS
exports.updateWorkflowStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["active", "inactive", "draft"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workflow status"
            });
        }

        const [result] = await db.query(
            `UPDATE workflow_definitions
             SET status = ?
             WHERE id = ? AND workspace_id IS NULL`,
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Workflow not found"
            });
        }

        res.json({
            success: true,
            message: "Workflow status updated successfully"
        });

    } catch (error) {
        console.error("Update workflow status error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update workflow status"
        });
    }
};


// DELETE WORKFLOW
exports.deleteWorkflow = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { id } = req.params;

        await connection.beginTransaction();

        const [existing] = await connection.query(
            `SELECT id FROM workflow_definitions
             WHERE id = ? AND workspace_id IS NULL`,
            [id]
        );

        if (existing.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Workflow not found"
            });
        }

        await connection.query(
            "DELETE FROM workflow_steps WHERE workflow_id = ?",
            [id]
        );

        await connection.query(
            "DELETE FROM workflow_definitions WHERE id = ?",
            [id]
        );

        await connection.commit();

        res.json({
            success: true,
            message: "Workflow deleted successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Delete workflow error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete workflow"
        });

    } finally {
        connection.release();
    }
};