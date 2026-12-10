const express = require("express");
const router = express.Router();

const menuController = require("../controllers/menuController");

const {
    verifyToken,
    verifySuperAdmin
} = require("../middleware/authMiddleware");

router.use(verifyToken, verifySuperAdmin);

router.get("/", menuController.getAllMenus);
router.post("/", menuController.createMenu);
router.put("/:id", menuController.updateMenu);
router.patch("/:id/status", menuController.updateMenuStatus);
router.delete("/:id", menuController.deleteMenu);

module.exports = router;