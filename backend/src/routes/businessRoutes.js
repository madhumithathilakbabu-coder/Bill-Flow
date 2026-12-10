const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/authMiddleware");
const requireWorkspaceAccess = require("../middleware/workspaceAccess");
const requireWorkspacePermission = require("../middleware/workspacePermission");
const business = require("../controllers/businessController");

router.use(verifyToken);

router.get("/:workspaceId/customers", requireWorkspaceAccess, requireWorkspacePermission("customers", "read"), business.listCustomers);
router.post("/:workspaceId/customers", requireWorkspaceAccess, requireWorkspacePermission("customers", "create"), business.createCustomer);
router.get("/:workspaceId/customers/:id", requireWorkspaceAccess, requireWorkspacePermission("customers", "read"), business.getCustomer);
router.put("/:workspaceId/customers/:id", requireWorkspaceAccess, requireWorkspacePermission("customers", "update"), business.updateCustomer);

router.get("/:workspaceId/products", requireWorkspaceAccess, requireWorkspacePermission("products", "read"), business.listProducts);
router.post("/:workspaceId/products", requireWorkspaceAccess, requireWorkspacePermission("products", "create"), business.createProduct);
router.get("/:workspaceId/products/:id", requireWorkspaceAccess, requireWorkspacePermission("products", "read"), business.getProduct);
router.put("/:workspaceId/products/:id", requireWorkspaceAccess, requireWorkspacePermission("products", "update"), business.updateProduct);

router.get("/:workspaceId/invoices", requireWorkspaceAccess, requireWorkspacePermission("invoices", "read"), business.listInvoices);
router.post("/:workspaceId/invoices", requireWorkspaceAccess, requireWorkspacePermission("invoices", "create"), business.createInvoice);
router.get("/:workspaceId/invoices/:id", requireWorkspaceAccess, requireWorkspacePermission("invoices", "read"), business.getInvoice);
router.put("/:workspaceId/invoices/:id", requireWorkspaceAccess, requireWorkspacePermission("invoices", "update"), business.updateDraftInvoice);
router.patch("/:workspaceId/invoices/:id/issue", requireWorkspaceAccess, requireWorkspacePermission("invoices", "approve"), business.issueInvoice);
router.patch("/:workspaceId/invoices/:id/cancel", requireWorkspaceAccess, requireWorkspacePermission("invoices", "archive"), business.cancelInvoice);

router.get("/:workspaceId/payments", requireWorkspaceAccess, requireWorkspacePermission("payments", "read"), business.listPayments);
router.post("/:workspaceId/payments", requireWorkspaceAccess, requireWorkspacePermission("payments", "create"), business.recordPayment);
router.get("/:workspaceId/payments/:id", requireWorkspaceAccess, requireWorkspacePermission("payments", "read"), business.getPayment);

router.get("/:workspaceId/reports", requireWorkspaceAccess, requireWorkspacePermission("reports", "read"), business.getReports);
router.get("/:workspaceId/reports/sales", requireWorkspaceAccess, requireWorkspacePermission("reports", "read"), business.getSalesReport);
router.get("/:workspaceId/reports/payments", requireWorkspaceAccess, requireWorkspacePermission("reports", "read"), business.getPaymentReport);
router.get("/:workspaceId/audit-logs", requireWorkspaceAccess, business.listAuditLogs);

router.get("/:workspaceId/notifications", requireWorkspaceAccess, requireWorkspacePermission("notifications", "read"), business.listNotifications);
router.patch("/:workspaceId/notifications/:id/read", requireWorkspaceAccess, requireWorkspacePermission("notifications", "update"), business.readNotification);
router.get("/:workspaceId/profile", requireWorkspaceAccess, requireWorkspacePermission("profile", "read"), business.getProfile);
router.put("/:workspaceId/profile", requireWorkspaceAccess, requireWorkspacePermission("profile", "update"), business.updateProfile);

module.exports = router;
