-- CLEANUP: Remove service views column (undo analytics feature)
-- Run: mysql -u root -p eventify < migration_drop_service_views.sql

ALTER TABLE services DROP COLUMN IF EXISTS views;
DROP INDEX IF EXISTS idx_services_views ON services;

