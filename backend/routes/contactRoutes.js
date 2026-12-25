import express from "express";
import {
  submitContactMessage,
  getAllContactMessages,
  updateContactStatus,
  deleteContactMessage,
} from "../controllers/contactController.js";
import {
  optionalAuth,
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public endpoint (attaches user_id if the sender is signed in)
router.post("/", optionalAuth, submitContactMessage);

// Admin-only endpoints (RBAC)
router.get("/", requireAuth, requireRole("admin"), getAllContactMessages);
router.put("/:id", requireAuth, requireRole("admin"), updateContactStatus);
router.delete("/:id", requireAuth, requireRole("admin"), deleteContactMessage);

export default router;
