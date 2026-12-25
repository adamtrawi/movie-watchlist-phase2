-- ============================================================
-- MovieList (CSCI426 Project Phase 2) - MySQL Database Schema
-- ============================================================
-- Entities & Relationships:
--   1. users (1) ----< (N) watchlist_items   [ON DELETE CASCADE]
--   2. users (1) ----< (N) contact_messages  [ON DELETE SET NULL]
--
-- Local XAMPP / phpMyAdmin usage:
--   CREATE DATABASE IF NOT EXISTS movielist_db;
--   USE movielist_db;
--   Then run the CREATE TABLE statements below (or run `npm run init-db`).
-- ============================================================

-- 1. Users table (Authentication & Role-Based Access Control)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Watchlist Items table (Each movie entry belongs to a user)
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

-- 3. Contact Messages table (Submitted via Contact page, managed by Admins)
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
