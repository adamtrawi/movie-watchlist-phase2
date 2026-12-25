import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import movieRoutes from "./routes/movieRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Allow requests from local dev and GitHub Pages frontend
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (curl, Postman, health checks)
      // or allow all origins when FRONTEND_URL is not restricted
      if (
        !origin ||
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error("Blocked by CORS policy."));
    },
    credentials: true,
  })
);

app.use(express.json());

// Health check endpoint (useful for Render / Railway deployment checks)
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(503).json({
      status: "degraded",
      database: "disconnected",
      error: error.message,
    });
  }
});

// Mount API route modules
app.use("/api/auth", authRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/admin", adminRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start HTTP server unless imported by an automated test
if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`MovieList API running on http://localhost:${PORT}`);
  });
}

export default app;
