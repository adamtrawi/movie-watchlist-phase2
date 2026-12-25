import { readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.join(__dirname, "..", "..", "database", "schema.sql");

/**
 * Creates the database (when using local credentials), runs database/schema.sql,
 * and inserts demo accounts + sample records if they do not exist yet.
 */
async function initDatabase() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const dbName = process.env.DB_NAME || "movielist_db";
  const useSsl = process.env.DB_SSL === "true";

  let connection;

  if (connectionUrl) {
    connection = await mysql.createConnection({
      uri: connectionUrl,
      multipleStatements: true,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  } else {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      multipleStatements: true,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.query(`USE \`${dbName}\``);
  }

  try {
    const schemaSql = await readFile(SCHEMA_PATH, "utf-8");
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
