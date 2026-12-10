-- Migration: Add profile_picture and success_stories columns to existing database
-- Run this file to add the missing columns:
--   mysql -u root -p eventify < migration_add_columns.sql

-- Add profile_picture column to users table (if it doesn't exist)
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture VARCHAR(500) DEFAULT NULL;

-- Add new columns to success_stories table (if they don't exist)
ALTER TABLE success_stories ADD COLUMN IF NOT EXISTS customer_id INT DEFAULT NULL;
ALTER TABLE success_stories ADD COLUMN IF NOT EXISTS rating INT DEFAULT 5;
ALTER TABLE success_stories ADD COLUMN IF NOT EXISTS is_verified ENUM('pending', 'approved', 'rejected') DEFAULT 'pending';

-- Add foreign key for customer_id (if success_stories table exists)
-- Note: This may fail if the column already exists or if there are issues
