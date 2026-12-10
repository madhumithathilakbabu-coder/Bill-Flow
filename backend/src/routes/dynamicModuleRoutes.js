const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/authMiddleware");
const requireWorkspaceAccess = require("../middleware/workspaceAccess");
const requireWorkspacePermission = require("../middleware/workspacePermission");
const dynamic = require("../controllers/dynamicModuleController");

router.use(verifyToken);

router.get("/:workspaceId/modules", requireWorkspaceAccess, dynamic.listModules);
router.get("/:workspaceId/modules/:moduleKey", requireWorkspaceAccess, (req, res, next) => requireWorkspacePermission(req.params.moduleKey, "read")(req, res, next), dynamic.getModule);
router.get("/:workspaceId/modules/:moduleKey/records", requireWorkspaceAccess, (req, res, next) => requireWorkspacePermission(req.params.moduleKey, "read")(req, res, next), dynamic.listRecords);
router.post("/:workspaceId/modules/:moduleKey/records", requireWorkspaceAccess, (req, res, next) => requireWorkspacePermission(req.params.moduleKey, "create")(req, res, next), dynamic.createRecord);
router.get("/:workspaceId/modules/:moduleKey/records/:recordId", requireWorkspaceAccess, (req, res, next) => requireWorkspacePermission(req.params.moduleKey, "read")(req, res, next), dynamic.getRecord);
router.put("/:workspaceId/modules/:moduleKey/records/:recordId", requireWorkspaceAccess, (req, res, next) => requireWorkspacePermission(req.params.moduleKey, "update")(req, res, next), dynamic.updateRecord);
router.patch("/:workspaceId/modules/:moduleKey/records/:recordId/archive", requireWorkspaceAccess, (req, res, next) => requireWorkspacePermission(req.params.moduleKey, "archive")(req, res, next), dynamic.archiveRecord);

module.exports = router;
