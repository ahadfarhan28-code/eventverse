-- =============================================================================
-- Eventify Seed Data
-- Run AFTER schema.sql:
--   mysql -u root -p eventify < seeds.sql
-- =============================================================================

USE eventify;

-- ─── Default Content Pages ────────────────────────────────────────────────────
INSERT INTO content_pages (page_name, content) VALUES
('about_us', '{"title":"About Eventify","content":"Eventify is the leading event service marketplace connecting customers with top-rated vendors for all types of events. Founded in 2024, we have helped thousands of people plan their perfect events.","sections":[{"heading":"Our Mission","text":"To make event planning effortless by connecting customers with the best vendors in their area."},{"heading":"Our Vision","text":"To become the world\'s most trusted event service marketplace."}]}'),
('contact',  '{"title":"Contact Us","email":"support@eventify.com","phone":"+1 (555) 123-4567","address":"123 Event Street, Suite 100, San Francisco, CA 94102","hours":"Monday - Friday: 9:00 AM - 6:00 PM PST"}'),
('privacy_policy', '{"title":"Privacy Policy","lastUpdated":"2024-01-01","content":"This privacy policy explains how Eventify collects, uses, and protects your personal information.","sections":[{"heading":"Information We Collect","text":"We collect information you provide directly to us, including name, email, and payment information."},{"heading":"How We Use Your Information","text":"We use your information to provide our services, process transactions, and communicate with you."},{"heading":"Data Security","text":"We implement appropriate security measures to protect your personal information."}]}')
ON DUPLICATE KEY UPDATE content = VALUES(content);

-- ─── Default FAQs ────────────────────────────────────────────────────────────
INSERT INTO faqs (user_id, question, answer, category, answered_at) VALUES
(NULL, 'How do I book a vendor?',
  'Browse our services, select a vendor, and click the "Book Now" button. You\'ll need to create an account to complete the booking.',
  'booking', NOW()),
(NULL, 'What payment methods do you accept?',
  'We accept all major credit cards, debit cards, and PayPal.',
  'payment', NOW()),
(NULL, 'Can I cancel my booking?',
  'Yes, you can cancel your booking from your dashboard. Cancellation policies vary by vendor.',
  'booking', NOW()),
(NULL, 'How do I become a vendor?',
  'Click on "For Vendors" in the navigation menu and sign up. You can start with our free Basic plan.',
  'vendor', NOW()),
(NULL, 'What are the subscription tiers?',
  'We offer three tiers: Basic (Free), Professional ($29.99/month), and Enterprise ($79.99/month). Each tier offers different features and visibility.',
  'vendor', NOW()),
(NULL, 'How are vendors verified?',
  'All vendors go through a review process where we verify their business credentials and check reviews from previous clients.',
  'general', NOW()),
(NULL, 'Can I message a vendor before booking?',
  'Yes! Once you view a service, you can send a message to the vendor to ask questions before committing to a booking.',
  'booking', NOW());

-- ─── Sample Vendor Users (passwords are all "password123" hashed) ─────────────
-- Note: In production, vendors register through the app. These are for demo only.
-- Bcrypt hash for "password123": $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh..

INSERT INTO users (email, password, name, role) VALUES
('vendor1@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhW', 'Elegant Events Co.', 'vendor'),
('vendor2@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhW', 'Divine Catering', 'vendor'),
('vendor3@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhW', 'Pixel Perfect Photography', 'vendor')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- ─── Vendor Profiles ──────────────────────────────────────────────────────────
INSERT INTO vendor_profiles (user_id, subscription_tier, company_name, description)
SELECT id, 'professional', name, 'Professional event service provider'
FROM users WHERE email IN ('vendor1@example.com', 'vendor2@example.com')
ON DUPLICATE KEY UPDATE subscription_tier = VALUES(subscription_tier);

INSERT INTO vendor_profiles (user_id, subscription_tier, company_name, description)
SELECT id, 'enterprise', name, 'Premium event service provider'
FROM users WHERE email = 'vendor3@example.com'
ON DUPLICATE KEY UPDATE subscription_tier = VALUES(subscription_tier);

-- ─── Sample Services ──────────────────────────────────────────────────────────
INSERT INTO services (vendor_id, name, category, description, price, priceRange, location, availability, rating, reviews)
SELECT
  u.id,
  'Grand Ballroom Decoration',
  'venue',
  'Transform any space into a magical venue with our premium decoration packages. We specialize in floral arrangements, lighting, and themed setups.',
  '$2500',
  '$1500 - $5000',
  'New York, NY',
  'Weekends, Weekdays',
  4.9,
  127
FROM users u WHERE u.email = 'vendor1@example.com';

INSERT INTO services (vendor_id, name, category, description, price, priceRange, location, availability, rating, reviews)
SELECT
  u.id,
  'Luxury Catering Package',
  'catering',
  'Gourmet catering for weddings, corporate events, and private parties. Menu customization available for all dietary requirements.',
  '$85/person',
  '$50 - $150/person',
  'Los Angeles, CA',
  'All days',
  4.8,
  89
FROM users u WHERE u.email = 'vendor2@example.com';

INSERT INTO services (vendor_id, name, category, description, price, priceRange, location, availability, rating, reviews)
SELECT
  u.id,
  'Professional Event Photography',
  'photography',
  'Award-winning photography team capturing your special moments. Full-day coverage with edited photos delivered within 2 weeks.',
  '$1200',
  '$800 - $2500',
  'Chicago, IL',
  'By appointment',
  5.0,
  203
FROM users u WHERE u.email = 'vendor3@example.com';
