-- Test booking_requests data for Vendor Dashboard (vendor_id=8)
USE eventify;

-- Clean existing test data
DELETE FROM booking_requests WHERE notes LIKE '%TEST%';

-- Insert 3 test requests for vendor_id=8 (different statuses)
INSERT INTO booking_requests (
  customer_id, vendor_id, service_id, number_of_persons, event_date, 
  notes, status, quoted_price, total_amount, created_at
) VALUES
  -- Pending (quote_requested)
  (1, 8, 1, 4, '2024-12-15', 'TEST: Wedding for 4 guests - urgent quote needed', 'quote_requested', NULL, NULL, NOW()),
  
  -- Quoted (quote_sent - test Accept/Reject)
  (2, 8, 2, 8, '2025-01-20', 'TEST: Corporate event - awaiting your quote', 'quote_sent', 250.00, 2000.00, NOW()),
  
  -- Confirmed (test Contact/Done buttons)
  (3, 8, 3, 2, '2024-11-30', 'TEST: Small party - confirmed at $180pp', 'confirmed', 180.00, 360.00, NOW());

SELECT '✅ Test data inserted' as status, COUNT(*) as requests FROM booking_requests WHERE vendor_id=8;

-- Verify structure
DESCRIBE booking_requests;

-- View test data
SELECT id, customer_id, status, quoted_price, total_amount, notes FROM booking_requests WHERE vendor_id=8 ORDER BY id;
