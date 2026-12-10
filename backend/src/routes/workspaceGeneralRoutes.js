const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const verifyToken =
    typeof authMiddleware === "function"
        ? authMiddleware
        : authMiddleware.verifyToken;

const {
    getGeneralSettings,
    saveGeneralSettings
} = require("../controllers/workspaceGeneralController");

router.get("/:workspaceId", verifyToken, getGeneralSettings);
router.put("/:workspaceId", verifyToken, saveGeneralSettings);

module.exports = router;