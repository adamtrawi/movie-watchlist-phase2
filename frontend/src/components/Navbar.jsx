import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <nav className="navbar">
      <Link className="logo" to="/">
        MovieList
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/features">Features</Link>
        <Link to="/about">About</Link>
        <Link to="/contact">Contact</Link>

        {isAuthenticated ? (
          <>
            <Link to="/watchlist">My Watchlist</Link>
            <Link to="/dashboard">Dashboard</Link>
            {isAdmin && <Link to="/admin">Admin</Link>}
            <span className="nav-user">
              {user.name}{" "}
              <span className={`badge badge-${user.role}`}>{user.role}</span>
            </span>
            <button
              type="button"
              className="nav-logout-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link className="nav-signup-link" to="/signup">
              Sign Up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
