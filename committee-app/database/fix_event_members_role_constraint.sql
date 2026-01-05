-- ============================================================================
-- FIX EVENT_MEMBERS ROLE CONSTRAINT TO ALLOW INVITATION ROLES
-- ============================================================================
-- The current constraint only allows ('owner', 'admin', 'member')
-- But invitations use roles like 'chair', 'staff', 'division_head'
-- This update allows all invitation roles so they can be stored and mapped during acceptance
-- ============================================================================

-- Drop the old constraint
ALTER TABLE event_members
DROP CONSTRAINT IF EXISTS event_members_role_check;

-- Add the updated constraint to allow all invitation roles
ALTER TABLE event_members
ADD CONSTRAINT event_members_role_check
CHECK (role IN ('owner', 'admin', 'member', 'chair', 'division_head', 'staff'));

COMMIT;

-- ============================================================================
-- HOW TO APPLY THIS FIX:
-- ============================================================================
-- 1. Open Supabase Dashboard
-- 2. Go to SQL Editor
-- 3. Copy and paste the above SQL (from -- Drop the old constraint to CHECK ...)
-- 4. Click RUN
-- 5. Test inviting members by email - it should work now
-- ============================================================================
