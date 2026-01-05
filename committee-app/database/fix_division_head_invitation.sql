-- ============================================================================
-- FIX EXISTING DIVISION_HEAD INVITATIONS WITHOUT DIVISION_ID
-- ============================================================================
-- This script handles existing division_head invitations that were created
-- without division_id, which violates the constraint when status changes to 'active'
--
-- Run this in Supabase SQL Editor BEFORE accepting any division_head invitations
-- ============================================================================

-- Option 1: Delete problematic pending invitations
-- This removes all pending division_head invitations without division_id
DELETE FROM event_editors
WHERE role = 'division_head'
  AND division_id IS NULL
  AND status = 'pending';

-- Option 2: Alternative - assign a default division (uncomment if preferred)
-- First, find an existing division for the event, or create a default one

/*
-- Get one division per event for assignment
CREATE TEMP TABLE temp_default_divisions AS
SELECT DISTINCT ON (ed.event_id)
  ed.event_id,
  edd.id as division_id
FROM event_editors ed
JOIN event_divisions edd ON edd.event_id = ed.event_id
WHERE ed.role = 'division_head'
  AND ed.division_id IS NULL
ORDER BY ed.event_id, edd.created_at;

-- Update invitations to use default division
UPDATE event_editors
SET division_id = temp_default_divisions.division_id
FROM temp_default_divisions
WHERE event_editors.event_id = temp_default_divisions.event_id
  AND event_editors.role = 'division_head'
  AND event_editors.division_id IS NULL
  AND event_editors.status = 'pending';

-- Clean up temp table
DROP TABLE temp_default_divisions;
*/

-- ============================================================================
-- VERIFICATION QUERIES (run after the fix)
-- ============================================================================

-- Check for remaining problematic invitations
SELECT id, event_id, role, division_id, status
FROM event_editors
WHERE role = 'division_head'
  AND division_id IS NULL;

-- Count pending invitations by role
SELECT role, count(*)
FROM event_editors
WHERE status = 'pending'
GROUP BY role
ORDER BY role;

COMMIT;
