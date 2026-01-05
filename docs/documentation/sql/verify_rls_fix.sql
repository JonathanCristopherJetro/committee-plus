-- ============================================================================
-- VERIFY RLS POLICIES FIX - CHECK IF EVENT_MEMBERS QUERIES WORK
-- ============================================================================
-- Run this in Supabase SQL Editor to verify the RLS fix is working
-- ============================================================================

-- 1. Check current RLS policies on event_members
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'event_members'
ORDER BY cmd, policyname;

-- 2. Check if RLS is still enabled
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'event_members' AND schemaname = 'public';

-- 3. Test basic query (replace YOUR_EVENT_ID with an actual event ID)
-- This should work if RLS policies are fixed
-- SELECT COUNT(*) as member_count FROM event_members WHERE event_id = 'YOUR_EVENT_ID';

-- 4. Check if event_members has data
SELECT
  COUNT(*) as total_members,
  event_id,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT CASE WHEN status = 'active' THEN user_id END) as active_users
FROM event_members
GROUP BY event_id
ORDER BY event_id;

-- 5. Check event_editors data (fallback table)
SELECT
  COUNT(*) as total_editors,
  event_id,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT CASE WHEN status = 'active' THEN user_id END) as active_editors
FROM event_editors
GROUP BY event_id
ORDER BY event_id;

-- 6. Check events and their creators
SELECT
  e.id as event_id,
  e.name,
  e.created_by,
  COUNT(em.id) as member_count,
  COUNT(ee.id) as editor_count
FROM events e
LEFT JOIN event_members em ON e.id = em.event_id
LEFT JOIN event_editors ee ON e.id = ee.event_id
GROUP BY e.id, e.name, e.created_by
ORDER BY e.created_at DESC;

-- 7. If policies are still circular, this query will show members for your event
-- Replace YOUR_EVENT_ID and YOUR_USER_ID
-- SELECT * FROM event_members
-- WHERE event_id = 'YOUR_EVENT_ID::uuid'
-- AND (user_id = 'YOUR_USER_ID::uuid' OR status = 'active');

-- ============================================================================
-- EXPECTED RESULTS AFTER FIX:
-- ============================================================================
-- 1. RLS policies should show:
--    - "Users can view members in accessible events" (SELECT)
--    - "Authorized users can add members" (INSERT)
--    - "Authorized users can update members" (UPDATE)
--    - "Authorized users can remove members" (DELETE)
--
-- 2. Basic COUNT queries should return without 400 error
--
-- 3. If you still get 400 errors, the fix wasn't applied properly
-- ============================================================================
