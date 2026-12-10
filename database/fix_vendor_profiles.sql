-- FIX VENDOR PROFILES FOR BOOKING REQUESTS ERROR
-- Run this if vendors can't load booking requests due to missing vendor_profiles

-- 1. Create missing vendor_profiles for all vendor users
INSERT IGNORE INTO vendor_profiles (user_id, subscription_tier, created_at)
SELECT id, 'basic', NOW()
FROM users 
WHERE role = 'vendor' 
  AND id NOT IN (SELECT user_id FROM vendor_profiles);

-- 2. Verify the fix
SELECT 
  u.id, u.name, u.email, u.role,
  vp.id as profile_id, vp.subscription_tier
FROM users u
LEFT JOIN vendor_profiles vp ON u.id = vp.user_id
WHERE u.role = 'vendor'
ORDER BY u.id;

-- 3. Check current logged-in vendor (replace X with actual user ID from token)
-- SELECT * FROM users WHERE id = X;
-- SELECT * FROM vendor_profiles WHERE user_id = X;

