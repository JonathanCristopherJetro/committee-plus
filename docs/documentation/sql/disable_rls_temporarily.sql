-- ============================================================================
-- TEMPORARILY DISABLE RLS TO RESTORE APP FUNCTIONALITY
-- ============================================================================
-- Re-enabling RLS caused cascading 500 errors due to circular policies
-- We need to disable RLS until all policies are properly fixed
-- ============================================================================

-- Temporarily disable RLS on all problematic tables
ALTER TABLE events DISABLE ROW LEVEL SECURITY;
ALTER TABLE event_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE event_editors DISABLE ROW LEVEL SECURITY;
ALTER TABLE divisions DISABLE ROW LEVEL SECURITY;
ALTER TABLE tasks DISABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Disable RLS on milestone tables (causing recursive policy errors)
ALTER TABLE event_divisions DISABLE ROW LEVEL SECURITY;
ALTER TABLE event_sections DISABLE ROW LEVEL SECURITY;
ALTER TABLE milestone_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE milestone_sub_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE task_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments DISABLE ROW LEVEL SECURITY;

COMMIT;

-- ============================================================================
-- NEXT STEPS:
-- ============================================================================
-- 1. App should work now (no 500 errors)
-- 2. Gradually re-enable RLS one table at a time with proper policies
-- 3. Start with core tables: profiles, events, event_members
-- ============================================================================
