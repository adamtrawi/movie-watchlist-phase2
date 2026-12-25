import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/api";
import { useAuth } from "../context/useAuth";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await login(email.trim(), password);
      if (data.user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/watchlist");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Login failed. Please check your credentials."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h1>Log In</h1>
      <p>Sign in to access your synced watchlist and dashboard.</p>

      <form className="card form" onSubmit={handleSubmit}>
        <label htmlFor="login-email">Email</label>
        <input
          id="login-email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={submitting}
          required
        />

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={submitting}
          required
        />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Logging in..." : "Log In"}
        </button>

        <p className="form-footer-note">
          Do not have an account yet? <Link to="/signup">Create one here</Link>.
        </p>
      </form>

      <div className="card demo-box">
        <h2>Demo Accounts (after running seed script)</h2>
        <p>
          <strong>Admin:</strong> <code>admin@movielist.app</code> /{" "}
          <code>Admin123!</code>
        </p>
        <p>
          <strong>User:</strong> <code>user@movielist.app</code> /{" "}
          <code>User123!</code>
        </p>
      </div>
    </section>
  );
}

export default Login;
