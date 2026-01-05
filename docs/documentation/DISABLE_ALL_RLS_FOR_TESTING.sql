-- ============================================================================
-- DISABLE ALL RLS FOR CHAT TESTING
-- ============================================================================
-- This will temporarily disable RLS on all tables that cause infinite recursion
-- ONLY FOR DEVELOPMENT/TESTING - Re-enable for production!
-- ============================================================================

-- Disable RLS on chat-related tables
ALTER TABLE chat_rooms DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_message_reactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_typing_indicators DISABLE ROW LEVEL SECURITY;

-- Disable RLS on tables that chat queries might join to
ALTER TABLE events DISABLE ROW LEVEL SECURITY;
ALTER TABLE event_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE divisions DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ RLS DISABLED for testing';
  RAISE NOTICE 'Tables affected:';
  RAISE NOTICE '  - chat_rooms';
  RAISE NOTICE '  - chat_participants';
  RAISE NOTICE '  - chat_messages';
  RAISE NOTICE '  - chat_message_reactions';
  RAISE NOTICE '  - chat_typing_indicators';
  RAISE NOTICE '  - events';
  RAISE NOTICE '  - event_members';
  RAISE NOTICE '  - divisions';
  RAISE NOTICE '  - profiles';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  WARNING: This is for DEVELOPMENT only!';
  RAISE NOTICE '   Re-enable RLS before going to production.';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Next steps:';
  RAISE NOTICE '   1. Restart your app';
  RAISE NOTICE '   2. Open ChatScreen';
  RAISE NOTICE '   3. Chat rooms should load without errors!';
END $$;

-- ============================================================================
-- VERIFY: Check that RLS is disabled
-- ============================================================================

SELECT 
  schemaname,
  tablename,
  CASE 
    WHEN rowsecurity THEN '🔒 ENABLED'
    ELSE '🔓 DISABLED'
  END as rls_status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'chat_rooms',
    'chat_participants', 
    'chat_messages',
    'events',
    'event_members',
    'divisions',
    'profiles'
  )
ORDER BY tablename;

-- Expected output: All should show "🔓 DISABLED"

-- ============================================================================
-- TO RE-ENABLE RLS LATER (for production):
-- ============================================================================

-- ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_participants ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_message_reactions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_typing_indicators ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE events ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE event_members ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE divisions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Then you'll need to create proper, non-recursive policies

-- ============================================================================
-- END
-- ============================================================================
