-- ============================================================================
-- QUICK TEST: Chat Integration dengan Supabase
-- ============================================================================
-- Run di Supabase SQL Editor untuk test integrasi
-- Lihat hasilnya di ChatScreen dalam 5 detik (polling)
-- ============================================================================

-- Step 1: Check if tables exist
-- Expected: Should return table names
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE 'chat_%'
ORDER BY table_name;

-- Expected Output:
-- chat_message_reactions
-- chat_messages
-- chat_participants
-- chat_rooms
-- chat_typing_indicators

-- ============================================================================
-- Step 2: Check current user
-- Expected: Should return your user ID
SELECT id, email, created_at 
FROM auth.users 
WHERE id = auth.uid();

-- Note: Copy the user ID for next steps

-- ============================================================================
-- Step 3: Insert test chat room
-- This should appear in ChatScreen within 5 seconds!
-- ============================================================================

-- Option A: Insert group chat
INSERT INTO chat_rooms (name, type, created_by, description)
VALUES (
  'Test Integration Room',
  'group',
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'Testing Supabase integration - should appear in app!'
)
RETURNING *;

-- Option B: Insert multiple test rooms
INSERT INTO chat_rooms (name, type, created_by, description)
VALUES 
  ('Team Alpha', 'group', (SELECT id FROM auth.users WHERE id = auth.uid()), 'Alpha team chat'),
  ('Project Discussion', 'group', (SELECT id FROM auth.users WHERE id = auth.uid()), 'Discuss project'),
  ('General Chat', 'group', (SELECT id FROM auth.users WHERE id = auth.uid()), 'General discussion')
RETURNING *;

-- ============================================================================
-- Step 4: Add yourself as participant (IMPORTANT!)
-- Without this, RLS policies might block the query
-- ============================================================================

-- Get the room_id from Step 3, then:
INSERT INTO chat_participants (room_id, user_id, role)
VALUES (
  (SELECT id FROM chat_rooms WHERE name = 'Test Integration Room' LIMIT 1),
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'admin'
);

-- Or add to all rooms you created:
INSERT INTO chat_participants (room_id, user_id, role)
SELECT id, (SELECT id FROM auth.users WHERE id = auth.uid()), 'admin'
FROM chat_rooms 
WHERE created_by = (SELECT id FROM auth.users WHERE id = auth.uid())
  AND NOT EXISTS (
    SELECT 1 FROM chat_participants 
    WHERE room_id = chat_rooms.id 
      AND user_id = (SELECT id FROM auth.users WHERE id = auth.uid())
  );

-- ============================================================================
-- Step 5: Add test message to room
-- This will update last_message_at and show in preview
-- ============================================================================

INSERT INTO chat_messages (room_id, sender_id, message, message_type)
VALUES (
  (SELECT id FROM chat_rooms WHERE name = 'Test Integration Room' LIMIT 1),
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'Hello! This is a test message from SQL. If you see this in the app, integration is working! 🎉',
  'text'
);

-- ============================================================================
-- Step 6: Verify data (what app should see)
-- This is the same query that getChatRooms() uses
-- ============================================================================

SELECT 
  r.id,
  r.name,
  r.type,
  r.description,
  r.event_id,
  r.division_id,
  r.created_at,
  r.last_message_at,
  
  -- Last message
  (
    SELECT json_build_object(
      'id', m.id,
      'message', m.message,
      'message_type', m.message_type,
      'created_at', m.created_at,
      'sender_id', m.sender_id
    )
    FROM chat_messages m
    WHERE m.room_id = r.id
    ORDER BY m.created_at DESC
    LIMIT 1
  ) as last_message,
  
  -- Participant count
  (SELECT COUNT(*) FROM chat_participants WHERE room_id = r.id) as participants_count,
  
  -- Unread count for current user
  (
    SELECT COUNT(*)
    FROM chat_messages m
    LEFT JOIN chat_participants p ON p.room_id = m.room_id AND p.user_id = auth.uid()
    WHERE m.room_id = r.id 
      AND m.created_at > COALESCE(p.last_read_at, '1970-01-01'::timestamp)
      AND m.sender_id != auth.uid()
  ) as unread_count

FROM chat_rooms r
INNER JOIN chat_participants p ON p.room_id = r.id
WHERE p.user_id = auth.uid()
  AND r.deleted_at IS NULL
ORDER BY r.last_message_at DESC;

-- Expected: Should show all your chat rooms with:
-- - name, type, description
-- - last_message object
-- - participants_count (at least 1)
-- - unread_count (number)

-- ============================================================================
-- Step 7: TEST POLLING - Watch ChatScreen while running this
-- ============================================================================

-- Run this query and immediately check ChatScreen
-- Room should appear within 5 seconds (no manual refresh needed!)
INSERT INTO chat_rooms (name, type, created_by, description)
VALUES (
  'Polling Test ' || TO_CHAR(NOW(), 'HH24:MI:SS'),
  'group',
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'Testing auto-refresh polling'
)
RETURNING *;

-- Add yourself as participant
INSERT INTO chat_participants (room_id, user_id, role)
VALUES (
  (SELECT id FROM chat_rooms ORDER BY created_at DESC LIMIT 1),
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'admin'
);

-- ⏱️ Start timer! Check app now.
-- Expected: New room appears within 5 seconds

-- ============================================================================
-- Step 8: TEST PULL-TO-REFRESH
-- ============================================================================

-- 1. Run this query
INSERT INTO chat_rooms (name, type, created_by, description)
VALUES (
  'Manual Refresh Test ' || TO_CHAR(NOW(), 'HH24:MI:SS'),
  'group',
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'Testing pull-to-refresh'
)
RETURNING id;

-- 2. Add participant (use ID from above)
INSERT INTO chat_participants (room_id, user_id, role)
VALUES (
  (SELECT id FROM chat_rooms ORDER BY created_at DESC LIMIT 1),
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'admin'
);

-- 3. DON'T wait! Immediately swipe down in ChatScreen
-- Expected: New room appears instantly

-- ============================================================================
-- Step 9: TEST UPDATE (Message appears)
-- ============================================================================

-- Update last_message_at by adding new message
INSERT INTO chat_messages (room_id, sender_id, message, message_type)
VALUES (
  (SELECT id FROM chat_rooms WHERE name LIKE 'Test Integration%' LIMIT 1),
  (SELECT id FROM auth.users WHERE id = auth.uid()),
  'Updated message at ' || TO_CHAR(NOW(), 'HH24:MI:SS'),
  'text'
);

-- Expected in ChatScreen:
-- - Room moves to top (sorted by last_message_at)
-- - Last message preview updates
-- - Time updates
-- - Happens within 5 seconds

-- ============================================================================
-- Step 10: Cleanup test data (optional)
-- ============================================================================

-- Delete test rooms
DELETE FROM chat_rooms 
WHERE name LIKE '%Test%' 
  OR name LIKE '%Polling%'
  OR name LIKE '%Manual Refresh%';

-- This will cascade delete:
-- - chat_participants
-- - chat_messages
-- - chat_message_reactions

-- ============================================================================
-- TROUBLESHOOTING QUERIES
-- ============================================================================

-- Check RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename LIKE 'chat_%'
ORDER BY tablename, policyname;

-- Check if current user has access
SELECT 
  'chat_rooms' as table_name,
  (SELECT COUNT(*) FROM chat_rooms) as total_rows,
  (
    SELECT COUNT(*) 
    FROM chat_rooms r
    INNER JOIN chat_participants p ON p.room_id = r.id
    WHERE p.user_id = auth.uid()
  ) as accessible_rows;

-- Check participant status
SELECT r.name, p.role, p.joined_at, p.last_read_at
FROM chat_participants p
JOIN chat_rooms r ON r.id = p.room_id
WHERE p.user_id = auth.uid();

-- Check messages
SELECT r.name, m.message, m.created_at
FROM chat_messages m
JOIN chat_rooms r ON r.id = m.room_id
JOIN chat_participants p ON p.room_id = r.id
WHERE p.user_id = auth.uid()
ORDER BY m.created_at DESC
LIMIT 10;

-- ============================================================================
-- SUCCESS INDICATORS ✅
-- ============================================================================

-- Your integration is WORKING if:
-- ✅ Step 3 insert → Appears in ChatScreen within 5 seconds
-- ✅ Step 6 query returns data (same as what app shows)
-- ✅ Step 7 polling test → Auto-appears without manual refresh
-- ✅ Step 8 pull-to-refresh → Instant update
-- ✅ Step 9 new message → Room moves to top, preview updates

-- Your integration is NOT WORKING if:
-- ❌ Data never appears in app
-- ❌ Only appears after app restart
-- ❌ Pull-to-refresh doesn't work
-- ❌ No automatic updates (polling not working)

-- ============================================================================
-- END OF QUICK TEST
-- ============================================================================
