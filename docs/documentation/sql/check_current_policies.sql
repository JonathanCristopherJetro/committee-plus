-- ============================================================================
-- CHECK CURRENT RLS POLICIES ON EVENT_MEMBERS
-- ============================================================================
-- This will show exactly what policies currently exist
-- ============================================================================

SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual::text as policy_definition
FROM pg_policies
WHERE tablename = 'event_members'
ORDER BY cmd, policyname;

-- Also check if RLS is enabled
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'event_members' AND schemaname = 'public';

-- ============================================================================
-- EXPECTED GOOD RESULT:
-- ============================================================================
-- You should see these 4 policies:
-- 1. "Users can view members in accessible events" - SELECT policy
-- 2. "Authorized users can add members" - INSERT policy
-- 3. "Authorized users can update members" - UPDATE policy
-- 4. "Authorized users can remove members" - DELETE policy
--
-- If you still see:
-- - "Users can view members in their events" (circular policy)
-- Then the fix wasn't applied properly
-- ============================================================================
