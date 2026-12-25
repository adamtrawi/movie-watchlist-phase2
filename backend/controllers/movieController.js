import pool from "../config/db.js";
import {
  cleanString,
  parsePositiveInt,
  validatePersonalRating,
} from "../utils/validators.js";

function getOmdbApiKey() {
  return process.env.OMDB_API_KEY || "2b5d834e";
}

/**
 * GET /api/movies/search?q=<title>
 * Proxies movie searches to OMDb so the API key stays on the server.
 */
export async function searchOmdbMovies(req, res, next) {
  try {
    const query = cleanString(req.query.q, 120);
    if (!query) {
      return res.status(400).json({ error: "Please enter a movie title." });
    }

    const url = `https://www.omdbapi.com/?apikey=${getOmdbApiKey()}&s=${encodeURIComponent(
      query
    )}&type=movie`;
    const response = await fetch(url);
    if (!response.ok) {
      return res
        .status(502)
        .json({ error: "Could not connect to the movie service." });
    }

    const data = await response.json();
    if (data.Response === "False") {
      return res.status(404).json({ error: data.Error || "No movies found." });
    }

    res.status(200).json({ results: (data.Search || []).slice(0, 5) });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/movies/omdb/:imdbID
 * Fetches full details for one OMDb movie by IMDb ID.
 */
export async function getOmdbMovieDetails(req, res, next) {
  try {
    const imdbID = cleanString(req.params.imdbID, 30);
    if (!imdbID) {
      return res.status(400).json({ error: "IMDb ID is required." });
    }

    const url = `https://www.omdbapi.com/?apikey=${getOmdbApiKey()}&i=${encodeURIComponent(
      imdbID
    )}`;
    const response = await fetch(url);
    if (!response.ok) {
      return res
        .status(502)
        .json({ error: "Could not connect to the movie service." });
    }

    const data = await response.json();
    if (data.Response === "False") {
      return res.status(404).json({ error: data.Error || "Movie not found." });
    }

    res.status(200).json({ movie: data });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/movies
 * READ: Returns all watchlist movies for the logged-in user.
 * Supports optional ?filter=watched|unwatched and ?search=<text>.
 */
export async function getMyWatchlist(req, res, next) {
  try {
    const filter = cleanString(req.query.filter, 20).toLowerCase();
    const search = cleanString(req.query.search, 120);

    let sql = "SELECT * FROM watchlist_items WHERE user_id = ?";
    const params = [req.user.id];

    if (filter === "watched") {
      sql += " AND watched = TRUE";
    } else if (filter === "unwatched") {
      sql += " AND watched = FALSE";
    }

    if (search) {
      sql += " AND (title LIKE ? OR genre LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += " ORDER BY created_at DESC";

    const [rows] = await pool.query(sql, params);
    res.status(200).json(rows);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/movies/stats
 * Returns personal statistics for the User Dashboard.
 */
export async function getUserStats(req, res, next) {
  try {
    const [summaryRows] = await pool.query(
      `SELECT
         COUNT(*) AS totalMovies,
         SUM(CASE WHEN watched = TRUE THEN 1 ELSE 0 END) AS watchedCount,
         SUM(CASE WHEN watched = FALSE THEN 1 ELSE 0 END) AS unwatchedCount,
         ROUND(AVG(personal_rating), 1) AS averageRating
       FROM watchlist_items
       WHERE user_id = ?`,
      [req.user.id]
    );

    const [recentMovies] = await pool.query(
      `SELECT id, title, release_year, genre, watched, personal_rating, created_at
       FROM watchlist_items
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 5`,
      [req.user.id]
    );

    const [genreRows] = await pool.query(
      "SELECT genre FROM watchlist_items WHERE user_id = ?",
      [req.user.id]
    );

    // Split comma-separated genres (e.g. "Mystery, Thriller") into counts
    const genreCounts = {};
    for (const row of genreRows) {
      const parts = (row.genre || "General")
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);
      for (const g of parts) {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      }
    }

    const topGenres = Object.entries(genreCounts)
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const summary = summaryRows[0];
    const totalMovies = Number(summary.totalMovies) || 0;
    const watchedCount = Number(summary.watchedCount) || 0;
    const unwatchedCount = Number(summary.unwatchedCount) || 0;
    const completionRate =
      totalMovies > 0 ? Math.round((watchedCount / totalMovies) * 100) : 0;

    res.status(200).json({
      totalMovies,
      watchedCount,
      unwatchedCount,
      completionRate,
      averageRating: summary.averageRating ? Number(summary.averageRating) : null,
      topGenres,
      recentMovies,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/movies
 * CREATE: Adds a movie to the logged-in user's watchlist.
 */
export async function addWatchlistMovie(req, res, next) {
  try {
    const title = cleanString(req.body.title, 200);
    const imdbId = cleanString(req.body.imdb_id, 30) || null;
    const releaseYear = cleanString(req.body.release_year, 10) || null;
    const genre = cleanString(req.body.genre, 150) || "General";
    const posterUrl = cleanString(req.body.poster_url, 500) || null;
    const imdbRating = cleanString(req.body.imdb_rating, 10) || "N/A";
    const notes = cleanString(req.body.notes, 1000) || null;
    const watched = Boolean(req.body.watched);

    if (!title) {
      return res.status(400).json({ error: "Movie title is required." });
    }

    const ratingCheck = validatePersonalRating(req.body.personal_rating);
    if (!ratingCheck.valid) {
      return res.status(400).json({ error: ratingCheck.error });
    }

    // Prevent duplicate OMDb movie for the same user
    if (imdbId) {
      const [existing] = await pool.query(
        "SELECT id FROM watchlist_items WHERE user_id = ? AND imdb_id = ?",
        [req.user.id, imdbId]
      );
      if (existing.length > 0) {
        return res
          .status(409)
          .json({ error: "This movie is already in your watchlist." });
      }
    }

    const [result] = await pool.query(
      `INSERT INTO watchlist_items
        (user_id, imdb_id, title, release_year, genre, poster_url, imdb_rating, personal_rating, notes, watched)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        imdbId,
        title,
        releaseYear,
        genre,
        posterUrl,
        imdbRating,
        ratingCheck.value,
        notes,
        watched,
      ]
    );

    const [createdRows] = await pool.query(
      "SELECT * FROM watchlist_items WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json(createdRows[0]);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/movies/:id
 * UPDATE: Edits a watchlist movie (watched status, rating, notes, or metadata).
 */
export async function updateWatchlistMovie(req, res, next) {
  try {
    const movieId = parsePositiveInt(req.params.id);
    if (!movieId) {
      return res.status(400).json({ error: "Invalid movie ID." });
    }

    const [existingRows] = await pool.query(
      "SELECT * FROM watchlist_items WHERE id = ?",
      [movieId]
    );
    const existing = existingRows[0];

    if (!existing) {
      return res.status(404).json({ error: "Movie not found." });
    }

    // Only the owner or an admin can update this movie
    if (existing.user_id !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "You do not have permission to edit this movie." });
    }

    const title =
      req.body.title !== undefined
        ? cleanString(req.body.title, 200)
        : existing.title;
    if (!title) {
      return res.status(400).json({ error: "Movie title cannot be empty." });
    }

    const releaseYear =
      req.body.release_year !== undefined
        ? cleanString(req.body.release_year, 10) || null
        : existing.release_year;
    const genre =
      req.body.genre !== undefined
        ? cleanString(req.body.genre, 150) || "General"
        : existing.genre;
    const notes =
      req.body.notes !== undefined
        ? cleanString(req.body.notes, 1000) || null
        : existing.notes;
    const watched =
      req.body.watched !== undefined
        ? Boolean(req.body.watched)
        : Boolean(existing.watched);

    let personalRating = existing.personal_rating;
    if (req.body.personal_rating !== undefined) {
      const ratingCheck = validatePersonalRating(req.body.personal_rating);
      if (!ratingCheck.valid) {
        return res.status(400).json({ error: ratingCheck.error });
      }
      personalRating = ratingCheck.value;
    }

    await pool.query(
      `UPDATE watchlist_items
       SET title = ?, release_year = ?, genre = ?, personal_rating = ?, notes = ?, watched = ?
       WHERE id = ?`,
      [title, releaseYear, genre, personalRating, notes, watched, movieId]
    );

    const [updatedRows] = await pool.query(
      "SELECT * FROM watchlist_items WHERE id = ?",
      [movieId]
    );

    res.status(200).json(updatedRows[0]);
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/movies/:id
 * DELETE: Removes a movie from the watchlist (owner or admin only).
 */
export async function deleteWatchlistMovie(req, res, next) {
  try {
    const movieId = parsePositiveInt(req.params.id);
    if (!movieId) {
      return res.status(400).json({ error: "Invalid movie ID." });
    }

    const [existingRows] = await pool.query(
      "SELECT id, user_id FROM watchlist_items WHERE id = ?",
      [movieId]
    );
    const existing = existingRows[0];

    if (!existing) {
      return res.status(404).json({ error: "Movie not found." });
    }

    if (existing.user_id !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "You do not have permission to delete this movie." });
    }

    await pool.query("DELETE FROM watchlist_items WHERE id = ?", [movieId]);
    res.status(200).json({ message: "Movie deleted from watchlist." });
  } catch (error) {
    next(error);
  }
}
