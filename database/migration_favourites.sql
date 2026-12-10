-- Migration: Create favourites table for customer favorites
-- This ensures each customer's favorites are isolated and associated with their account

CREATE TABLE IF NOT EXISTS favourites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  service_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  UNIQUE KEY unique_favourite (customer_id, service_id)
);

-- Index for faster lookups
CREATE INDEX idx_favourites_customer ON favourites(customer_id);
CREATE INDEX idx_favourites_service ON favourites(service_id);

