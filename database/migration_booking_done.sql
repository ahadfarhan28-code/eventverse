-- Migration: Add is_done column to bookings table
-- This adds ability to mark bookings as done/finished by vendor

ALTER TABLE bookings ADD COLUMN is_done BOOLEAN DEFAULT FALSE AFTER status;

-- Create index for faster queries on is_done
CREATE INDEX idx_bookings_is_done ON bookings(is_done);

-- Create table to track which bookings customer has already rated
-- This helps frontend quickly check if customer can rate
CREATE TABLE IF NOT EXISTS booking_ratings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  customer_id INT NOT NULL,
  service_id INT NOT NULL,
  rated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  UNIQUE KEY unique_booking_rating (booking_id)
);

