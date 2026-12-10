-- =============================================================================
-- Eventify Database Schema
-- Run this file to create the database and all tables:
--   mysql -u root -p < schema.sql
-- =============================================================================

CREATE DATABASE IF NOT EXISTS eventify
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE eventify;

-- ─── Users ────────────────────────────────────────────────────────────────────
-- Users table now only contains customers and vendors (admin moved to separate table)
CREATE TABLE IF NOT EXISTS users (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  email           VARCHAR(255) UNIQUE NOT NULL,
  password        VARCHAR(255) NOT NULL,
  name            VARCHAR(255) NOT NULL,
  role            ENUM('customer', 'vendor', 'admin') NOT NULL DEFAULT 'customer',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Vendor Profiles ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vendor_profiles (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT NOT NULL,
  subscription_tier ENUM('basic', 'professional', 'enterprise') DEFAULT 'basic',
  company_name      VARCHAR(255),
  description       TEXT,
  phone             VARCHAR(50),
  website           VARCHAR(255),
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─── Services ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  vendor_id    INT NOT NULL,
  name         VARCHAR(255) NOT NULL,
  category     VARCHAR(100) NOT NULL,
  description  TEXT,
  price        VARCHAR(100),
  priceRange   VARCHAR(100),
  location     VARCHAR(255),
  availability TEXT,
  image        VARCHAR(500),
  rating       DECIMAL(3,2) DEFAULT 0.00,
  reviews      INT DEFAULT 0,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─── Customers ────────────────────────────────────────────────────────────────
-- Separate customers table for better data management
CREATE TABLE IF NOT EXISTS customers (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL UNIQUE,
  phone           VARCHAR(50),
  address         TEXT,
  profile_picture VARCHAR(500) DEFAULT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─── Admins ──────────────────────────────────────────────────────────────────
-- Dedicated admins table for admin dashboard configuration
CREATE TABLE IF NOT EXISTS admins (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  user_id             INT NOT NULL UNIQUE,
  email               VARCHAR(255) UNIQUE NOT NULL,
  password            VARCHAR(255) NOT NULL,
  name                VARCHAR(255) NOT NULL,
  dashboard_features  JSON,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─── Bookings ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  customer_id  INT NOT NULL,
  service_id   INT NOT NULL,
  booking_date DATE NOT NULL,
  message      TEXT,
  status       ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
);

-- ─── Reviews ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  service_id  INT NOT NULL,
  rating      INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment     TEXT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  UNIQUE KEY unique_review (customer_id, service_id)
);

-- ─── Success Stories ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS success_stories (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  vendor_id    INT NOT NULL,
  customer_id  INT DEFAULT NULL,
  title        VARCHAR(255) NOT NULL,
  description  TEXT,
  client_name  VARCHAR(255),
  rating       INT DEFAULT 5,
  image        VARCHAR(500),
  is_verified  ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE SET NULL
);

-- ─── FAQs ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS faqs (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT,
  question    TEXT NOT NULL,
  answer      TEXT,
  category    VARCHAR(100) DEFAULT 'general',
  answered_at TIMESTAMP NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ─── Content Pages (admin-editable) ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_pages (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  page_name  VARCHAR(100) UNIQUE NOT NULL,
  content    TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Performance Indexes ──────────────────────────────────────────────────────
-- Note: In MySQL, CREATE INDEX does not support IF NOT EXISTS.
-- These indexes will fail if they already exist. For production, 
-- consider using a different approach or handling duplicates.
CREATE INDEX idx_services_category ON services(category);
CREATE INDEX idx_services_rating   ON services(rating);
CREATE INDEX idx_services_vendor   ON services(vendor_id);
CREATE INDEX idx_bookings_customer ON bookings(customer_id);
CREATE INDEX idx_bookings_service  ON bookings(service_id);
CREATE INDEX idx_bookings_status   ON bookings(status);
CREATE INDEX idx_reviews_service   ON reviews(service_id);
CREATE INDEX idx_reviews_customer  ON reviews(customer_id);
CREATE INDEX idx_faqs_category     ON faqs(category);
