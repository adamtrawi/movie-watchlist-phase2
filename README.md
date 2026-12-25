# MovieList — Full-Stack Movie Watchlist (CSCI426 Phase 2)

A full-stack web application built with **React (Vite)**, **Node.js + Express**, and **MySQL** for **CSCI426: Advanced Web Programming (Project Phase 2)**.

Users can create an account, search movies through a secure backend OMDb proxy or add custom titles manually, manage their personal watchlist with full CRUD operations, rate and review movies, and track watch statistics on a personal dashboard. Administrators have Role-Based Access Control (RBAC) access to an Admin Dashboard to manage users, roles, watchlists, and contact messages.

---

## Live Links

- **Frontend (GitHub Pages):** `https://<your-github-username>.github.io/<your-repo-name>/`
- **Backend API (Render / Railway):** `https://<your-backend-url>/api/health`

*(Replace the placeholders above once you deploy.)*

---

## Key Features

### Core Requirements
- **Node.js + Express REST API** organized into modular `config/`, `controllers/`, `routes/`, `middleware/`, `services/`, and `utils/` folders.
- **MySQL Relational Database** (`database/schema.sql`) with **3 related entities** and foreign-key constraints:
  - `users` (`1`) → `watchlist_items` (`N`) (`ON DELETE CASCADE`)
  - `users` (`1`) → `contact_messages` (`N`) (`ON DELETE SET NULL`)
- **Full CRUD Operations** on watchlist items (Create via OMDb search or manual form, Read with filter/search, Update title/year/genre/personal rating/notes/watched status, Delete).
- **User Authentication** (Signup & Login) using `bcryptjs` password hashing and `JWT` Bearer tokens.
- **Role-Based Access Control (RBAC)** separating `user` and `admin` permissions on both the Express API (`requireRole("admin")`) and React UI (`<ProtectedRoute adminOnly>`).
- **Data Validation & Error Handling** across every route with clear HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).

### Bonus Features Included
- **User Dashboard (`/dashboard`):** Watchlist completion progress bar, total/watched/unwatched counts, average personal rating, top genres breakdown, recent additions, and account profile/password management.
- **Admin Dashboard (`/admin`):** System-wide statistics, top 5 most-watchlisted movies, user management (promote/demote role, delete user), contact message inbox (mark open/resolved, delete), and platform watchlist moderation.
- **Email & SMS Notifications:** Automatic welcome email (Nodemailer SMTP) and optional welcome SMS (Twilio REST API) on signup, plus confirmation email on contact form submission (with safe console fallback when credentials are not set).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, React Router DOM (`HashRouter`), Axios, Custom Responsive CSS |
| **Backend** | Node.js, Express, `mysql2/promise`, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`, `nodemailer` |
| **Database** | MySQL (compatible with XAMPP/phpMyAdmin locally and Railway / Aiven / TiDB in production) |
| **External API** | OMDb API (proxied through the Express backend so the API key stays server-side) |

---

## Folder Structure

```text
movie-watchlist/
├── database/
│   └── schema.sql                 # MySQL tables & foreign-key relationships
├── backend/
│   ├── config/db.js               # MySQL connection pool (local & cloud URL)
│   ├── controllers/               # auth, movie, contact, admin controllers
│   ├── middleware/                # JWT auth, RBAC requireRole, error handler
│   ├── routes/                    # Express route modules
│   ├── services/                  # Email (Nodemailer) & SMS (Twilio) notifications
│   ├── utils/validators.js        # Input validation helpers
│   ├── scripts/initDb.js          # Creates tables & seeds demo admin/user accounts
│   ├── .env.example               # Environment variable template
│   ├── package.json
│   └── server.js                  # Express entry point
└── frontend/
    ├── src/
    │   ├── api/api.js             # Axios instance with automatic JWT header
    │   ├── context/AuthContext.jsx# Auth state & session persistence
    │   ├── components/            # Navbar, Footer, ProtectedRoute
    │   ├── pages/                 # Home, Watchlist, UserDashboard, AdminDashboard, Login, Signup, Contact, About, Features
    │   ├── App.jsx
    │   ├── App.css
    │   └── main.jsx
    ├── .env.example
    ├── vite.config.js             # Configured with base: "./" for GitHub Pages
    └── package.json
```

---

## REST API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Public | Register a new `user` account + send welcome Email/SMS |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current signed-in user |
| `PUT` | `/api/auth/profile` | Authenticated | Update name, phone, or password |

### Watchlist & OMDb (`/api/movies`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/movies/search?q=` | Authenticated | Proxy search to OMDb API |
| `GET` | `/api/movies/omdb/:imdbID` | Authenticated | Fetch single movie details from OMDb |
| `GET` | `/api/movies/stats` | Authenticated | User Dashboard metrics & top genres |
| `GET` | `/api/movies` | Authenticated | List current user's watchlist (supports `?filter=` & `?search=`) |
| `POST` | `/api/movies` | Authenticated | Add a movie to the watchlist |
| `PUT` | `/api/movies/:id` | Owner / Admin | Update status, rating, notes, or movie info |
| `DELETE` | `/api/movies/:id` | Owner / Admin | Remove movie from watchlist |

### Contact (`/api/contact`) & Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/contact` | Public / Optional Auth | Submit contact message + send confirmation email |
| `GET` | `/api/contact` | Admin (`RBAC`) | List all contact messages |
| `PUT` | `/api/contact/:id` | Admin (`RBAC`) | Toggle message status (`open` / `resolved`) |
| `DELETE` | `/api/contact/:id` | Admin (`RBAC`) | Delete a contact message |
| `GET` | `/api/admin/stats` | Admin (`RBAC`) | Platform stats & top 5 watchlisted movies |
| `GET` | `/api/admin/users` | Admin (`RBAC`) | List all users and their movie counts |
| `PUT` | `/api/admin/users/:id/role` | Admin (`RBAC`) | Change a user's role (`user` ↔ `admin`) |
| `DELETE` | `/api/admin/users/:id` | Admin (`RBAC`) | Delete a user account (cascades watchlist) |
| `GET` | `/api/admin/movies` | Admin (`RBAC`) | List recent watchlist entries across all users |

---

## Local Setup Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- MySQL Server (e.g., [XAMPP](https://www.apachefriends.org/), WAMP, MySQL Workbench, or a free cloud MySQL URL from Railway/Aiven)

### 1. Configure & Initialize the Backend
```bash
cd backend
npm install
```
Copy `backend/.env.example` to `backend/.env` and fill in your MySQL credentials (for default XAMPP, `DB_HOST=localhost`, `DB_USER=root`, `DB_PASSWORD=` works out of the box):
```bash
npm run init-db
npm run dev
```
`npm run init-db` creates the database tables from `database/schema.sql` and inserts two demo accounts:
- **Admin:** `admin@movielist.app` / `Admin123!`
- **Standard User:** `user@movielist.app` / `User123!`

Verify the API is running at `http://localhost:5000/api/health`.

### 2. Configure & Run the Frontend
Open a second terminal:
```bash
cd frontend
npm install
```
Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api`) and start Vite:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Deployment Guide

### Option A: Backend + MySQL on Railway (Recommended — 1 Platform)
1. Push this project to your own GitHub repository.
2. In [Railway](https://railway.app/), create a **New Project → Deploy from GitHub Repo** and set the **Root Directory** to `backend`.
3. In the same Railway project, click **+ New → Database → Add MySQL**.
4. In your backend service's **Variables** tab, add:
   - `MYSQL_URL` → `${{MySQL.MYSQL_URL}}`
   - `JWT_SECRET` → any long random string
   - `OMDB_API_KEY` → `2b5d834e`
   - `FRONTEND_URL` → `https://<your-github-username>.github.io`
   - *(Optional for Email/SMS bonus)* `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
5. Run `npm run init-db` once (via Railway CLI or by temporarily setting start command to `npm run init-db && npm start`).
6. Copy your Railway public URL (e.g., `https://movielist-api.up.railway.app`).

### Option B: Backend on Render + Free Cloud MySQL (Aiven / TiDB)
1. Create a free MySQL database on Aiven or TiDB Cloud and copy its connection URI (`MYSQL_URL`, set `DB_SSL=true`).
2. In [Render](https://render.com/), create a **New Web Service** connected to your GitHub repo with:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm run init-db && npm start`
3. Add the environment variables (`MYSQL_URL`, `DB_SSL=true`, `JWT_SECRET`, `OMDB_API_KEY`, `FRONTEND_URL`).

### Frontend on GitHub Pages
1. In `frontend/.env`, set `VITE_API_URL` to your deployed backend URL + `/api`:
   ```env
   VITE_API_URL=https://your-backend-url/api
   ```
2. Deploy from the `frontend/` folder:
   ```bash
   cd frontend
   npm run deploy
   ```
3. In your GitHub repository go to **Settings → Pages** and select the **`gh-pages`** branch as the source.

---

## Screenshots

### Home Page
![Home Page](./frontend/src/assets/Home.PNG)

### My Watchlist Page
![My Watchlist Page](./frontend/src/assets/MyWatchlist.PNG)

### Features Page
![Features Page](./frontend/src/assets/Features.PNG)

### About Page
![About Page](./frontend/src/assets/About.PNG)

### Contact Page
![Contact Page](./frontend/src/assets/Contact.PNG)

*(After running Phase 2 locally or on GitHub Pages, capture and add screenshots of the **Login/Signup**, **User Dashboard**, and **Admin Dashboard** screens here and in your PDF report.)*
