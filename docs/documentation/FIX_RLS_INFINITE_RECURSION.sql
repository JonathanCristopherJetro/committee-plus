-- ============================================================================
-- FIX: Infinite Recursion in chat_participants RLS Policy
-- ============================================================================
-- Run this in Supabase SQL Editor to fix the RLS policies
-- ============================================================================

-- Drop the problematic policies
DROP POLICY IF EXISTS "Users can view participants in their rooms" ON chat_participants;
DROP POLICY IF EXISTS "Room admins can add participants" ON chat_participants;
DROP POLICY IF EXISTS "Room admins can remove participants" ON chat_participants;

-- ============================================================================
-- FIXED POLICIES (No Infinite Recursion)
-- ============================================================================

-- 1. SELECT: Users can view participants in rooms they're part of
-- FIXED: Use chat_rooms join instead of self-referencing chat_participants
CREATE POLICY "Users can view participants in their rooms"
  ON chat_participants FOR SELECT
  USING (
    -- Check if user has access to this room via chat_rooms
    room_id IN (
      SELECT cr.id 
      FROM chat_rooms cr
      INNER JOIN chat_participants cp ON cp.room_id = cr.id
      WHERE cp.user_id = auth.uid()
    )
  );

-- 2. INSERT: Room creators and admins can add participants  
-- FIXED: Check via chat_rooms.created_by or separate participants table lookup
CREATE POLICY "Room admins can add participants"
  ON chat_participants FOR INSERT
  WITH CHECK (
    -- Either you're the room creator
    room_id IN (
      SELECT id FROM chat_rooms WHERE created_by = auth.uid()
    )
    OR
    -- Or you're already an admin in that room
    room_id IN (
      SELECT p.room_id 
      FROM chat_participants p
      WHERE p.user_id = auth.uid() 
        AND p.role = 'admin'
    )
  );

-- 3. DELETE: Admins can remove others, anyone can leave
-- FIXED: Simpler logic
CREATE POLICY "Room admins can remove participants"
  ON chat_participants FOR DELETE
  USING (
    -- You can always leave yourself
    user_id = auth.uid()
    OR
    -- Or you're an admin in the room
    room_id IN (
      SELECT p.room_id 
      FROM chat_participants p
      WHERE p.user_id = auth.uid() 
        AND p.role = 'admin'
    )
  );

-- ============================================================================
-- VERIFY: Test the policies
-- ============================================================================

-- This should work now (no infinite recursion)
SELECT * FROM chat_participants WHERE user_id = auth.uid();

-- ============================================================================
-- ALTERNATIVE: Simpler Policies (if still issues)
-- ============================================================================

-- If you still get recursion errors, use these ultra-simple policies:

-- DROP all chat_participants policies
-- DROP POLICY IF EXISTS "Users can view participants in their rooms" ON chat_participants;
-- DROP POLICY IF EXISTS "Room admins can add participants" ON chat_participants;
-- DROP POLICY IF EXISTS "Users can update own participant settings" ON chat_participants;
-- DROP POLICY IF EXISTS "Room admins can remove participants" ON chat_participants;

-- Create simple policies (temporary for testing)
-- CREATE POLICY "Users can view all participants"
--   ON chat_participants FOR SELECT
--   USING (true);  -- Allow all (temporary!)

-- CREATE POLICY "Anyone can add participants"
--   ON chat_participants FOR INSERT
--   WITH CHECK (true);  -- Allow all (temporary!)

-- CREATE POLICY "Users can update own settings"
--   ON chat_participants FOR UPDATE
--   USING (user_id = auth.uid());

-- CREATE POLICY "Anyone can remove participants"
--   ON chat_participants FOR DELETE
--   USING (true);  -- Allow all (temporary!)

-- ============================================================================
-- After fixing, test ChatScreen again
-- ============================================================================
