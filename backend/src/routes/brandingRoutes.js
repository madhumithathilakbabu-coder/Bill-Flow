const express = require("express");
const router = express.Router();

const {
    getWorkspaceBranding,
    updateWorkspaceBranding
} = require("../controllers/brandingController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

router.get(
    "/:workspaceId",
    verifyToken,
    verifySuperAdmin,
    getWorkspaceBranding
);

router.put(
    "/:workspaceId",
    verifyToken,
    verifySuperAdmin,
    updateWorkspaceBranding
);

module.exports = router;