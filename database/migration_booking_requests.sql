-- Custom Quote Booking System
-- Migration: Create booking_requests table

USE eventify;

-- booking_requests table for custom quote system
CREATE TABLE IF NOT EXISTS booking_requests (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  customer_id         INT NOT NULL,
  vendor_id          INT NOT NULL,
  service_id         INT NOT NULL,
  number_of_persons  INT,
  event_date         DATE NOT NULL,
  notes              TEXT,
  quoted_price       DECIMAL(10,2) DEFAULT NULL,
  quote_notes        TEXT DEFAULT NULL,
  status             ENUM('quote_requested', 'quote_sent', 'confirmed', 'rejected') DEFAULT 'quote_requested',
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  INDEX idx_booking_requests_customer (customer_id),
  INDEX idx_booking_requests_vendor (vendor_id),
  INDEX idx_booking_requests_status (status)
);

