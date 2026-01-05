-- ============================================================================
-- FIX RLS POLICY FOR DIVISIONS - ALLOW EVENT OWNERS TO SEE DIVISIONS
-- ============================================================================
-- Current policy only allows editors to see divisions, but event owners
-- should also be able to see divisions for inviting division heads
-- ============================================================================

-- Drop problematic policy (only allowing editors to see divisions)
DROP POLICY IF EXISTS "Users can view divisions in their events" ON event_divisions;

-- Create new policy allowing event owners and editors to see divisions
CREATE POLICY "Users can view divisions in accessible events"
  ON event_divisions FOR SELECT
  USING (
    -- Event owners can see all divisions in their events
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_divisions.event_id
      AND events.created_by = auth.uid()
    ) OR
    -- Active editors can see divisions in events they're invited to
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_divisions.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.status = 'active'
    ) OR
    -- Active members can see divisions in events they're member of
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = event_divisions.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.status = 'active'
    )
  );

-- Also fix the insert policy to allow event owners to create divisions
DROP POLICY IF EXISTS "Only chairs can manage divisions" ON event_divisions;
CREATE POLICY "Event owners and chairs can manage divisions"
  ON event_divisions FOR ALL
  USING (
    -- Event owners can manage all divisions in their events
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_divisions.event_id
      AND events.created_by = auth.uid()
    ) OR
    -- Chairs can manage divisions in events they're chair of
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_divisions.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role = 'chair'
      AND event_editors.status = 'active'
    )
  );

COMMIT;

-- ============================================================================
-- VERIFICATION QUERY
-- ============================================================================
-- Test the policy by running this query as different users
-- SELECT * FROM event_divisions WHERE event_id = 'YOUR_EVENT_ID';
-- Should return divisions if user is event owner or active editor/member
