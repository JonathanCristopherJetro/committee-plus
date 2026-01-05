-- ============================================================================
-- DEBUG EVENT_MEMBERS RLS POLICIES
-- ============================================================================
-- Run this in Supabase SQL Editor to check if RLS policies are blocking queries
-- ============================================================================

-- 1. Check if RLS is enabled
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'event_members' AND schemaname = 'public';

-- 2. List all policies on event_members
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'event_members';

-- 3. Test a simple SELECT query (replace USER_UID with actual user ID)
-- SELECT * FROM event_members WHERE user_id = 'USER_UID';

-- 4. Check if user has any entries in event_members as owner
-- SELECT role FROM event_members WHERE user_id = 'USER_UID' AND role = 'owner';

-- 5. Test permissions query directly
-- SELECT em.event_id, em.role, em.division_id, d.name
-- FROM event_members em
-- LEFT JOIN divisions d ON em.division_id = d.id
-- WHERE em.user_id = 'USER_UID'
-- AND em.status = 'active';

-- 6. Disable RLS temporarily to test (WARNING: enables all users to see all data!)
-- ALTER TABLE event_members DISABLE ROW LEVEL SECURITY;

-- 7. Re-enable RLS after testing
-- ALTER TABLE event_members ENABLE ROW LEVEL SECURITY;
