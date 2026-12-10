const express = require("express");

const router = express.Router();

const workspaceController = require("../controllers/workspaceController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

router.use(verifyToken, verifySuperAdmin);

router.post("/", workspaceController.createWorkspace);

router.get("/", workspaceController.getAllWorkspaces);

router.get("/:id", workspaceController.getWorkspaceById);

router.put("/:id", workspaceController.updateWorkspace);

router.patch("/:id/status", workspaceController.updateWorkspaceStatus);

module.exports = router;