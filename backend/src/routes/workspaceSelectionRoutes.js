const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const {
    getMyWorkspaces
} = require("../controllers/workspaceSelectionController");

router.get("/", verifyToken, getMyWorkspaces);

module.exports = router;