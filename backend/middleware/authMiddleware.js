import jwt from "jsonwebtoken";
import pool from "../config/db.js";

export function getJwtSecret() {
  return process.env.JWT_SECRET || "dev_only_movielist_secret_change_in_prod";
}

/**
 * Extracts and verifies the Bearer JWT token from the Authorization header,
 * then loads the fresh user record from MySQL.
 */
async function resolveUserFromRequest(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return null;
  }

  const decoded = jwt.verify(token, getJwtSecret());
  const [rows] = await pool.query(
    "SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?",
    [decoded.userId]
  );

  return rows[0] || null;
}

/**
 * Protects routes that require a signed-in user.
 */
export async function requireAuth(req, res, next) {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      return res
        .status(401)
        .json({ error: "Authentication required. Please log in." });
    }

    req.user = user;
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res
        .status(401)
        .json({ error: "Invalid or expired session. Please log in again." });
    }
    next(error);
  }
}

/**
 * Attaches req.user if a valid token is present, but still allows guests.
 */
export async function optionalAuth(req, res, next) {
  try {
    const user = await resolveUserFromRequest(req);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token on optional routes and continue as guest
  }
  next();
}

/**
 * Role-Based Access Control (RBAC) middleware factory.
 * Example: requireRole("admin")
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res
        .status(401)
        .json({ error: "Authentication required. Please log in." });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: "Access denied. Insufficient permissions." });
    }

    next();
  };
}
