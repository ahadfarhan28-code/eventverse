-- ===============================
-- Convert services price to per-person price
-- ===============================

ALTER TABLE services
CHANGE price price_per_person DECIMAL(10,2);

-- ===============================
-- Update bookings table
-- ===============================

ALTER TABLE bookings
ADD COLUMN persons INT DEFAULT 1 AFTER service_id,
ADD COLUMN price_per_person DECIMAL(10,2) AFTER persons,
ADD COLUMN total_amount DECIMAL(10,2) AFTER price_per_person,
ADD COLUMN customer_done BOOLEAN DEFAULT FALSE,
ADD COLUMN vendor_done BOOLEAN DEFAULT FALSE;

-- ===============================
-- Remove Stripe/payment fields
-- ===============================

ALTER TABLE bookings
DROP COLUMN payment_status,
DROP COLUMN payment_id,
DROP COLUMN paid_at;

-- ===============================
-- Remove payment table
-- ===============================

DROP TABLE IF EXISTS booking_payments;

-- ===============================
-- Improve booking status
-- ===============================

ALTER TABLE bookings
MODIFY status ENUM('pending','accepted','cancelled','completed') DEFAULT 'pending';