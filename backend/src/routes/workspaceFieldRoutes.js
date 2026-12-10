const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/authMiddleware");
const controller = require("../controllers/workspaceFieldController");

router.use(verifyToken);
router.get("/:workspaceId/:moduleId", controller.listFields);
router.post("/:workspaceId/:moduleId", controller.createField);
router.patch("/:workspaceId/:moduleId/:fieldId/status", controller.updateFieldStatus);

module.exports = router;
