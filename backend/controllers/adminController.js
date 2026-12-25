import pool from "../config/db.js";
import { cleanString, parsePositiveInt } from "../utils/validators.js";

/**
 * GET /api/admin/stats (Admin only)
 * Returns system-wide metrics and top watchlisted movies for the Admin Dashboard.
 */
export async function getAdminStats(req, res, next) {
  try {
    const [[userStats]] = await pool.query(
      `SELECT
         COUNT(*) AS totalUsers,
         SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS adminCount
       FROM users`
    );

    const [[movieStats]] = await pool.query(
      `SELECT
         COUNT(*) AS totalWatchlistItems,
         SUM(CASE WHEN watched = TRUE THEN 1 ELSE 0 END) AS watchedItems
       FROM watchlist_items`
    );

    const [[messageStats]] = await pool.query(
      `SELECT
         COUNT(*) AS totalMessages,
         SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS openMessages
       FROM contact_messages`
    );

    const [topMovies] = await pool.query(
      `SELECT title, MAX(release_year) AS release_year, COUNT(*) AS saves
       FROM watchlist_items
       GROUP BY title
       ORDER BY saves DESC, title ASC
       LIMIT 5`
    );

    res.status(200).json({
      totalUsers: Number(userStats.totalUsers) || 0,
      adminCount: Number(userStats.adminCount) || 0,
      totalWatchlistItems: Number(movieStats.totalWatchlistItems) || 0,
      watchedItems: Number(movieStats.watchedItems) || 0,
      totalMessages: Number(messageStats.totalMessages) || 0,
      openMessages: Number(messageStats.openMessages) || 0,
      topMovies,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/users (Admin only)
 * Lists all users along with how many movies they have in their watchlist.
 */
export async function getAllUsers(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.phone,
         u.role,
         u.created_at,
         COUNT(w.id) AS movie_count
       FROM users u
       LEFT JOIN watchlist_items w ON u.id = w.user_id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );

    res.status(200).json(rows);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/admin/users/:id/role (Admin only)
 * Promotes or demotes a user ('user' <-> 'admin').
 */
export async function updateUserRole(req, res, next) {
  try {
    const targetUserId = parsePositiveInt(req.params.id);
    const role = cleanString(req.body.role, 20).toLowerCase();

    if (!targetUserId) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    if (role !== "user" && role !== "admin") {
      return res.status(400).json({ error: "Role must be 'user' or 'admin'." });
    }

    if (targetUserId === req.user.id) {
      return res
        .status(400)
        .json({ error: "You cannot change your own admin role." });
    }

    const [result] = await pool.query(
      "UPDATE users SET role = ? WHERE id = ?",
      [role, targetUserId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "User not found." });
    }

    res.status(200).json({
      message: "User role updated successfully.",
      id: targetUserId,
      role,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/admin/users/:id (Admin only)
 * Deletes a user account (cascades their watchlist items via foreign key).
 */
export async function deleteUser(req, res, next) {
  try {
    const targetUserId = parsePositiveInt(req.params.id);

    if (!targetUserId) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    if (targetUserId === req.user.id) {
      return res
        .status(400)
        .json({ error: "You cannot delete your own account from here." });
    }

    const [result] = await pool.query("DELETE FROM users WHERE id = ?", [
      targetUserId,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "User not found." });
    }

    res.status(200).json({ message: "User deleted successfully." });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/movies (Admin only)
 * Lists recent watchlist entries across all users with owner info.
 */
export async function getAllWatchlistEntries(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT
         w.id,
         w.title,
         w.release_year,
         w.genre,
         w.watched,
         w.personal_rating,
         w.created_at,
         u.name AS owner_name,
         u.email AS owner_email
       FROM watchlist_items w
       INNER JOIN users u ON w.user_id = u.id
       ORDER BY w.created_at DESC
       LIMIT 50`
    );

    res.status(200).json(rows);
  } catch (error) {
    next(error);
  }
}
