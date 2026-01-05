-- Force disable RLS on all tables - simplified
ALTER TABLE events DISABLE ROW LEVEL SECURITY;
ALTER TABLE event_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE event_editors DISABLE ROW LEVEL SECURITY;
ALTER TABLE divisions DISABLE ROW LEVEL SECURITY;
ALTER TABLE tasks DISABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_rooms DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;

-- Verify RLS status
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('events', 'event_members', 'event_editors', 'divisions', 'tasks', 'activity_logs', 'profiles')
ORDER BY tablename;
