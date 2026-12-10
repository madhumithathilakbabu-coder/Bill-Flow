const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/authMiddleware");
const requireWorkspaceAccess = require("../middleware/workspaceAccess");
const { getNavigation } = require("../controllers/workspaceNavigationController");

router.get("/:workspaceId", verifyToken, requireWorkspaceAccess, getNavigation);

module.exports = router;
