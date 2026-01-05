-- Clear all existing activity logs from the database
-- Run this script to remove all current activity log records

-- Clear activity_logs table
TRUNCATE TABLE activity_logs RESTART IDENTITY;

-- Optional: Reset sequence if using serial primary key
-- ALTER SEQUENCE activity_logs_id_seq RESTART WITH 1;
