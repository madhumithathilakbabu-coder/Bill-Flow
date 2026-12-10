const express = require("express");
const router = express.Router();

const controller = require("../controllers/globalSettingsController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

router.get("/", verifyToken, verifySuperAdmin, controller.getSettings);

router.put("/", verifyToken, verifySuperAdmin, controller.saveSettings);

module.exports = router;