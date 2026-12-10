-- Migration: Enforce One Rating Per Booking for Testimonials
-- Add booking_id to success_stories table
-- Strengthen booking_ratings UNIQUE constraint

USE eventify;

-- Add booking_id column to success_stories if not exists
ALTER TABLE success_stories 
ADD COLUMN IF NOT EXISTS booking_id INT NULL,
ADD FOREIGN KEY IF NOT EXISTS (booking_id) REFERENCES bookings(id) ON DELETE SET NULL;

-- Ensure booking_ratings table has proper UNIQUE constraint on booking_id + customer_id
-- Drop existing if needed, recreate with stronger constraint
ALTER TABLE booking_ratings 
DROP INDEX IF EXISTS unique_booking_rating;

ALTER TABLE booking_ratings 
ADD UNIQUE KEY unique_customer_booking_rating (customer_id, booking_id);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_booking_ratings_customer_booking ON booking_ratings(customer_id, booking_id);

-- Verify migration
SELECT 
  'success_stories.booking_id added' as status,
  COUNT(*) as count
FROM success_stories 
WHERE booking_id IS NOT NULL;

SELECT 
  'booking_ratings UNIQUE constraint' as status,
  COUNT(DISTINCT CONCAT(customer_id, '-', booking_id)) as unique_ratings,
  COUNT(*) as total_ratings
FROM booking_ratings;
