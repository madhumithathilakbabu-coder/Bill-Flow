const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const {
    getWorkspaceRoles,
    createWorkspaceRole,
    updateWorkspaceRole,
    updateWorkspaceRoleStatus
} = require("../controllers/workspaceUserController");

router.get("/:workspaceId", verifyToken, getWorkspaceRoles);

router.post("/:workspaceId", verifyToken, createWorkspaceRole);

router.put("/:workspaceId/:roleId", verifyToken, updateWorkspaceRole);

router.patch(
    "/:workspaceId/:roleId/status",
    verifyToken,
    updateWorkspaceRoleStatus
);

module.exports = router;