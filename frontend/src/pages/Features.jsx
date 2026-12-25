function Features() {
  return (
    <section>
      <h1>Features</h1>
      <p>Everything built into MovieList Phase 2.</p>

      <div className="grid">
        <div className="card">
          <h2>OMDb Search & Manual Entry</h2>
          <p>
            Search thousands of movies through our secure backend OMDb proxy, or
            add custom titles manually.
          </p>
        </div>

        <div className="card">
          <h2>Full MySQL CRUD</h2>
          <p>
            Create, view, edit (status, personal rating 1–10, notes, genre), and
            delete movies with instant database persistence.
          </p>
        </div>

        <div className="card">
          <h2>User Authentication & RBAC</h2>
          <p>
            Secure signup and login powered by bcrypt password hashing, JWT
            tokens, and User/Admin role permissions.
          </p>
        </div>

        <div className="card">
          <h2>User Dashboard</h2>
          <p>
            View completion rate, average personal rating, favorite genres, and
            update your account profile.
          </p>
        </div>

        <div className="card">
          <h2>Admin Dashboard</h2>
          <p>
            Manage registered users and roles, inspect top-watchlisted movies,
            and resolve incoming contact messages.
          </p>
        </div>

        <div className="card">
          <h2>Email & SMS Notifications</h2>
          <p>
            Automatic welcome notifications on signup and confirmation emails
            when submitting the contact form.
          </p>
        </div>
      </div>
    </section>
  );
}

export default Features;
