-- Backfill `reviews` from existing `success_stories`
--
-- Purpose:
--  Old customer testimonial ratings were stored in `success_stories`.
--  The application now updates `services.rating` using `reviews`,
--  so we backfill missing rows.
--
-- Idempotent:
--  Inserts only when a (customer_id, service_id) review does not already exist.

USE eventify;

START TRANSACTION;

-- Insert one review per (customer_id, service_id) derived from:
--   success_stories.customer_id + booking_id -> bookings.service_id
-- Use INSERT IGNORE to prevent duplicate-key failures if the row already exists.
INSERT IGNORE INTO reviews (customer_id, service_id, rating, comment)
SELECT
  ss.customer_id,
  b.service_id,
  ss.rating,
  -- Prefer description; fall back to title if description is empty.
  COALESCE(NULLIF(ss.description, ''), ss.title) AS comment_clean
FROM success_stories ss
JOIN bookings b
  ON b.id = ss.booking_id
WHERE ss.customer_id IS NOT NULL
  AND ss.booking_id IS NOT NULL
  AND ss.rating IS NOT NULL
  AND (
    ss.description IS NOT NULL AND ss.description <> ''
    OR ss.title IS NOT NULL
  );

-- Ensure any existing reviews have a non-empty comment
UPDATE reviews r
JOIN (
  SELECT
    ss.customer_id,
    b.service_id,
    COALESCE(NULLIF(ss.description, ''), ss.title) AS fallback_comment
  FROM success_stories ss
  JOIN bookings b ON b.id = ss.booking_id
  WHERE ss.customer_id IS NOT NULL
    AND ss.booking_id IS NOT NULL
    AND ss.rating IS NOT NULL
) src
  ON src.customer_id = r.customer_id AND src.service_id = r.service_id
SET r.comment = COALESCE(NULLIF(src.fallback_comment, ''), r.comment)
WHERE r.comment IS NULL OR r.comment = '';

COMMIT;

-- Verify counts
SELECT
  'success_stories(customer testimonials with booking_id)' AS metric,
  COUNT(*) AS count
FROM success_stories
WHERE customer_id IS NOT NULL AND booking_id IS NOT NULL;

SELECT
  'reviews inserted (missing before backfill)' AS metric,
  COUNT(*) AS count
FROM reviews r
WHERE EXISTS (
  SELECT 1
  FROM success_stories ss
  JOIN bookings b ON b.id = ss.booking_id
  WHERE ss.customer_id = r.customer_id
    AND b.service_id = r.service_id
);

