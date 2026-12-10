const express = require("express");
const router = express.Router();

const workflowController = require("../controllers/workflowController");
const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

router.get("/", verifyToken, verifySuperAdmin, workflowController.getWorkflows);

router.get("/:id", verifyToken, verifySuperAdmin, workflowController.getWorkflowById);

router.post("/", verifyToken, verifySuperAdmin, workflowController.createWorkflow);

router.put("/:id", verifyToken, verifySuperAdmin, workflowController.updateWorkflow);

router.patch("/:id/status", verifyToken, verifySuperAdmin, workflowController.updateWorkflowStatus);

router.delete("/:id", verifyToken, verifySuperAdmin, workflowController.deleteWorkflow);

module.exports = router;