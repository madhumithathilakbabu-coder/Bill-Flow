const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const {
    getWorkspaceUsers,
    getWorkspaceRoles,
    addWorkspaceUser,
    updateWorkspaceUser,
    updateWorkspaceUserStatus
} = require("../controllers/workspaceUserController");

router.get("/:workspaceId", verifyToken, getWorkspaceUsers);

router.get(
    "/:workspaceId/roles",
    verifyToken,
    getWorkspaceRoles
);

router.post("/:workspaceId", verifyToken, addWorkspaceUser);

router.put(
    "/:workspaceId/:userId",
    verifyToken,
    updateWorkspaceUser
);

router.patch(
    "/:workspaceId/:userId/status",
    verifyToken,
    updateWorkspaceUserStatus
);

module.exports = router;