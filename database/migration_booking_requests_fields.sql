-- Add price_per_person and total_amount to booking_requests table
USE eventify;

ALTER TABLE booking_requests ADD COLUMN price_per_person DECIMAL(10,2) DEFAULT NULL AFTER quoted_price;
ALTER TABLE booking_requests ADD COLUMN total_amount DECIMAL(10,2) DEFAULT NULL AFTER price_per_person;

-- Add indexes
CREATE INDEX idx_booking_requests_price ON booking_requests(price_per_person);
CREATE INDEX idx_booking_requests_total ON booking_requests(total_amount);

-- Optional: Update existing records with sample data for testing
-- UPDATE booking_requests SET total_amount = number_of_persons * quoted_price WHERE quoted_price IS NOT NULL AND number_of_persons IS NOT NULL;


