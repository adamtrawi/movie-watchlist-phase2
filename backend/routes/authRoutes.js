import express from "express";
import {
  signup,
  login,
  getCurrentUser,
  updateProfile,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", requireAuth, getCurrentUser);
router.put("/profile", requireAuth, updateProfile);

export default router;
