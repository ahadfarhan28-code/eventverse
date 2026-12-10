-- Email Verification Migration
-- Run this if not using auto-migration in server.js

ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN verification_token VARCHAR(255) DEFAULT NULL;
ALTER TABLE users ADD COLUMN verification_token_expires TIMESTAMP NULL;

-- Pre-verify all existing users so they are not locked out
UPDATE users SET is_verified = TRUE WHERE is_verified = FALSE OR is_verified IS NULL;

-- Pre-verify admin accounts
UPDATE users SET is_verified = TRUE WHERE role = 'admin';

