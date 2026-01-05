-- ============================================================================
-- CHECK NGAIN DIVISIONS DIRECTLY - BYPASS RLS
-- ============================================================================
-- Event ID: c06b167d-0698-45fe-b35f-a839009b5ee4
-- Owner ID: c8c8775a-0947-4935-96a3-d16355de9377
-- ============================================================================

-- Step 1: Check if divisions actually exist (bypass RLS)
SELECT * FROM event_divisions
WHERE event_id = 'c06b167d-0698-45fe-b35f-a839009b5ee4';

-- Step 2: Check if owner can see them with RLS
SELECT *
FROM event_divisions
WHERE event_id = 'c06b167d-0698-45fe-b35f-a839009b5ee4'
AND (
  EXISTS (
    SELECT 1 FROM events
    WHERE events.id = event_divisions.event_id
    AND events.created_by = 'c8c8775a-0947-4935-96a3-d16355de9377'
  )
);

-- Step 3: Check if owner is actually the owner
SELECT created_by = 'c8c8775a-0947-4935-96a3-d16355de9377' as is_owner
FROM events
WHERE id = 'c06b167d-0698-45fe-b35f-a839009b5ee4';

-- Step 4: Check current RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'event_divisions'
AND cmd = 'SELECT';

-- Step 5: Manual test of the policy logic
WITH test_event AS (
  SELECT id, created_by, name FROM events
  WHERE id = 'c06b167d-0698-45fe-b35f-a839009b5ee4'
)
SELECT ed.*
FROM event_divisions ed
CROSS JOIN test_event te
WHERE ed.event_id = te.id
AND te.created_by = 'c8c8775a-0947-4935-96a3-d16355de9377';

COMMIT;
