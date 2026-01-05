-- ============================================================================
-- EASIEST WAY: One-Click Test Data Generator
-- ============================================================================
-- Just run this entire block in Supabase SQL Editor!
-- No need to copy/paste UUIDs manually
-- ============================================================================

DO $$
DECLARE
  v_user_id UUID;
  v_room_id UUID;
  v_user_email TEXT;
BEGIN
  -- Get the most recent user (usually you!)
  SELECT id, email INTO v_user_id, v_user_email
  FROM auth.users 
  ORDER BY created_at DESC 
  LIMIT 1;
  
  -- Check if we found a user
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No users found in auth.users table!';
  END IF;
  
  RAISE NOTICE '✅ Using user: % (%)', v_user_email, v_user_id;
  
  -- Create test room
  INSERT INTO chat_rooms (name, type, created_by, description)
  VALUES (
    'Test Room - ' || TO_CHAR(NOW(), 'HH24:MI:SS'),
    'group', 
    v_user_id, 
    'Auto-generated test room for integration testing'
  )
  RETURNING id INTO v_room_id;
  
  RAISE NOTICE '✅ Created room ID: %', v_room_id;
  
  -- Add user as participant
  INSERT INTO chat_participants (room_id, user_id, role)
  VALUES (v_room_id, v_user_id, 'admin');
  
  RAISE NOTICE '✅ Added participant';
  
  -- Add test message
  INSERT INTO chat_messages (room_id, sender_id, message, message_type)
  VALUES (
    v_room_id, 
    v_user_id, 
    'Hello! This is a test message created at ' || TO_CHAR(NOW(), 'HH24:MI:SS') || '. If you see this in the app, integration is working! 🎉',
    'text'
  );
  
  RAISE NOTICE '✅ Added test message';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🎉 SUCCESS! Test data created.';
  RAISE NOTICE 'Now check your ChatScreen app!';
  RAISE NOTICE 'Room should appear within 5 seconds (auto-refresh)';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  
END $$;

-- ============================================================================
-- After running this:
-- 1. Go to your app
-- 2. Open ChatScreen
-- 3. Wait up to 5 seconds
-- 4. You should see: "Test Room - HH:MM:SS"
-- ============================================================================

-- Verify it worked:
SELECT 
  r.name,
  r.type,
  r.description,
  r.created_at,
  (SELECT COUNT(*) FROM chat_participants WHERE room_id = r.id) as participants,
  (SELECT COUNT(*) FROM chat_messages WHERE room_id = r.id) as messages
FROM chat_rooms r
ORDER BY r.created_at DESC
LIMIT 5;
