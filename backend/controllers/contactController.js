import pool from "../config/db.js";
import { sendContactConfirmation } from "../services/notificationService.js";
import { cleanString, isValidEmail, parsePositiveInt } from "../utils/validators.js";

/**
 * POST /api/contact
 * Saves a contact form message to MySQL and sends a confirmation email.
 * Works for both guests and signed-in users (links user_id when signed in).
 */
export async function submitContactMessage(req, res, next) {
  try {
    const name = cleanString(req.body.name, 100);
    const email = cleanString(req.body.email, 150).toLowerCase();
    const subject = cleanString(req.body.subject, 150) || "General Inquiry";
    const message = cleanString(req.body.message, 2000);

    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ error: "Name, email, and message are required." });
    }

    if (!isValidEmail(email)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid email address." });
    }

    const userId = req.user ? req.user.id : null;

    const [result] = await pool.query(
      `INSERT INTO contact_messages (user_id, name, email, subject, message)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, name, email, subject, message]
    );

    const emailNotification = await sendContactConfirmation({
      name,
      email,
      subject,
    });

    res.status(201).json({
      message: "Thank you! Your message has been saved.",
      id: result.insertId,
      notification: emailNotification,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/contact (Admin only)
 * Lists all contact messages sorted newest first.
 */
export async function getAllContactMessages(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT cm.*, u.name AS account_name
       FROM contact_messages cm
       LEFT JOIN users u ON cm.user_id = u.id
       ORDER BY cm.created_at DESC`
    );
    res.status(200).json(rows);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/contact/:id (Admin only)
 * Updates a contact message's status ('open' or 'resolved').
 */
export async function updateContactStatus(req, res, next) {
  try {
    const messageId = parsePositiveInt(req.params.id);
    const status = cleanString(req.body.status, 20).toLowerCase();

    if (!messageId) {
      return res.status(400).json({ error: "Invalid message ID." });
    }

    if (status !== "open" && status !== "resolved") {
      return res
        .status(400)
        .json({ error: "Status must be 'open' or 'resolved'." });
    }

    const [result] = await pool.query(
      "UPDATE contact_messages SET status = ? WHERE id = ?",
      [status, messageId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Message not found." });
    }

    res.status(200).json({ id: messageId, status });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/contact/:id (Admin only)
 * Deletes a contact message by ID.
 */
export async function deleteContactMessage(req, res, next) {
  try {
    const messageId = parsePositiveInt(req.params.id);
    if (!messageId) {
      return res.status(400).json({ error: "Invalid message ID." });
    }

    const [result] = await pool.query(
      "DELETE FROM contact_messages WHERE id = ?",
      [messageId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Message not found." });
    }

    res.status(200).json({ message: "Contact message deleted." });
  } catch (error) {
    next(error);
  }
}
