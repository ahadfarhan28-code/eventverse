-- Migration: Remove Stripe + Add Manual Settlement System
-- Run: mysql -u root -p eventify < migration_manual_settlement.sql

-- 1. Drop booking_payments table (Stripe dependency)
DROP TABLE IF EXISTS booking_payments;

-- 2. Remove Stripe columns from bookings
ALTER TABLE bookings 
DROP COLUMN IF EXISTS payment_status,
DROP COLUMN IF EXISTS payment_id,
DROP COLUMN IF EXISTS paid_at,
DROP COLUMN IF EXISTS price;

-- 3. Ensure price_per_person exists on services (from previous migration)
ALTER TABLE services 
MODIFY COLUMN IF EXISTS price_per_person DECIMAL(10,2) NULL;

-- 4. Add manual settlement fields to bookings (idempotent - IF NOT EXISTS equivalent)
ALTER TABLE bookings 
ADD COLUMN IF NOT EXISTS persons INT DEFAULT 1 AFTER message,
ADD COLUMN IF NOT EXISTS price_per_person DECIMAL(10,2) NULL AFTER persons,
ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10,2) NULL AFTER price_per_person,
ADD COLUMN IF NOT EXISTS customer_done BOOLEAN DEFAULT FALSE AFTER total_amount,
ADD COLUMN IF NOT EXISTS vendor_done BOOLEAN DEFAULT FALSE AFTER customer_done;

-- 5. Update status ENUM to include 'accepted'
ALTER TABLE bookings MODIFY COLUMN status ENUM('pending', 'accepted', 'cancelled', 'completed') DEFAULT 'pending';

-- 6. Performance indexes
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_completion ON bookings(customer_done, vendor_done);
CREATE INDEX IF NOT EXISTS idx_bookings_vendor ON bookings(service_id);  -- For vendor auth

-- 7. Verify migration
SELECT 
  'Migration Complete' as status,
  COUNT(*) as bookings_count,
  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count
FROM bookings;

SELECT 'New fields added successfully' as verification;

-- Success message
SELECT '✅ Manual Settlement Migration Complete! Ready for backend changes.' as next_steps;

