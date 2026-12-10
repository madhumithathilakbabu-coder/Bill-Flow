const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const verifyToken =
    typeof authMiddleware === "function"
        ? authMiddleware
        : authMiddleware.verifyToken;

const {
    getBillingSettings,
    saveBillingSettings
} = require("../controllers/workspaceBillingController");

router.get("/:workspaceId", verifyToken, getBillingSettings);
router.put("/:workspaceId", verifyToken, saveBillingSettings);

module.exports = router;