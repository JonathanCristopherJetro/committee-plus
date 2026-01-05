-- ============================================================================
-- FIX: Infinite Recursion in event_editors RLS Policies
-- ============================================================================
-- Run this in Supabase SQL Editor to fix the infinite recursion error
-- ============================================================================

-- Step 1: Drop ALL existing policies on event_editors
DROP POLICY IF EXISTS "Users can view editors in their accessible events" ON event_editors;
DROP POLICY IF EXISTS "Users can view editors in their events" ON event_editors;
DROP POLICY IF EXISTS "Chairs can add editors" ON event_editors;
DROP POLICY IF EXISTS "Chairs can invite editors" ON event_editors;
DROP POLICY IF EXISTS "Chairs can update editors" ON event_editors;
DROP POLICY IF EXISTS "Chairs can remove editors" ON event_editors;

-- Step 2: Create non-recursive policies for event_editors

-- SELECT: Users can view editors if they are event creator OR already in event_members
CREATE POLICY "Users can view editors in their events"
  ON event_editors FOR SELECT
  USING (
    -- Option 1: User is the event creator
    EXISTS (
      SELECT 1 FROM events 
      WHERE events.id = event_editors.event_id 
      AND events.created_by = auth.uid()
    )
    OR
    -- Option 2: User is already a member (no recursion - using event_members)
    EXISTS (
      SELECT 1 FROM event_members 
      WHERE event_members.event_id = event_editors.event_id 
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
    OR
    -- Option 3: User is viewing their own editor record
    user_id = auth.uid()
  );

-- INSERT: Only event creators and chairs can add editors
CREATE POLICY "Chairs can invite editors"
  ON event_editors FOR INSERT
  WITH CHECK (
    -- User is the event creator
    EXISTS (
      SELECT 1 FROM events 
      WHERE events.id = event_editors.event_id 
      AND events.created_by = auth.uid()
    )
    OR
    -- User is a chair in event_members
    EXISTS (
      SELECT 1 FROM event_members 
      WHERE event_members.event_id = event_editors.event_id 
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- UPDATE: Only chairs can update editor roles
CREATE POLICY "Chairs can update editors"
  ON event_editors FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM events 
      WHERE events.id = event_editors.event_id 
      AND events.created_by = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM event_members 
      WHERE event_members.event_id = event_editors.event_id 
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- DELETE: Only chairs can remove editors
CREATE POLICY "Chairs can remove editors"
  ON event_editors FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM events 
      WHERE events.id = event_editors.event_id 
      AND events.created_by = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM event_members 
      WHERE event_members.event_id = event_editors.event_id 
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- Step 3: Add missing 'pending' status to event_editors if needed
DO $$
BEGIN
  -- Check if the constraint exists and includes 'pending'
  IF EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage 
    WHERE table_name = 'event_editors' AND column_name = 'status'
  ) THEN
    -- Drop old constraint
    ALTER TABLE event_editors DROP CONSTRAINT IF EXISTS event_editors_status_check;
    
    -- Add new constraint with 'pending' status
    ALTER TABLE event_editors 
    ADD CONSTRAINT event_editors_status_check 
    CHECK (status IN ('active', 'inactive', 'removed', 'pending'));
  END IF;
END $$;

-- Step 4: Fix event_members INSERT policy to allow self-join via event code
DROP POLICY IF EXISTS "Event owners and admins can add members" ON event_members;

CREATE POLICY "Event owners and admins can add members"
  ON event_members FOR INSERT
  WITH CHECK (
    -- Option 1: Event owners/admins can add members
    EXISTS (
      SELECT 1 FROM event_members em
      WHERE em.event_id = event_members.event_id
      AND em.user_id = auth.uid()
      AND em.role IN ('owner', 'admin')
    )
    OR
    -- Option 2: Users can add themselves with pending status (join via event code)
    (
      event_members.user_id = auth.uid() 
      AND event_members.status = 'pending' 
      AND event_members.invite_status = 'pending'
    )
  );

-- Step 5: Backfill missing chair rows for existing event creators
-- This adds the creator as chair in event_editors for events created before the fix
INSERT INTO event_editors (event_id, user_id, role, invited_by_user_id, status)
SELECT 
  e.id as event_id,
  e.created_by as user_id,
  'chair' as role,
  e.created_by as invited_by_user_id,
  'active' as status
FROM events e
WHERE NOT EXISTS (
  SELECT 1 FROM event_editors ee
  WHERE ee.event_id = e.id 
  AND ee.user_id = e.created_by
)
ON CONFLICT (event_id, user_id) DO NOTHING;

-- ============================================================================
-- DONE! RLS policies fixed - no more infinite recursion
-- All existing event creators now have chair role in event_editors
-- ============================================================================
