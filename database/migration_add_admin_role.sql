-- Migration: Add 'admin' role to users table
-- This fixes the issue where admin was showing in users table with vendor role

USE eventify;

-- Step 1: Update the existing admin user (if exists) from 'vendor' to 'admin'
UPDATE users SET role = 'admin' WHERE email = 'admin@eventify.com';

-- Step 2: Add 'admin' to the role ENUM
-- Note: MySQL doesn't support ALTER ENUM directly, so we need to use a workaround
ALTER TABLE users MODIFY COLUMN role ENUM('customer', 'vendor', 'admin') NOT NULL DEFAULT 'customer';

-- Verify the fix
SELECT id, email, name, role FROM users WHERE email = 'admin@eventify.com';

