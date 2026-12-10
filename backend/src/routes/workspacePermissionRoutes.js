const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const {
    getRolePermissions,
    saveRolePermissions
} = require("../controllers/workspacePermissionController");

router.get(
    "/:workspaceId/:roleId",
    verifyToken,
    getRolePermissions
);

router.put(
    "/:workspaceId/:roleId",
    verifyToken,
    saveRolePermissions
);

module.exports = router;