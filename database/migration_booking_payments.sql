-- Migration: Add payment fields to bookings table
-- This adds payment-related columns to support "Pay After Booking"

USE eventify;

-- Add payment columns to bookings table
ALTER TABLE bookings ADD COLUMN price DECIMAL(10,2) DEFAULT NULL AFTER message;
ALTER TABLE bookings ADD COLUMN payment_status ENUM('pending', 'paid', 'refunded', 'failed') DEFAULT 'pending' AFTER price;
ALTER TABLE bookings ADD COLUMN payment_id VARCHAR(255) DEFAULT NULL AFTER payment_status;
ALTER TABLE bookings ADD COLUMN paid_at TIMESTAMP NULL AFTER payment_id;

-- Create booking_payments table for detailed transaction records
CREATE TABLE IF NOT EXISTS booking_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  user_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'usd',
  payment_method VARCHAR(50),
  payment_intent_id VARCHAR(255),
  status ENUM('pending', 'processing', 'succeeded', 'failed', 'refunded') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_booking_id (booking_id),
  INDEX idx_payment_intent_id (payment_intent_id)
);

-- Add indexes for payment queries
ALTER TABLE bookings ADD INDEX idx_payment_status (payment_status);
ALTER TABLE bookings ADD INDEX idx_customer_payment (customer_id, payment_status);

