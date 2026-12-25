import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { getJwtSecret } from "../middleware/authMiddleware.js";
import { sendWelcomeNotifications } from "../services/notificationService.js";
import { cleanString, isValidEmail, isValidPhone } from "../utils/validators.js";

function createToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

/**
 * POST /api/auth/signup
 * Registers a new standard user account and returns a JWT token.
 */
export async function signup(req, res, next) {
  try {
    const name = cleanString(req.body.name, 100);
    const email = cleanString(req.body.email, 150).toLowerCase();
    const phone = cleanString(req.body.phone, 30) || null;
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Name, email, and password are required." });
    }

    if (!isValidEmail(email)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid email address." });
    }

    if (!isValidPhone(phone)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid phone number (or leave blank)." });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters long." });
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );
    if (existing.length > 0) {
      return res
        .status(409)
        .json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Role is always forced to 'user' on public signup for security
    const [result] = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'user')`,
      [name, email, phone, passwordHash]
    );

    const newUser = {
      id: result.insertId,
      name,
      email,
      phone,
      role: "user",
    };

    const token = createToken(newUser);
    const notifications = await sendWelcomeNotifications(newUser);

    res.status(201).json({
      message: "Account created successfully.",
      token,
      user: newUser,
      notifications,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Verifies user credentials and returns a JWT token.
 */
export async function login(req, res, next) {
  try {
    const email = cleanString(req.body.email, 150).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const [rows] = await pool.query(
      "SELECT id, name, email, phone, password_hash, role, created_at FROM users WHERE email = ?",
      [email]
    );

    const userRecord = rows[0];
    if (!userRecord) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const passwordMatches = await bcrypt.compare(password, userRecord.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      phone: userRecord.phone,
      role: userRecord.role,
      created_at: userRecord.created_at,
    };

    const token = createToken(user);

    res.status(200).json({
      message: "Logged in successfully.",
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
export function getCurrentUser(req, res) {
  res.status(200).json({ user: req.user });
}

/**
 * PUT /api/auth/profile
 * Allows a signed-in user to update their name, phone, or password.
 */
export async function updateProfile(req, res, next) {
  try {
    const name = cleanString(req.body.name, 100);
    const phone = cleanString(req.body.phone, 30) || null;
    const currentPassword =
      typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword =
      typeof req.body.newPassword === "string" ? req.body.newPassword : "";

    if (!name) {
      return res.status(400).json({ error: "Name cannot be empty." });
    }

    if (!isValidPhone(phone)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid phone number (or leave blank)." });
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return res
          .status(400)
          .json({ error: "New password must be at least 6 characters long." });
      }

      const [rows] = await pool.query(
        "SELECT password_hash FROM users WHERE id = ?",
        [req.user.id]
      );
      const validCurrent = await bcrypt.compare(
        currentPassword,
        rows[0].password_hash
      );
      if (!validCurrent) {
        return res
          .status(400)
          .json({ error: "Current password is incorrect." });
      }

      const newHash = await bcrypt.hash(newPassword, 10);
      await pool.query(
        "UPDATE users SET name = ?, phone = ?, password_hash = ? WHERE id = ?",
        [name, phone, newHash, req.user.id]
      );
    } else {
      await pool.query(
        "UPDATE users SET name = ?, phone = ? WHERE id = ?",
        [name, phone, req.user.id]
      );
    }

    const [updatedRows] = await pool.query(
      "SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?",
      [req.user.id]
    );

    res.status(200).json({
      message: "Profile updated successfully.",
      user: updatedRows[0],
    });
  } catch (error) {
    next(error);
  }
}
