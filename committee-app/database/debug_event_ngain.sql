-- ============================================================================
-- DEBUG SPECIFIC EVENT: NGAIN
-- ============================================================================
-- Replace 'YOUR_EVENT_ID' with actual UUID of "NGAIN" event
-- ============================================================================

-- Step 1: Find the event UUID by name
SELECT id, name, created_by
FROM events
WHERE name ILIKE '%ngain%';

-- After finding the event ID, use it in the queries below
-- REPLACE 'YOUR_EVENT_ID_HERE' with the actual event ID from above

-- Step 2: Check if divisions exist for this event
SELECT
  'event_divisions_check' as check_type,
  ed.id as division_id,
  ed.name as division_name,
  ed.event_id,
  ed.created_at
FROM event_divisions ed
WHERE ed.event_id = 'YOUR_EVENT_ID_HERE';

-- Step 3: Check who owns this event and their permissions
SELECT
  e.id as event_id,
  e.name,
  e.created_by as event_owner_id,
  p.full_name as owner_name,
  auth.uid() as current_user_id
FROM events e
LEFT JOIN profiles p ON p.id = e.created_by
WHERE e.id = 'YOUR_EVENT_ID_HERE';

-- Step 4: Check what editors exist for this event
SELECT
  ee.id,
  ee.role,
  ee.status,
  ee.division_id,
  p.full_name as editor_name,
  ee.invited_at
FROM event_editors ee
LEFT JOIN profiles p ON p.id = ee.user_id
WHERE ee.event_id = 'YOUR_EVENT_ID_HERE';

-- Step 5: Check members for this event
SELECT
  em.id,
  em.role,
  em.status,
  em.division_id,
  p.full_name as member_name
FROM event_members em
LEFT JOIN profiles p ON p.id = em.user_id
WHERE em.event_id = 'YOUR_EVENT_ID_HERE';

-- Step 6: Test the division query exactly as used in code
-- Replace YOUR_EVENT_ID_HERE and AUTH_UID_HERE
SELECT id, name, description
FROM event_divisions
WHERE event_id = 'YOUR_EVENT_ID_HERE'
  -- Test if current user has access
  AND (
    -- Is event owner
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_divisions.event_id
      AND events.created_by = 'AUTH_UID_HERE'
    ) OR
    -- Is active editor
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_divisions.event_id
      AND event_editors.user_id = 'AUTH_UID_HERE'
      AND event_editors.status = 'active'
    ) OR
    -- Is active member
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = event_divisions.event_id
      AND event_members.user_id = 'AUTH_UID_HERE'
      AND event_members.status = 'active'
    )
  )
ORDER BY name;

COMMIT;

-- ============================================================================
-- QUICK CHECKS
-- ============================================================================

-- Are all required tables present?
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('events', 'event_divisions', 'profiles', 'event_editors', 'event_members');

-- Check RLS policies on event_divisions
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'event_divisions';
