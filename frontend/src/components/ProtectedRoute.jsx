import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

/**
 * Protects private routes and enforces Role-Based Access Control (RBAC).
 */
function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <section className="card">
        <p>Checking session...</p>
      </section>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <section className="card">
        <h1>Access Denied</h1>
        <p className="error">
          This page is restricted to administrators only (RBAC protected).
        </p>
        <Link className="button" to="/dashboard">
          Back to My Dashboard
        </Link>
      </section>
    );
  }

  return children;
}

export default ProtectedRoute;
