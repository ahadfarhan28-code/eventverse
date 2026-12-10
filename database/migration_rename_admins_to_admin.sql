-- Migration: Rename admins table to admin (singular)
-- This ensures only ONE admin exists and is connected to the database

USE eventify;

-- Step 1: Rename the table from admins to admin
RENAME TABLE admins TO admin;

-- Step 2: Verify the table was renamed
-- This should show the new admin table structure
-- SELECT * FROM admin LIMIT 1;

-- Step 3: Clean up any duplicate admin records (keep only the first one)
-- This is a safety measure in case multiple records exist
DELETE FROM admin WHERE id > (SELECT * FROM (SELECT MIN(id) FROM admin) AS t);

-- Step 4: Ensure we have only ONE admin record (create default if none exists)
-- The default admin will be created by the backend during startup

