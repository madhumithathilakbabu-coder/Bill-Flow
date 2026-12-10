const express = require("express");
const router = express.Router();

const {
    getMenus,
    getAvailableModules,
    createMenu,
    updateMenu
} = require("../controllers/workspaceMenuController");

const { verifyToken } = require("../middleware/authMiddleware");

router.get("/:workspaceId", verifyToken, getMenus);

router.get("/:workspaceId/modules", verifyToken, getAvailableModules);

router.post("/:workspaceId", verifyToken, createMenu);

router.put("/:workspaceId/:menuId", verifyToken, updateMenu);

module.exports = router;