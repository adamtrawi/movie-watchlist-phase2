import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

/**
 * Build a MySQL connection pool.
 * Supports either a single connection URL (Railway / cloud MySQL)
 * or standard host/user/password/database variables (local XAMPP / WAMP).
 */
function createDatabasePool() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const useSsl = process.env.DB_SSL === "true";

  if (connectionUrl) {
    return mysql.createPool({
      uri: connectionUrl,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      multipleStatements: false,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }

  return mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "movielist_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });
}

const pool = createDatabasePool();

export default pool;
