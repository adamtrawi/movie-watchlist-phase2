import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/api";
import { useAuth } from "../context/useAuth";

async function fetchAdminSnapshot() {
  const [statsRes, usersRes, messagesRes, moviesRes] = await Promise.all([
    api.get("/admin/stats"),
    api.get("/admin/users"),
    api.get("/contact"),
    api.get("/admin/movies"),
  ]);

  return {
    stats: statsRes.data,
    users: usersRes.data,
    messages: messagesRes.data,
    allMovies: moviesRes.data,
  };
}

function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [allMovies, setAllMovies] = useState([]);
  const [activeTab, setActiveTab] = useState("users");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  async function loadAdminData() {
    setLoading(true);
    setError("");
    try {
      const snapshot = await fetchAdminSnapshot();
      setStats(snapshot.stats);
      setUsers(snapshot.users);
      setMessages(snapshot.messages);
      setAllMovies(snapshot.allMovies);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load admin dashboard."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const snapshot = await fetchAdminSnapshot();
        if (!cancelled) {
          setStats(snapshot.stats);
          setUsers(snapshot.users);
          setMessages(snapshot.messages);
          setAllMovies(snapshot.allMovies);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Could not load admin dashboard."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRoleToggle(targetUser) {
    const newRole = targetUser.role === "admin" ? "user" : "admin";
    setError("");
    setFeedback("");
    try {
      await api.put(`/admin/users/${targetUser.id}/role`, { role: newRole });
      setFeedback(`Updated ${targetUser.name}'s role to ${newRole}.`);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update user role."));
    }
  }

  async function handleDeleteUser(targetUser) {
    setError("");
    setFeedback("");
    try {
      await api.delete(`/admin/users/${targetUser.id}`);
      setFeedback(`Deleted user "${targetUser.name}".`);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete user."));
    }
  }

  async function handleToggleMessageStatus(msg) {
    const nextStatus = msg.status === "open" ? "resolved" : "open";
    setError("");
    setFeedback("");
    try {
      await api.put(`/contact/${msg.id}`, { status: nextStatus });
      setFeedback(`Marked message #${msg.id} as ${nextStatus}.`);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update message status."));
    }
  }

  async function handleDeleteMessage(msgId) {
    setError("");
    setFeedback("");
    try {
      await api.delete(`/contact/${msgId}`);
      setFeedback(`Deleted contact message #${msgId}.`);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete message."));
    }
  }

  async function handleDeleteMovieEntry(movie) {
    setError("");
    setFeedback("");
    try {
      await api.delete(`/movies/${movie.id}`);
      setFeedback(`Removed "${movie.title}" from ${movie.owner_name}'s watchlist.`);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove movie entry."));
    }
  }

  return (
    <section>
      <h1>Admin Dashboard</h1>
      <p className="muted">
        Role-Based Access Control (RBAC) panel for managing users, contact
        messages, and platform watchlists.
      </p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {feedback && (
        <p className="success" role="status">
          {feedback}
        </p>
      )}

      {loading ? (
        <p className="empty">Loading admin metrics...</p>
      ) : (
        <>
          {stats && (
            <>
              <div className="stats-grid">
                <div className="card stat-card">
                  <span className="stat-label">Total Users</span>
                  <strong className="stat-value">{stats.totalUsers}</strong>
                  <span className="muted">{stats.adminCount} admin(s)</span>
                </div>
                <div className="card stat-card">
                  <span className="stat-label">Saved Movies</span>
                  <strong className="stat-value">
                    {stats.totalWatchlistItems}
                  </strong>
                  <span className="muted">{stats.watchedItems} watched</span>
                </div>
                <div className="card stat-card">
                  <span className="stat-label">Open Messages</span>
                  <strong className="stat-value">{stats.openMessages}</strong>
                  <span className="muted">of {stats.totalMessages} total</span>
                </div>
              </div>

              {stats.topMovies.length > 0 && (
                <div className="card section-block">
                  <h2>Most Watchlisted Movies</h2>
                  <ul className="genre-list">
                    {stats.topMovies.map((item) => (
                      <li key={item.title} className="genre-row">
                        <span>
                          <strong>{item.title}</strong>{" "}
                          {item.release_year && `(${item.release_year})`}
                        </span>
                        <span className="badge badge-watched">
                          {item.saves} {item.saves === 1 ? "save" : "saves"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <div className="tabs">
            <button
              type="button"
              className={activeTab === "users" ? "tab active" : "tab"}
              onClick={() => setActiveTab("users")}
            >
              Users ({users.length})
            </button>
            <button
              type="button"
              className={activeTab === "messages" ? "tab active" : "tab"}
              onClick={() => setActiveTab("messages")}
            >
              Contact Messages ({messages.length})
            </button>
            <button
              type="button"
              className={activeTab === "movies" ? "tab active" : "tab"}
              onClick={() => setActiveTab("movies")}
            >
              All Watchlist Entries ({allMovies.length})
            </button>
          </div>

          {activeTab === "users" && (
            <div className="card table-wrapper">
              <h2>Registered Users</h2>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Movies</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id}>
                        <td>
                          {u.name} {isSelf && <span className="muted">(You)</span>}
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`badge badge-${u.role}`}>{u.role}</span>
                        </td>
                        <td>{u.movie_count}</td>
                        <td>
                          <div className="actions">
                            <button
                              type="button"
                              className="button-small button-secondary"
                              disabled={isSelf}
                              onClick={() => handleRoleToggle(u)}
                            >
                              {u.role === "admin" ? "Set User" : "Make Admin"}
                            </button>
                            <button
                              type="button"
                              className="button-small delete"
                              disabled={isSelf}
                              onClick={() => handleDeleteUser(u)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "messages" && (
            <div className="card table-wrapper">
              <h2>Contact Form Inbox</h2>
              {messages.length === 0 ? (
                <p className="muted">No contact messages yet.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Sender</th>
                      <th>Subject & Message</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {messages.map((msg) => (
                      <tr key={msg.id}>
                        <td>
                          <strong>{msg.name}</strong>
                          <div className="muted">{msg.email}</div>
                        </td>
                        <td>
                          <strong>{msg.subject}</strong>
                          <div>{msg.message}</div>
                        </td>
                        <td>
                          <span
                            className={
                              msg.status === "resolved"
                                ? "badge badge-watched"
                                : "badge badge-unwatched"
                            }
                          >
                            {msg.status}
                          </span>
                        </td>
                        <td>
                          <div className="actions">
                            <button
                              type="button"
                              className="button-small button-secondary"
                              onClick={() => handleToggleMessageStatus(msg)}
                            >
                              {msg.status === "open" ? "Resolve" : "Reopen"}
                            </button>
                            <button
                              type="button"
                              className="button-small delete"
                              onClick={() => handleDeleteMessage(msg.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === "movies" && (
            <div className="card table-wrapper">
              <h2>Recent Watchlist Entries (All Users)</h2>
              {allMovies.length === 0 ? (
                <p className="muted">No watchlist entries found.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Movie</th>
                      <th>Owner</th>
                      <th>Status</th>
                      <th>Rating</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allMovies.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <strong>{m.title}</strong>{" "}
                          {m.release_year && `(${m.release_year})`}
                          <div className="muted">{m.genre}</div>
                        </td>
                        <td>
                          {m.owner_name}
                          <div className="muted">{m.owner_email}</div>
                        </td>
                        <td>
                          <span
                            className={
                              m.watched
                                ? "badge badge-watched"
                                : "badge badge-unwatched"
                            }
                          >
                            {m.watched ? "Watched" : "Unwatched"}
                          </span>
                        </td>
                        <td>
                          {m.personal_rating ? `${m.personal_rating}/10` : "—"}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="button-small delete"
                            onClick={() => handleDeleteMovieEntry(m)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default AdminDashboard;
