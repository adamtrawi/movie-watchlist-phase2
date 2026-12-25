import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api/api";
import { useAuth } from "../context/useAuth";

function UserDashboard() {
  const { user, updateUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Profile form state
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    async function loadStats() {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/movies/stats");
        setStats(data);
      } catch (err) {
        setError(getErrorMessage(err, "Could not load dashboard statistics."));
      } finally {
        setLoading(false);
      }
    }

    loadStats();
  }, []);

  async function handleProfileUpdate(e) {
    e.preventDefault();
    setProfileError("");
    setProfileMessage("");
    setSavingProfile(true);

    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
      };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const { data } = await api.put("/auth/profile", payload);
      updateUser(data.user);
      setProfileMessage(data.message);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setProfileError(getErrorMessage(err, "Could not update profile."));
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1>Welcome, {user?.name}</h1>
          <p className="muted">
            Your personal MovieList summary and account settings.
          </p>
        </div>
        <Link className="button" to="/watchlist">
          Go to My Watchlist
        </Link>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="empty">Loading your dashboard...</p>
      ) : (
        stats && (
          <>
            <div className="stats-grid">
              <div className="card stat-card">
                <span className="stat-label">Total Movies</span>
                <strong className="stat-value">{stats.totalMovies}</strong>
              </div>
              <div className="card stat-card">
                <span className="stat-label">Watched</span>
                <strong className="stat-value">{stats.watchedCount}</strong>
              </div>
              <div className="card stat-card">
                <span className="stat-label">To Watch</span>
                <strong className="stat-value">{stats.unwatchedCount}</strong>
              </div>
              <div className="card stat-card">
                <span className="stat-label">Avg My Rating</span>
                <strong className="stat-value">
                  {stats.averageRating ? `${stats.averageRating}/10` : "—"}
                </strong>
              </div>
            </div>

            <div className="card section-block">
              <h2>Watchlist Completion: {stats.completionRate}%</h2>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${stats.completionRate}%` }}
                />
              </div>
            </div>

            <div className="dashboard-two-col">
              <div className="card">
                <h2>Top Genres</h2>
                {stats.topGenres.length === 0 ? (
                  <p className="muted">Add movies to see your genre breakdown.</p>
                ) : (
                  <ul className="genre-list">
                    {stats.topGenres.map((item) => (
                      <li key={item.genre} className="genre-row">
                        <span>{item.genre}</span>
                        <span className="badge badge-user">
                          {item.count} {item.count === 1 ? "movie" : "movies"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="card">
                <h2>Recently Added</h2>
                {stats.recentMovies.length === 0 ? (
                  <p className="muted">No movies added yet.</p>
                ) : (
                  <ul className="genre-list">
                    {stats.recentMovies.map((movie) => (
                      <li key={movie.id} className="genre-row">
                        <span>
                          <strong>{movie.title}</strong>{" "}
                          {movie.release_year && `(${movie.release_year})`}
                        </span>
                        <span
                          className={
                            movie.watched
                              ? "badge badge-watched"
                              : "badge badge-unwatched"
                          }
                        >
                          {movie.watched ? "Watched" : "Unwatched"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )
      )}

      <form className="card form" onSubmit={handleProfileUpdate}>
        <h2>Account Settings</h2>

        <label htmlFor="profile-name">Full Name</label>
        <input
          id="profile-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={savingProfile}
          required
        />

        <label htmlFor="profile-email">Email</label>
        <input id="profile-email" type="email" value={user?.email || ""} disabled />

        <label htmlFor="profile-phone">Phone Number (optional)</label>
        <input
          id="profile-phone"
          type="tel"
          placeholder="+961 70 123 456"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          disabled={savingProfile}
        />

        <label htmlFor="profile-current-pw">
          Current Password <span className="muted">(only if changing password)</span>
        </label>
        <input
          id="profile-current-pw"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          disabled={savingProfile}
        />

        <label htmlFor="profile-new-pw">
          New Password <span className="muted">(optional, min 6 chars)</span>
        </label>
        <input
          id="profile-new-pw"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          disabled={savingProfile}
        />

        {profileError && (
          <p className="error" role="alert">
            {profileError}
          </p>
        )}
        {profileMessage && (
          <p className="success" role="status">
            {profileMessage}
          </p>
        )}

        <button type="submit" disabled={savingProfile}>
          {savingProfile ? "Saving..." : "Update Profile"}
        </button>
      </form>
    </section>
  );
}

export default UserDashboard;
