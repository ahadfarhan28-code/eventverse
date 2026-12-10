-- Booking Requests Workflow Extension Migration
USE eventify;

-- Add total_amount column
ALTER TABLE booking_requests ADD COLUMN total_amount DECIMAL(10,2) DEFAULT NULL;

-- Modify status ENUM to add new states (MySQL requires DROP + ADD)
ALTER TABLE booking_requests MODIFY COLUMN status ENUM(
  'quote_requested', 
  'quote_sent', 
  'confirmed', 
  'rejected',
  'vendor_done',
  'customer_done', 
  'completed'
) DEFAULT 'quote_requested';

-- Add vendor_done, customer_done flags for finer control
ALTER TABLE booking_requests ADD COLUMN vendor_done BOOLEAN DEFAULT FALSE;
ALTER TABLE booking_requests ADD COLUMN customer_done BOOLEAN DEFAULT FALSE;

-- Index for new columns
CREATE INDEX idx_booking_requests_done_flags ON booking_requests(vendor_done, customer_done);

