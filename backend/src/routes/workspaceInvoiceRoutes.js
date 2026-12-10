const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const verifyToken =
    typeof authMiddleware === "function"
        ? authMiddleware
        : authMiddleware.verifyToken;

const {
    getInvoiceSettings,
    saveInvoiceSettings
} = require("../controllers/workspaceInvoiceController");

router.get("/:workspaceId", verifyToken, getInvoiceSettings);
router.put("/:workspaceId", verifyToken, saveInvoiceSettings);

module.exports = router;