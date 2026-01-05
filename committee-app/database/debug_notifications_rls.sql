-- Debug RLS for notifications table
-- Run this to check RLS status and all policies

-- 1. Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'notifications' AND schemaname = 'public';
-- rowsecurity should be TRUE

-- 2. Check ALL policies on notifications table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'notifications'
ORDER BY cmd, policyname;

-- 3. Test if auth.uid() works
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role,
  (auth.uid() IS NOT NULL) as is_authenticated;

-- 4. Try to manually insert a test notification (will show detailed error)
-- Replace the UUIDs with actual values from your database
/*
INSERT INTO public.notifications (
  user_id,
  event_id,
  type,
  title,
  message,
  is_read
) VALUES (
  auth.uid(),  -- your user id
  '00000000-0000-0000-0000-000000000000',  -- replace with real event_id
  'task_assigned',
  'Test Notification',
  'Testing RLS policy',
  false
);
*/
