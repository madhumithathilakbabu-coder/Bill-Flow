const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const verifyToken =
    typeof authMiddleware === "function"
        ? authMiddleware
        : authMiddleware.verifyToken;

const workflowController = require("../controllers/workspaceWorkflowController");

const {
    getWorkflows,
    createWorkflow,
    updateWorkflowStatus
} = workflowController;

if (typeof verifyToken !== "function") {
    throw new Error("verifyToken middleware is not exported correctly");
}

router.get("/:workspaceId", verifyToken, getWorkflows);

router.post("/:workspaceId", verifyToken, createWorkflow);

router.patch(
    "/:workspaceId/:workflowId/status",
    verifyToken,
    updateWorkflowStatus
);

module.exports = router;