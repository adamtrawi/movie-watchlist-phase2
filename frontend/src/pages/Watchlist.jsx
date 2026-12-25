import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/api";

function Watchlist() {
  const [movies, setMovies] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");
  const [feedback, setFeedback] = useState("");

  // Add mode: "omdb" or "manual"
  const [addMode, setAddMode] = useState("omdb");

  // OMDb search state
  const [searchTitle, setSearchTitle] = useState("");
  const [omdbResults, setOmdbResults] = useState([]);
  const [omdbIndex, setOmdbIndex] = useState(0);
  const [previewMovie, setPreviewMovie] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  // Manual movie add state
  const [manualTitle, setManualTitle] = useState("");
  const [manualYear, setManualYear] = useState("");
  const [manualGenre, setManualGenre] = useState("");
  const [manualRating, setManualRating] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [manualWatched, setManualWatched] = useState(false);
  const [savingManual, setSavingManual] = useState(false);

  // Filter & live search
  const [filter, setFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    release_year: "",
    genre: "",
    personal_rating: "",
    notes: "",
    watched: false,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadWatchlist() {
      try {
        const { data } = await api.get("/movies");
        if (!cancelled) {
          setMovies(data);
        }
      } catch (err) {
        if (!cancelled) {
          setListError(getErrorMessage(err, "Could not load your watchlist."));
        }
      } finally {
        if (!cancelled) {
          setLoadingList(false);
        }
      }
    }

    loadWatchlist();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadOmdbDetails(imdbID) {
    setSearching(true);
    setSearchError("");
    try {
      const { data } = await api.get(`/movies/omdb/${imdbID}`);
      setPreviewMovie(data.movie);
    } catch (err) {
      setSearchError(getErrorMessage(err, "Could not load movie details."));
    } finally {
      setSearching(false);
    }
  }

  async function handleOmdbSearch(e) {
    e.preventDefault();
    setSearchError("");
    setPreviewMovie(null);
    setOmdbResults([]);
    setOmdbIndex(0);

    if (!searchTitle.trim()) {
      setSearchError("Please enter a movie title.");
      return;
    }

    setSearching(true);
    try {
      const { data } = await api.get("/movies/search", {
        params: { q: searchTitle.trim() },
      });
      const topFive = data.results || [];
      if (topFive.length === 0) {
        setSearchError("No movies found.");
        return;
      }
      setOmdbResults(topFive);
      await loadOmdbDetails(topFive[0].imdbID);
    } catch (err) {
      setSearchError(getErrorMessage(err, "Could not search movies."));
    } finally {
      setSearching(false);
    }
  }

  function showNextOmdb() {
    const nextIndex = omdbIndex + 1;
    if (nextIndex >= omdbResults.length) {
      setPreviewMovie(null);
      setSearchError("No more matches. Try a more specific title.");
      return;
    }
    setOmdbIndex(nextIndex);
    loadOmdbDetails(omdbResults[nextIndex].imdbID);
  }

  function cancelOmdbSearch() {
    setPreviewMovie(null);
    setOmdbResults([]);
    setOmdbIndex(0);
    setSearchTitle("");
    setSearchError("");
  }

  async function handleAddPreviewMovie() {
    if (!previewMovie) return;
    setSearchError("");
    setFeedback("");
    setSearching(true);

    try {
      const { data } = await api.post("/movies", {
        imdb_id: previewMovie.imdbID,
        title: previewMovie.Title,
        release_year: previewMovie.Year,
        genre: previewMovie.Genre,
        poster_url: previewMovie.Poster !== "N/A" ? previewMovie.Poster : null,
        imdb_rating: previewMovie.imdbRating || "N/A",
        watched: false,
      });

      setMovies((prev) => [data, ...prev]);
      setFeedback(`Added "${data.title}" to your watchlist.`);
      cancelOmdbSearch();
    } catch (err) {
      setSearchError(getErrorMessage(err, "Could not add movie."));
    } finally {
      setSearching(false);
    }
  }

  async function handleManualAdd(e) {
    e.preventDefault();
    setSearchError("");
    setFeedback("");

    if (!manualTitle.trim()) {
      setSearchError("Movie title is required.");
      return;
    }

    setSavingManual(true);
    try {
      const { data } = await api.post("/movies", {
        title: manualTitle.trim(),
        release_year: manualYear.trim() || null,
        genre: manualGenre.trim() || "General",
        personal_rating: manualRating === "" ? null : Number(manualRating),
        notes: manualNotes.trim() || null,
        watched: manualWatched,
      });

      setMovies((prev) => [data, ...prev]);
      setFeedback(`Added "${data.title}" to your watchlist.`);
      setManualTitle("");
      setManualYear("");
      setManualGenre("");
      setManualRating("");
      setManualNotes("");
      setManualWatched(false);
    } catch (err) {
      setSearchError(getErrorMessage(err, "Could not add movie."));
    } finally {
      setSavingManual(false);
    }
  }

  async function handleToggleWatched(movie) {
    setListError("");
    try {
      const { data } = await api.put(`/movies/${movie.id}`, {
        watched: !movie.watched,
      });
      setMovies((prev) => prev.map((m) => (m.id === movie.id ? data : m)));
    } catch (err) {
      setListError(getErrorMessage(err, "Could not update movie status."));
    }
  }

  function startEditing(movie) {
    setEditingId(movie.id);
    setEditForm({
      title: movie.title || "",
      release_year: movie.release_year || "",
      genre: movie.genre || "",
      personal_rating:
        movie.personal_rating === null || movie.personal_rating === undefined
          ? ""
          : String(movie.personal_rating),
      notes: movie.notes || "",
      watched: Boolean(movie.watched),
    });
  }

  function cancelEditing() {
    setEditingId(null);
  }

  async function handleSaveEdit(e, movieId) {
    e.preventDefault();
    setListError("");
    setFeedback("");
    setSavingEdit(true);

    try {
      const { data } = await api.put(`/movies/${movieId}`, {
        title: editForm.title.trim(),
        release_year: editForm.release_year.trim() || null,
        genre: editForm.genre.trim() || "General",
        personal_rating:
          editForm.personal_rating === ""
            ? null
            : Number(editForm.personal_rating),
        notes: editForm.notes.trim() || null,
        watched: editForm.watched,
      });

      setMovies((prev) => prev.map((m) => (m.id === movieId ? data : m)));
      setEditingId(null);
      setFeedback(`Updated "${data.title}".`);
    } catch (err) {
      setListError(getErrorMessage(err, "Could not update movie."));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(movie) {
    setListError("");
    setFeedback("");
    try {
      await api.delete(`/movies/${movie.id}`);
      setMovies((prev) => prev.filter((m) => m.id !== movie.id));
      setFeedback(`Deleted "${movie.title}" from your watchlist.`);
    } catch (err) {
      setListError(getErrorMessage(err, "Could not delete movie."));
    }
  }

  const displayedMovies = movies.filter((movie) => {
    if (filter === "Watched" && !movie.watched) return false;
    if (filter === "Unwatched" && movie.watched) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const inTitle = (movie.title || "").toLowerCase().includes(q);
      const inGenre = (movie.genre || "").toLowerCase().includes(q);
      if (!inTitle && !inGenre) return false;
    }

    return true;
  });

  const watchedCount = movies.filter((m) => m.watched).length;

  return (
    <section>
      <h1>My Watchlist</h1>
      <p>
        Total movies: <strong>{movies.length}</strong> | Watched:{" "}
        <strong>{watchedCount}</strong> | Unwatched:{" "}
        <strong>{movies.length - watchedCount}</strong>
      </p>

      <div className="tabs">
        <button
          type="button"
          className={addMode === "omdb" ? "tab active" : "tab"}
          onClick={() => {
            setAddMode("omdb");
            setSearchError("");
          }}
        >
          Search via OMDb
        </button>
        <button
          type="button"
          className={addMode === "manual" ? "tab active" : "tab"}
          onClick={() => {
            setAddMode("manual");
            setSearchError("");
          }}
        >
          Add Movie Manually
        </button>
      </div>

      {addMode === "omdb" ? (
        <>
          <form className="card form" onSubmit={handleOmdbSearch}>
            <h2>Find a Movie (OMDb)</h2>
            <label htmlFor="omdb-title">Movie title</label>
            <input
              id="omdb-title"
              type="text"
              placeholder="For example: Rear Window"
              value={searchTitle}
              onChange={(e) => setSearchTitle(e.target.value)}
              disabled={searching}
              required
            />

            <button type="submit" disabled={searching}>
              {searching ? "Searching..." : "Find Movie"}
            </button>

            {searchError && (
              <p className="error" role="alert">
                {searchError}
              </p>
            )}
          </form>

          {previewMovie && (
            <div className="card movie-preview">
              <h2>Is this the movie you want?</h2>
              {previewMovie.Poster && previewMovie.Poster !== "N/A" && (
                <img
                  className="movie-poster"
                  src={previewMovie.Poster}
                  alt={`${previewMovie.Title} poster`}
                />
              )}
              <h3>
                {previewMovie.Title} ({previewMovie.Year})
              </h3>
              <p>{previewMovie.Genre}</p>
              <p>
                IMDb rating:{" "}
                {previewMovie.imdbRating === "N/A"
                  ? "Not available"
                  : `${previewMovie.imdbRating}/10`}
              </p>

              <div className="actions">
                <button
                  type="button"
                  onClick={handleAddPreviewMovie}
                  disabled={searching}
                >
                  Yes, add to Watchlist
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={showNextOmdb}
                  disabled={searching}
                >
                  No, show another
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={cancelOmdbSearch}
                  disabled={searching}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <form className="card form" onSubmit={handleManualAdd}>
          <h2>Add a Custom Movie</h2>

          <label htmlFor="manual-title">Title</label>
          <input
            id="manual-title"
            type="text"
            placeholder="e.g., Dune: Part Two"
            value={manualTitle}
            onChange={(e) => setManualTitle(e.target.value)}
            disabled={savingManual}
            required
          />

          <div className="form-row">
            <div>
              <label htmlFor="manual-year">Release Year</label>
              <input
                id="manual-year"
                type="text"
                placeholder="2024"
                value={manualYear}
                onChange={(e) => setManualYear(e.target.value)}
                disabled={savingManual}
              />
            </div>

            <div>
              <label htmlFor="manual-rating">Personal Rating (1–10)</label>
              <input
                id="manual-rating"
                type="number"
                min="1"
                max="10"
                placeholder="Optional"
                value={manualRating}
                onChange={(e) => setManualRating(e.target.value)}
                disabled={savingManual}
              />
            </div>
          </div>

          <label htmlFor="manual-genre">Genre</label>
          <input
            id="manual-genre"
            type="text"
            placeholder="e.g., Sci-Fi, Adventure"
            value={manualGenre}
            onChange={(e) => setManualGenre(e.target.value)}
            disabled={savingManual}
          />

          <label htmlFor="manual-notes">Personal Notes</label>
          <textarea
            id="manual-notes"
            rows="3"
            placeholder="Why do you want to watch this or what did you think?"
            value={manualNotes}
            onChange={(e) => setManualNotes(e.target.value)}
            disabled={savingManual}
          />

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={manualWatched}
              onChange={(e) => setManualWatched(e.target.checked)}
              disabled={savingManual}
            />
            Already watched
          </label>

          {searchError && (
            <p className="error" role="alert">
              {searchError}
            </p>
          )}

          <button type="submit" disabled={savingManual}>
            {savingManual ? "Saving..." : "Add to Watchlist"}
          </button>
        </form>
      )}

      {feedback && (
        <p className="success" role="status">
          {feedback}
        </p>
      )}
      {listError && (
        <p className="error" role="alert">
          {listError}
        </p>
      )}

      <div className="filter-bar">
        <div className="filter-item">
          <label htmlFor="watchlist-filter">Filter by status</label>
          <select
            id="watchlist-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="Watched">Watched</option>
            <option value="Unwatched">Unwatched</option>
          </select>
        </div>

        <div className="filter-item filter-search">
          <label htmlFor="watchlist-search">Search your watchlist</label>
          <input
            id="watchlist-search"
            type="text"
            placeholder="Filter by title or genre..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {loadingList ? (
        <p className="empty">Loading your movies...</p>
      ) : displayedMovies.length === 0 ? (
        <p className="empty">No movies to display. Add your first movie above!</p>
      ) : (
        <div className="grid">
          {displayedMovies.map((movie) => (
            <div className="card movie-card" key={movie.id}>
              {editingId === movie.id ? (
                <form
                  className="inline-edit-form"
                  onSubmit={(e) => handleSaveEdit(e, movie.id)}
                >
                  <h3>Edit Movie</h3>

                  <label htmlFor={`edit-title-${movie.id}`}>Title</label>
                  <input
                    id={`edit-title-${movie.id}`}
                    type="text"
                    value={editForm.title}
                    onChange={(e) =>
                      setEditForm({ ...editForm, title: e.target.value })
                    }
                    required
                  />

                  <label htmlFor={`edit-year-${movie.id}`}>Year</label>
                  <input
                    id={`edit-year-${movie.id}`}
                    type="text"
                    value={editForm.release_year}
                    onChange={(e) =>
                      setEditForm({ ...editForm, release_year: e.target.value })
                    }
                  />

                  <label htmlFor={`edit-genre-${movie.id}`}>Genre</label>
                  <input
                    id={`edit-genre-${movie.id}`}
                    type="text"
                    value={editForm.genre}
                    onChange={(e) =>
                      setEditForm({ ...editForm, genre: e.target.value })
                    }
                  />

                  <label htmlFor={`edit-rating-${movie.id}`}>
                    Personal Rating (1–10)
                  </label>
                  <input
                    id={`edit-rating-${movie.id}`}
                    type="number"
                    min="1"
                    max="10"
                    placeholder="Leave blank to clear"
                    value={editForm.personal_rating}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        personal_rating: e.target.value,
                      })
                    }
                  />

                  <label htmlFor={`edit-notes-${movie.id}`}>Notes</label>
                  <textarea
                    id={`edit-notes-${movie.id}`}
                    rows="3"
                    value={editForm.notes}
                    onChange={(e) =>
                      setEditForm({ ...editForm, notes: e.target.value })
                    }
                  />

                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={editForm.watched}
                      onChange={(e) =>
                        setEditForm({ ...editForm, watched: e.target.checked })
                      }
                    />
                    Watched
                  </label>

                  <div className="actions">
                    <button type="submit" disabled={savingEdit}>
                      {savingEdit ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={cancelEditing}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {movie.poster_url && movie.poster_url !== "N/A" && (
                    <img
                      className="movie-poster"
                      src={movie.poster_url}
                      alt={`${movie.title} poster`}
                    />
                  )}

                  <div className="card-header-row">
                    <h2>
                      {movie.title}{" "}
                      {movie.release_year && `(${movie.release_year})`}
                    </h2>
                    <span
                      className={
                        movie.watched
                          ? "badge badge-watched"
                          : "badge badge-unwatched"
                      }
                    >
                      {movie.watched ? "Watched" : "Unwatched"}
                    </span>
                  </div>

                  <p className="muted">{movie.genre}</p>

                  <p className="movie-meta">
                    <strong>IMDb:</strong>{" "}
                    {movie.imdb_rating && movie.imdb_rating !== "N/A"
                      ? `${movie.imdb_rating}/10`
                      : "N/A"}{" "}
                    | <strong>My Rating:</strong>{" "}
                    {movie.personal_rating
                      ? `${movie.personal_rating}/10`
                      : "Not rated"}
                  </p>

                  {movie.notes && (
                    <p className="movie-notes">
                      <em>&ldquo;{movie.notes}&rdquo;</em>
                    </p>
                  )}

                  <div className="actions">
                    <button
                      type="button"
                      onClick={() => handleToggleWatched(movie)}
                    >
                      {movie.watched ? "Mark Unwatched" : "Mark Watched"}
                    </button>

                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => startEditing(movie)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete"
                      onClick={() => handleDelete(movie)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Watchlist;
