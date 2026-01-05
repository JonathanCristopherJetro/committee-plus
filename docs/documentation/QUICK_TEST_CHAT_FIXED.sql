-- ============================================================================
-- QUICK TEST: Chat Integration (FIXED VERSION)
-- ============================================================================
-- IMPORTANT: Run di Supabase SQL Editor
-- auth.uid() returns NULL in SQL Editor, so we need to get user ID first
-- ============================================================================

-- ============================================================================
-- STEP 1: Get Your User ID
-- ============================================================================
-- Run this first to get your user ID
SELECT id, email, created_at 
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;

-- Copy the user ID you want to use from the results above
-- Example: a542a466-332a-4bc2-a7ea-bc71034f4db4

-- ============================================================================
-- STEP 2: Create Test Chat Room
-- ============================================================================
-- REPLACE '<your_user_id>' with the actual UUID from Step 1

INSERT INTO chat_rooms (name, type, created_by, description)
VALUES (
  'Test Room', 
  'group', 
  '<your_user_id>',  -- ⚠️ REPLACE THIS with your actual user ID!
  'Testing FK fix'
)
RETURNING id, name, type, created_by, created_at;

-- Example:
-- INSERT INTO chat_rooms (name, type, created_by, description)
-- VALUES (
--   'Test Room', 
--   'group', 
--   'a542a466-332a-4bc2-a7ea-bc71034f4db4',
--   'Testing FK fix'
-- )
-- RETURNING id, name, type, created_by, created_at;

-- ============================================================================
-- STEP 3: Add Yourself as Participant
-- ============================================================================
-- Get the room_id from Step 2 result, then run:

INSERT INTO chat_participants (room_id, user_id, role)
VALUES (
  '<room_id_from_step_2>',  -- ⚠️ REPLACE with room ID from step 2
  '<your_user_id>',          -- ⚠️ REPLACE with your user ID
  'admin'
)
RETURNING *;

-- Example:
-- INSERT INTO chat_participants (room_id, user_id, role)
-- VALUES (
--   '12345678-1234-1234-1234-123456789012',
--   'a542a466-332a-4bc2-a7ea-bc71034f4db4',
--   'admin'
-- )
-- RETURNING *;

-- ============================================================================
-- STEP 4: Add Test Message
-- ============================================================================

INSERT INTO chat_messages (room_id, sender_id, message, message_type)
VALUES (
  '<room_id_from_step_2>',  -- ⚠️ REPLACE with room ID
  '<your_user_id>',          -- ⚠️ REPLACE with your user ID
  'Hello! This is a test message. If you see this in ChatScreen, integration is working! 🎉',
  'text'
)
RETURNING *;

-- ============================================================================
-- STEP 5: Verify Data
-- ============================================================================

-- Check chat rooms
SELECT * FROM chat_rooms 
WHERE created_by = '<your_user_id>'  -- ⚠️ REPLACE
ORDER BY created_at DESC;

-- Check participants
SELECT 
  p.*,
  r.name as room_name
FROM chat_participants p
JOIN chat_rooms r ON r.id = p.room_id
WHERE p.user_id = '<your_user_id>'  -- ⚠️ REPLACE
ORDER BY p.joined_at DESC;

-- Check messages
SELECT 
  m.*,
  r.name as room_name
FROM chat_messages m
JOIN chat_rooms r ON r.id = m.room_id
WHERE m.sender_id = '<your_user_id>'  -- ⚠️ REPLACE
ORDER BY m.created_at DESC;

-- ============================================================================
-- ALTERNATIVE: One-Step Insert (Easier!)
-- ============================================================================

-- This method uses a subquery to get user ID and inserts everything at once
-- Just run this entire block:

DO $$
DECLARE
  v_user_id UUID;
  v_room_id UUID;
BEGIN
  -- Get first user (or replace with specific email)
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE email = 'your-email@example.com'  -- ⚠️ REPLACE with your email
  LIMIT 1;
  
  -- Or get any user if you don't know email:
  -- SELECT id INTO v_user_id FROM auth.users ORDER BY created_at DESC LIMIT 1;
  
  -- Create room
  INSERT INTO chat_rooms (name, type, created_by, description)
  VALUES ('Test Room', 'group', v_user_id, 'Auto-generated test room')
  RETURNING id INTO v_room_id;
  
  -- Add participant
  INSERT INTO chat_participants (room_id, user_id, role)
  VALUES (v_room_id, v_user_id, 'admin');
  
  -- Add message
  INSERT INTO chat_messages (room_id, sender_id, message, message_type)
  VALUES (v_room_id, v_user_id, 'Test message from SQL!', 'text');
  
  RAISE NOTICE 'Created room ID: %', v_room_id;
  RAISE NOTICE 'User ID: %', v_user_id;
END $$;

-- ============================================================================
-- STEP 6: Test in App
-- ============================================================================

-- After running the queries above:
-- 1. Open ChatScreen in your app
-- 2. Wait 5 seconds (auto-refresh polling)
-- 3. You should see "Test Room" appear!
-- 4. Click on it (will show TODO message for now)

-- ✅ If room appears → Integration is WORKING!
-- ❌ If room doesn't appear → Check:
--    - User is logged in
--    - User ID matches the one used in SQL
--    - RLS policies allow access

-- ============================================================================
-- CLEANUP (Optional)
-- ============================================================================

-- Delete test room and all related data
DELETE FROM chat_rooms 
WHERE name LIKE 'Test Room%' 
  AND created_by = '<your_user_id>';  -- ⚠️ REPLACE

-- This will cascade delete:
-- - chat_participants
-- - chat_messages
-- - chat_message_reactions

-- ============================================================================
-- TROUBLESHOOTING
-- ============================================================================

-- Problem: "null value in column created_by"
-- Solution: auth.uid() doesn't work in SQL Editor. Use explicit user ID.

-- Problem: "No room appears in app"
-- Check 1: Verify user is participant
SELECT * FROM chat_participants WHERE user_id = '<your_user_id>';

-- Check 2: Verify RLS policies allow access
SELECT * FROM chat_rooms WHERE id = '<room_id>';

-- Check 3: Check app console logs
-- Should see: "Fetching chat rooms for user: <user_id>"

-- Problem: "Error in app console"
-- Check app logs for specific error message

-- ============================================================================
-- EXPECTED RESULTS
-- ============================================================================

-- After Step 2:
-- id: <UUID>
-- name: Test Room
-- type: group
-- created_by: <your_user_id>
-- description: Testing FK fix

-- After Step 3:
-- room_id: <room_id>
-- user_id: <your_user_id>
-- role: admin
-- joined_at: <timestamp>

-- After Step 4:
-- message: Hello! This is a test message...
-- room_id: <room_id>
-- sender_id: <your_user_id>

-- In App (ChatScreen):
-- ┌─────────────────────────────┐
-- │ 💬 Test Room               │
-- │ 👨‍👩‍👧‍👦 Group                   │
-- │ Hello! This is a test... 1m│
-- └─────────────────────────────┘

-- ============================================================================
-- END OF QUICK TEST
-- ============================================================================
