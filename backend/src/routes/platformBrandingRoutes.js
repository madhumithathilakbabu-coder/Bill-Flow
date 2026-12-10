const express = require("express");
const router = express.Router();
const { verifyToken, verifySuperAdmin } = require("../middleware/authMiddleware");
const controller = require("../controllers/platformBrandingController");

router.get("/", controller.getPlatformBranding);
router.put("/", verifyToken, verifySuperAdmin, controller.updatePlatformBranding);

module.exports = router;
