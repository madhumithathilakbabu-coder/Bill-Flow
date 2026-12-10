const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const { getBranding } = require("../controllers/workspaceBrandingController");

router.get("/:workspaceId", verifyToken, getBranding);

module.exports = router;