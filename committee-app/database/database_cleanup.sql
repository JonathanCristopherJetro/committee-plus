-- ============================================================================
-- COMMITTEE+ DATABASE CLEANUP
-- ============================================================================
-- This script drops all existing tables to allow fresh setup.
-- ⚠️ WARNING: This will DELETE ALL DATA in these tables!
-- 
-- USAGE:
-- 1. Copy this entire script
-- 2. Open Supabase Dashboard → SQL Editor → New Query
-- 3. Paste and click "RUN"
-- 4. After cleanup, run database_setup_approach2.sql
-- ============================================================================

BEGIN;

-- ============================================================================
-- DROP ALL TABLES IN REVERSE DEPENDENCY ORDER
-- ============================================================================

-- Drop tables that depend on other tables first
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS task_comments CASCADE;
DROP TABLE IF EXISTS task_assignees CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS event_members CASCADE;
DROP TABLE IF EXISTS divisions CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- ============================================================================
-- DROP FUNCTIONS
-- ============================================================================

DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================

COMMIT;

-- ============================================================================
-- CLEANUP COMPLETE!
-- ============================================================================
-- All tables have been dropped.
-- Next step: Run database_setup_approach2.sql to recreate tables
-- ============================================================================
