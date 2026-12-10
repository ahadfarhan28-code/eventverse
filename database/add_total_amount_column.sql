-- Fix missing total_amount column for booking_requests stats
USE eventify;

ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10,2) DEFAULT NULL;

-- Verify
DESCRIBE booking_requests;

-- Test data for vendor_id=8
INSERT IGNORE INTO booking_requests (customer_id, vendor_id, service_id, number_of_persons, event_date, notes, status) VALUES 
(1, 8, 1, 10, '2024-12-25', 'Wedding', 'quote_requested'),
(2, 8, 2, 50, '2024-12-31', 'NYE Party', 'confirmed'),
(3, 8, 1, 20, '2025-01-15', 'Birthday', 'vendor_done');

SELECT * FROM booking_requests WHERE vendor_id = 8;

