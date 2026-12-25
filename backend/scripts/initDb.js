import { existsSync } from "fs";
import { readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { getDatabaseConfig } from "../config/db.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.join(__dirname, "..", "..", "database", "schema.sql");

// Fallback SQL used when a cloud host (like Railway) only copies the backend/ folder
const FALLBACK_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS watchlist_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  imdb_id VARCHAR(30) DEFAULT NULL,
  title VARCHAR(200) NOT NULL,
  release_year VARCHAR(10) DEFAULT NULL,
  genre VARCHAR(150) NOT NULL DEFAULT 'General',
  poster_url TEXT DEFAULT NULL,
  imdb_rating VARCHAR(10) NOT NULL DEFAULT 'N/A',
  personal_rating TINYINT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  watched BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_watchlist_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT unique_user_imdb
    UNIQUE (user_id, imdb_id)
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  subject VARCHAR(150) NOT NULL DEFAULT 'General Inquiry',
  message TEXT NOT NULL,
  status ENUM('open', 'resolved') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_contact_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL
);
`;

/**
 * Creates the database (when using local credentials), runs database/schema.sql,
 * and inserts demo accounts + sample records if they do not exist yet.
 */
async function initDatabase() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const baseConfig = getDatabaseConfig();

  let connection;

  if (connectionUrl) {
    connection = await mysql.createConnection({
      ...baseConfig,
      multipleStatements: true,
    });
  } else {
    const { database: dbName, ...serverOnlyConfig } = baseConfig;
    connection = await mysql.createConnection({
      ...serverOnlyConfig,
      multipleStatements: true,
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.query(`USE \`${dbName}\``);
  }

  try {
    const schemaSql = existsSync(SCHEMA_PATH)
      ? await readFile(SCHEMA_PATH, "utf-8")
      : FALLBACK_SCHEMA_SQL;
    await connection.query(schemaSql);
    console.log("Database tables verified/created successfully.");

    // Seed demo Admin and User accounts (safe to re-run)
    const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
    const userPasswordHash = await bcrypt.hash("User123!", 10);

    await connection.query(
      `INSERT IGNORE INTO users (name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)`,
      [
        "Admin User",
        "admin@movielist.app",
        null,
        adminPasswordHash,
        "admin",
        "Demo Viewer",
        "user@movielist.app",
        null,
        userPasswordHash,
        "user",
      ]
    );

    // Fetch demo user ID to insert sample watchlist items if empty
    const [users] = await connection.query(
      "SELECT id FROM users WHERE email = ?",
      ["user@movielist.app"]
    );

    if (users.length > 0) {
      const demoUserId = users[0].id;
      const [existingMovies] = await connection.query(
        "SELECT COUNT(*) AS count FROM watchlist_items WHERE user_id = ?",
        [demoUserId]
      );

      if (existingMovies[0].count === 0) {
        await connection.query(
          `INSERT INTO watchlist_items
            (user_id, imdb_id, title, release_year, genre, poster_url, imdb_rating, personal_rating, notes, watched)
           VALUES
            (?, 'tt0047396', 'Rear Window', '1954', 'Mystery, Thriller', 'https://m.media-amazon.com/images/M/MV5BNGUxYWM3M2MtMGM3Mi00ZmRiLWE0NGQtZjE5ODI2OTJhNTU0XkEyXkFqcGdeQXVyMTQxNzMzNDI@._V1_SX300.jpg', '8.5', 9, 'Classic Hitchcock suspense.', TRUE),
            (?, 'tt1375666', 'Inception', '2010', 'Action, Adventure, Sci-Fi', 'https://m.media-amazon.com/images/M/MV5BMjAxMzY3NjcxNF5BMl5BanBnXkFtZTcwNTI5OTM0Mw@@._V1_SX300.jpg', '8.8', 9, 'Great soundtrack and ending.', TRUE),
            (?, 'tt0816692', 'Interstellar', '2014', 'Adventure, Drama, Sci-Fi', 'https://m.media-amazon.com/images/M/MV5BZjdkOTU3MDktN2IxOS00OGEyLWFmMjktY2FiMmZkNWIyODZiXkEyXkFqcGdeQXVyMTMxODk2OTU@._V1_SX300.jpg', '8.7', NULL, 'Watch on weekend with headphones.', FALSE)`,
          [demoUserId, demoUserId, demoUserId]
        );
      }

      const [existingMessages] = await connection.query(
        "SELECT COUNT(*) AS count FROM contact_messages"
      );

      if (existingMessages[0].count === 0) {
        await connection.query(
          `INSERT INTO contact_messages (user_id, name, email, subject, message, status)
           VALUES (?, 'Demo Viewer', 'user@movielist.app', 'Feature Suggestion', 'Would love to filter movies by personal rating too!', 'open')`,
          [demoUserId]
        );
      }
    }

    console.log("Seed data ready!");
    console.log("Demo Admin -> admin@movielist.app / Admin123!");
    console.log("Demo User  -> user@movielist.app / User123!");
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error("Failed to initialize database:", err.message);
  process.exit(1);
});
