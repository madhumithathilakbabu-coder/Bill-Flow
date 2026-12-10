const express = require("express");
const router = express.Router();

const permissionController = require("../controllers/permissionController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

// Permission definitions
router.get("/", verifyToken, verifySuperAdmin,
    permissionController.getAllPermissions
);

router.post("/", verifyToken, verifySuperAdmin,
    permissionController.createPermission
);

router.put("/:id", verifyToken, verifySuperAdmin,
    permissionController.updatePermission
);

router.delete("/:id", verifyToken, verifySuperAdmin,
    permissionController.deletePermission
);

// Role permission assignments
router.get("/role/:roleId", verifyToken, verifySuperAdmin,
    permissionController.getRolePermissions
);

router.put("/role/:roleId", verifyToken, verifySuperAdmin,
    permissionController.updateRolePermissions
);

module.exports = router;