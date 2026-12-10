const express = require("express");

const router = express.Router();

const workspaceController = require("../controllers/workspaceController");

// Accept workspace invitation
router.post(
    "/accept",
    workspaceController.acceptWorkspaceInvitation
);

module.exports = router;