const express = require("express");
const router = express.Router({ mergeParams: true });

const fieldController = require("../controllers/fieldController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

router.use(verifyToken, verifySuperAdmin);

router.get("/", fieldController.getModuleFields);

router.post("/", fieldController.createField);

router.put("/:fieldId", fieldController.updateField);

router.patch("/:fieldId/status", fieldController.updateFieldStatus);

module.exports = router;