import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Home() {
  const { isAuthenticated, isAdmin, user } = useAuth();

  return (
    <section>
      <div className="hero">
        <p className="subtitle">FULL-STACK MOVIE WATCHLIST</p>
        <h1>Your next movie starts here.</h1>
        <p>
          Search movies via OMDb, save personal ratings and notes to your MySQL
          account, and track your watching progress from any device.
        </p>

        {isAuthenticated ? (
          <div className="hero-actions">
            <Link className="button" to="/watchlist">
              Open My Watchlist
            </Link>
            <Link className="button button-secondary" to="/dashboard">
              View Dashboard ({user.name})
            </Link>
            {isAdmin && (
              <Link className="button button-dark" to="/admin">
                Admin Panel
              </Link>
            )}
          </div>
        ) : (
          <div className="hero-actions">
            <Link className="button" to="/signup">
              Create Free Account
            </Link>
            <Link className="button button-secondary" to="/login">
              Log In
            </Link>
          </div>
        )}
      </div>

      <div className="grid home-highlights">
        <div className="card">
          <h2>Cloud Synced Watchlist</h2>
          <p>
            Every movie you add is stored in a relational MySQL database tied to
            your personal account.
          </p>
        </div>

        <div className="card">
          <h2>Ratings & Personal Notes</h2>
          <p>
            Rate movies from 1 to 10, write personal reviews, and filter by
            watched or unwatched status.
          </p>
        </div>

        <div className="card">
          <h2>Role-Based Dashboards</h2>
          <p>
            Track genre stats on your User Dashboard, while Administrators manage
            users, messages, and platform activity.
          </p>
        </div>
      </div>
    </section>
  );
}

export default Home;
