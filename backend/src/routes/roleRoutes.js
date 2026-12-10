const express = require("express");
const router = express.Router();

const roleController = require("../controllers/roleController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

router.use(verifyToken, verifySuperAdmin);

router.get("/", roleController.getAllRoles);
router.post("/", roleController.createRole);
router.put("/:id", roleController.updateRole);
router.patch("/:id/status", roleController.updateRoleStatus);
router.delete("/:id", roleController.deleteRole);

module.exports = router;