-- Migration: Drop vendor profile_picture column only
-- This removes vendor profile pictures while keeping customer/admin pictures intact

-- Safety check: Verify column exists before dropping
SET @column_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'vendor_profiles'
  AND COLUMN_NAME = 'profile_picture'
);

SET @sql = IF(@column_exists = 1, 
  'ALTER TABLE vendor_profiles DROP COLUMN profile_picture', 
  'SELECT "Column profile_picture does not exist in vendor_profiles - no changes needed"'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Verify migration success
SELECT 
  'Migration Status' as status,
  IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'vendor_profiles' 
      AND COLUMN_NAME = 'profile_picture'
    ), 
    'FAILED: Column still exists', 
    'SUCCESS: Column dropped'
  ) as result;

-- Clean up any orphaned vendor profile pictures in uploads/ (manual step after migration)
-- rm backend/uploads/*profile*.*  (on Linux/Mac)
-- del backend\uploads\*profile*.* (on Windows)

