-- ============================================================================
-- RE-ENABLE RLS AND APPLY CORRECT POLICIES FOR EVENT_MEMBERS
-- ============================================================================
-- RLS was disabled, that's why queries "worked" but app still has issues
-- ============================================================================

-- First, enable RLS if it was disabled
ALTER TABLE event_members ENABLE ROW LEVEL SECURITY;

-- Drop any problematic existing policies (just in case)
DROP POLICY IF EXISTS "Users can view members in their events" ON event_members;
DROP POLICY IF EXISTS "Event owners and admins can add members" ON event_members;
DROP POLICY IF EXISTS "Event owners and admins can update members" ON event_members;
DROP POLICY IF EXISTS "Event owners and admins can remove members" ON event_members;
DROP POLICY IF EXISTS "Users can view members in accessible events" ON event_members;
DROP POLICY IF EXISTS "Authorized users can add members" ON event_members;
DROP POLICY IF EXISTS "Authorized users can update members" ON event_members;
DROP POLICY IF EXISTS "Authorized users can remove members" ON event_members;

-- Now apply the proper non-circular policies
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

CREATE POLICY "Authorized users can add members"
  ON event_members FOR INSERT
  WITH CHECK (
    -- Event owner can add anyone
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_members.event_id
      AND events.created_by = auth.uid()
    ) OR
    -- Active chairs/editors can add members
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_members.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role IN ('chair', 'owner', 'admin')
      AND event_editors.status = 'active'
    ) OR
    -- Users can insert themselves as pending (for join via code)
    (
      event_members.user_id = auth.uid()
      AND event_members.status = 'pending'
    )
  );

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
-- COMMIT AND TEST
-- ============================================================================

COMMIT;

-- Now test: SELECT * FROM event_members WHERE event_id = 'YOUR_EVENT_ID' LIMIT 1;
