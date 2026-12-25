/**
 * Handles unknown API routes with a clean JSON 404 response.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler.
 * Maps common JSON and MySQL errors to clear HTTP status codes.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }

  // MySQL duplicate unique key violation
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "This record already exists." });
  }

  // MySQL database connection issues
  if (err.code === "ECONNREFUSED" || err.code === "PROTOCOL_CONNECTION_LOST") {
    console.error("Database connection error:", err.message);
    return res.status(503).json({
      error: "Database is currently unavailable. Please check your MySQL server.",
    });
  }

  console.error("Server error:", err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: err.message || "Internal server error.",
  });
}
