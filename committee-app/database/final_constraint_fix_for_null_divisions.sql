-- ============================================================================
-- FINAL FIX: ALLOW NULL DIVISION_ID FOR ALL DIVISION_HEAD STATUSES
-- ============================================================================
-- Since we simplified the flow to assign divisions after acceptance,
-- allow division_head to have null division_id in all statuses
-- ============================================================================

-- Drop the strict constraint
ALTER TABLE event_editors
DROP CONSTRAINT IF EXISTS division_head_must_have_division_updated;

-- Add relaxed constraint - division_head can have null division_id
ALTER TABLE event_editors
ADD CONSTRAINT division_head_must_have_division_relaxed
CHECK (
  role != 'division_head'
  OR status IN ('pending', 'invited', 'accepted', 'active')
);

COMMIT;

-- ============================================================================
-- TEST THE FIX
-- ============================================================================

-- This should work now (division_head with null division_id, any status)
-- INSERT INTO event_editors (event_id, user_id, role, division_id, invited_by_user_id, status)
-- VALUES ('test-event', 'test-user', 'division_head', NULL, 'test-inviter', 'pending');

-- Check existing data
SELECT id, role, status, division_id, event_id
FROM event_editors
WHERE role = 'division_head'
ORDER BY status, created_at DESC
LIMIT 5;

COMMIT;
