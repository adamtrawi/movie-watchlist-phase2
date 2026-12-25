import express from "express";
import {
  searchOmdbMovies,
  getOmdbMovieDetails,
  getMyWatchlist,
  getUserStats,
  addWatchlistMovie,
  updateWatchlistMovie,
  deleteWatchlistMovie,
} from "../controllers/movieController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

// All watchlist routes require an authenticated user
router.use(requireAuth);

// OMDb search proxy & User Dashboard statistics
router.get("/search", searchOmdbMovies);
router.get("/omdb/:imdbID", getOmdbMovieDetails);
router.get("/stats", getUserStats);

// Watchlist CRUD endpoints
router.get("/", getMyWatchlist);
router.post("/", addWatchlistMovie);
router.put("/:id", updateWatchlistMovie);
router.delete("/:id", deleteWatchlistMovie);

export default router;
