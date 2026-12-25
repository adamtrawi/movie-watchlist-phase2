import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

/**
 * Builds the MySQL connection options from either MYSQL_URL / DATABASE_URL
 * (Railway / cloud hosting) or individual DB_* variables (local XAMPP / WAMP).
 */
export function getDatabaseConfig() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const useSsl = process.env.DB_SSL === "true";

  if (connectionUrl) {
    const parsed = new URL(connectionUrl);
    return {
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ""),
      allowPublicKeyRetrieval: true,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    };
  }

  return {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "movielist_db",
    allowPublicKeyRetrieval: true,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

const pool = mysql.createPool({
  ...getDatabaseConfig(),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: false,
});

export default pool;
