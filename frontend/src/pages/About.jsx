function About() {
  return (
    <section>
      <h1>About MovieList</h1>

      <div className="card">
        <h2>Why it was created</h2>
        <p>
          It is easy to forget a movie recommended by a friend. MovieList gives
          you one clean place to search films, organize what you want to watch,
          and record your own ratings and notes.
        </p>

        <h2>Full-Stack Architecture (Phase 2)</h2>
        <p>
          Originally built as a client-side React app in Phase 1, MovieList now
          runs on a complete <strong>Node.js + Express + MySQL</strong> backend
          with JWT authentication and Role-Based Access Control (RBAC).
        </p>

        <h2>How your list is saved</h2>
        <p>
          Your watchlist is securely saved in a MySQL relational database linked
          to your account, so your movies, ratings, and notes stay synced across
          browsers and devices.
        </p>
      </div>
    </section>
  );
}

export default About;
