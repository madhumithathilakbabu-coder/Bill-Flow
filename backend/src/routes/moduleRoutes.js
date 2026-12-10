const express = require("express");
const router = express.Router();

const moduleController = require("../controllers/moduleController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

// All module routes require Super Admin authentication
router.use(verifyToken, verifySuperAdmin);

router.post("/", moduleController.createModule);

router.get("/", moduleController.getAllModules);

router.get("/:id", moduleController.getModuleById);

router.put("/:id", moduleController.updateModule);

router.patch("/:id/status", moduleController.updateModuleStatus);

module.exports = router;