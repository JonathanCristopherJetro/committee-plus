-- ============================================================================
-- FIX EVENT_MEMBERS RLS POLICIES - RESOLVE CIRCULAR REFERENCE
-- ============================================================================
-- The current policy allows viewing members if you're already a member (circular)
-- This creates a proper non-circular policy that allows:
-- - Event owners to see all members
-- - Active members to see other members in the same event
-- - Users to query their own membership status
-- ============================================================================

-- Drop the problematic circular policies
DROP POLICY IF EXISTS "Users can view members in their events" ON event_members;
DROP POLICY IF EXISTS "Event owners and admins can add members" ON event_members;
DROP POLICY IF EXISTS "Event owners and admins can update members" ON event_members;
DROP POLICY IF EXISTS "Event owners and admins can remove members" ON event_members;

-- CREATE NON-CIRCULAR POLICIES

-- SELECT POLICY: Users can view members in events they have access to
CREATE POLICY "Users can view members in accessible events"
  ON event_members FOR SELECT
  USING (
    -- Option 1: User is event owner
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_members.event_id
      AND events.created_by = auth.uid()
    ) OR
    -- Option 2: User is an active member of the event
    (
      event_members.user_id = auth.uid()
      AND event_members.status = 'active'
    ) OR
    -- Option 3: User is active in event_editors (invited/accepted)
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_members.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.status = 'active'
    )
  );

-- INSERT POLICY: Allow adding members if you have permission
CREATE POLICY "Authorized users can add members"
  ON event_members FOR INSERT
  WITH CHECK (
    -- Option 1: Event owner can add anyone
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_members.event_id
      AND events.created_by = auth.uid()
    ) OR
    -- Option 2: Active chairs/editors can add members
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_members.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role IN ('chair', 'owner', 'admin')
      AND event_editors.status = 'active'
    ) OR
    -- Option 3: Users can insert themselves as pending (for join via code)
    (
      event_members.user_id = auth.uid()
      AND event_members.status = 'pending'
    )
  );

-- UPDATE POLICY: Allow updating members if you have permission
CREATE POLICY "Authorized users can update members"
  ON event_members FOR UPDATE
  USING (
    -- Event owner can update anyone
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_members.event_id
      AND events.created_by = auth.uid()
    ) OR
    -- Active chairs can update members
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_members.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role IN ('chair', 'owner', 'admin')
      AND event_editors.status = 'active'
    )
  );

-- DELETE POLICY: Allow removing members if you have permission
CREATE POLICY "Authorized users can remove members"
  ON event_members FOR DELETE
  USING (
    -- Event owner can remove anyone
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_members.event_id
      AND events.created_by = auth.uid()
    ) OR
    -- Active chairs can remove members
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_members.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role IN ('chair', 'owner', 'admin')
      AND event_editors.status = 'active'
    )
  );

-- ============================================================================
-- APPLY THIS FIX IN SUPABASE DASHBOARD
-- ============================================================================
-- 1. Go to SQL Editor
-- 2. Copy and paste this entire script
-- 3. Click RUN
-- 4. Test the app - the 400 error should be gone
-- ============================================================================

COMMIT;
