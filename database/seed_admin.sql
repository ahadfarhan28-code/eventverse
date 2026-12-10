-- Admin Data Seeding Script for Eventify
-- Run: mysql -u root -p eventify < seed_admin.sql
-- Login: admin@eventify.com / password

-- 1. Insert into USERS table (REQUIRED for /api/auth/login)
INSERT INTO users (email, password, name, role) 
VALUES (
  'admin@eventify.com', 
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',  -- bcrypt('password', 10)
  'Super Admin', 
  'admin'
) 
ON DUPLICATE KEY UPDATE 
  name = VALUES(name), 
  role = VALUES(role);

-- 2. Insert into ADMIN table (server auto-creates, but ensure dashboard features)
INSERT INTO admin (user_id, email, password, name, dashboard_features) 
SELECT 
  u.id, 
  u.email, 
  u.password, 
  u.name,
  '{"users":true,"vendors":true,"bookings":true,"services":true,"reviews":true,"testimonials":true,"faqs":true,"content":true,"payments":true,"analytics":true}'
FROM users u 
WHERE u.email = 'admin@eventify.com' AND u.role = 'admin'
ON DUPLICATE KEY UPDATE 
  dashboard_features = VALUES(dashboard_features),
  updated_at = NOW();

-- 3. Verification
SELECT 
  'Admin Created Successfully' as status,
  u.id, u.email, u.name, u.role, 
  JSON_EXTRACT(a.dashboard_features, '$') as features
FROM users u 
LEFT JOIN admin a ON u.id = a.user_id 
WHERE u.email = 'admin@eventify.com';

-- Usage:
-- 1. Run this script
-- 2. Login: admin@eventify.com / password
-- 3. Restart server: node backend/server.js
