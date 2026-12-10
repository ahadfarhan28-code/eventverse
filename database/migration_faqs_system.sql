-- =============================================================================
-- FAQ System Migration
-- Run this file to update the faqs table:
--   mysql -u root -p eventify < migration_faqs_system.sql
-- =============================================================================

USE eventify;

-- Update the faqs table to match the new schema
-- Add columns if they don't exist

-- Add category column if not exists
ALTER TABLE faqs ADD COLUMN category VARCHAR(100) DEFAULT 'general';

-- Add created_at column if not exists (should already exist from original schema)
-- ALTER TABLE faqs ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Update existing rows to have default category if null
UPDATE faqs SET category = 'general' WHERE category IS NULL OR category = '';

-- Create index for faster category queries
CREATE INDEX IF NOT EXISTS idx_faqs_category ON faqs(category);

-- Create index for faster date sorting
CREATE INDEX IF NOT EXISTS idx_faqs_created_at ON faqs(created_at DESC);

-- Insert sample FAQs if table is empty (for testing)
INSERT INTO faqs (question, answer, category, created_at) VALUES 
('What is Eventify?', 'Eventify is a platform that connects customers with event service vendors. We help you find and book vendors for weddings, parties, corporate events, and more.', 'general', NOW()),
('Is it free for customers?', 'Yes! Customers never pay any fees to use Eventify. Browse, contact vendors, and book services completely free.', 'general', NOW()),
('How do I become a vendor?', 'Simply sign up as a vendor on our platform. You can create a free basic account or upgrade to Professional/Enterprise for more features.', 'vendor', NOW()),
('What payment methods do you accept?', 'We accept all major credit cards (Visa, MasterCard, American Express), debit cards, and PayPal for vendor subscriptions.', 'payment', NOW()),
('Can I cancel my subscription anytime?', 'Yes, you can cancel your subscription at any time with no cancellation fees. You will continue to have access until the end of your current billing period.', 'subscription', NOW()),
('How do I get paid as a vendor?', 'All payments are handled directly between customers and vendors through our secure payment system. We never take a commission on your bookings.', 'vendor', NOW()),
('What if I need to reschedule?', 'Please contact the vendor directly through our messaging system to discuss rescheduling options. Each vendor has their own rescheduling policy.', 'general', NOW()),
('How do I leave a review?', 'After your event is completed, you can leave a review for the vendor from your customer dashboard. We appreciate your feedback!', 'general', NOW());

SELECT 'FAQ migration completed successfully!' as message;

