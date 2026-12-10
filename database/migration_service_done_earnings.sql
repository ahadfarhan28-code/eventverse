-- Migration: Service Done + Earnings System
-- Adds customer_done, vendor_done, vendor_earnings table

-- 1. Rename is_done → vendor_done (if exists)
ALTER TABLE bookings CHANGE COLUMN is_done vendor_done BOOLEAN DEFAULT FALSE;

-- 2. Ensure customer_done exists  
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS customer_done BOOLEAN DEFAULT FALSE AFTER vendor_done;

-- 3. Ensure persons, price_per_person, total_amount exist (safety)
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS persons INT DEFAULT 1 AFTER service_id;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS price_per_person DECIMAL(10,2) DEFAULT NULL AFTER persons;  
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10,2) DEFAULT NULL AFTER price_per_person;

-- 4. Create vendor_earnings table
CREATE TABLE IF NOT EXISTS vendor_earnings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  vendor_id INT NOT NULL, 
  customer_id INT NOT NULL,
  service_id INT NOT NULL,
  persons INT NOT NULL,
  price_per_person DECIMAL(10,2) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status ENUM('pending', 'paid', 'refunded') DEFAULT 'pending',
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
  INDEX idx_vendor_earnings_vendor (vendor_id),
  INDEX idx_vendor_earnings_customer (customer_id)
);

-- 5. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_bookings_completion ON bookings(customer_done, vendor_done);
CREATE INDEX IF NOT EXISTS idx_bookings_vendor ON bookings(service_id);

-- 6. Update services to ensure price_per_person exists  
ALTER TABLE services ADD COLUMN IF NOT EXISTS price_per_person DECIMAL(10,2) DEFAULT NULL;

-- Verify migration
SELECT 
  'bookings_done_fields' as check,
  COUNT(*) as vendor_done_count,
  SUM(CASE WHEN vendor_done=1 THEN 1 ELSE 0 END) as vendor_done_set,
  SUM(CASE WHEN customer_done=1 THEN 1 ELSE 0 END) as customer_done_set
FROM bookings
UNION ALL
SELECT 
  'vendor_earnings_table' as check, 
  COUNT(*) as table_rows
FROM vendor_earnings;

