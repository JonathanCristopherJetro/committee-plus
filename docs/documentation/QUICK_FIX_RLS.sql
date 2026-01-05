-- ============================================================================
-- QUICK FIX: Temporarily Disable RLS for Testing
-- ============================================================================
-- This will allow you to test ChatScreen without RLS blocking
-- WARNING: Only for development/testing! Re-enable for production
-- ============================================================================

-- Option 1: Disable RLS entirely (EASIEST for testing)
-- ============================================================================
ALTER TABLE chat_participants DISABLE ROW LEVEL SECURITY;

-- Test now - ChatScreen should work!
-- To re-enable later:
-- ALTER TABLE chat_participants ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Option 2: Create permissive policies (Better than Option 1)
-- ============================================================================

-- First, drop all existing policies
DROP POLICY IF EXISTS "Users can view participants in their rooms" ON chat_participants;
DROP POLICY IF EXISTS "Room admins can add participants" ON chat_participants;
DROP POLICY IF EXISTS "Users can update own participant settings" ON chat_participants;
DROP POLICY IF EXISTS "Room admins can remove participants" ON chat_participants;

-- Create simple, permissive policies (for development)
CREATE POLICY "allow_select_participants"
  ON chat_participants FOR SELECT
  USING (true);  -- Allow all reads

CREATE POLICY "allow_insert_participants"
  ON chat_participants FOR INSERT
  WITH CHECK (true);  -- Allow all inserts

CREATE POLICY "allow_update_own_participant"
  ON chat_participants FOR UPDATE
  USING (user_id = auth.uid());  -- Only update own settings

CREATE POLICY "allow_delete_participants"
  ON chat_participants FOR DELETE
  USING (true);  -- Allow all deletes

-- RLS still enabled, but policies are permissive
-- This is safer than completely disabling RLS

-- ============================================================================
-- After running ONE of the options above, test ChatScreen
-- ============================================================================

-- Verify you can query participants now:
SELECT * FROM chat_participants LIMIT 10;

-- This should work without infinite recursion error!
