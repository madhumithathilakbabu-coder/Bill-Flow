const express = require("express");
const router = express.Router();

const {
    getWorkspaceModules,
    updateWorkspaceModule
} = require("../controllers/workspaceModuleController");

const { verifyToken } = require("../middleware/authMiddleware");

router.get("/:workspaceId", verifyToken, getWorkspaceModules);

router.patch("/:workspaceId/:moduleId", verifyToken, updateWorkspaceModule);

module.exports = router;