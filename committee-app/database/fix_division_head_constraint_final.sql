-- ============================================================================
-- FIX DIVISION_HEAD CONSTRAINT TO ALLOW NULL FOR ACCEPTED INVITATIONS
-- ============================================================================
-- Allow division_head with null division_id after acceptance
-- But require division_id for new pending invitations
-- ============================================================================

-- Drop the current constraint
ALTER TABLE event_editors
DROP CONSTRAINT IF EXISTS division_head_must_have_division;

-- Add updated constraint allowing null division_id for accepted division_heads
ALTER TABLE event_editors
ADD CONSTRAINT division_head_must_have_division_updated
CHECK (
  -- Allow any role that's not division_head
  role != 'division_head'
  OR (
    -- For division_head:
    -- If status is pending/invited, must have division_id (for new invites)
    -- If status is accepted/active, division_id can be null (assigned later)
    (status IN ('pending', 'invited') AND division_id IS NOT NULL)
    OR status IN ('accepted', 'active')
  )
);

COMMIT;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Check existing data
SELECT id, role, status, division_id
FROM event_editors
WHERE role = 'division_head'
ORDER BY status, created_at DESC;

-- Test constraint with sample data
-- This should work (accepted division_head with null division_id):
-- UPDATE event_editors SET status = 'accepted' WHERE role = 'division_head';
