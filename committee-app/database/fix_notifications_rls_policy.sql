-- Fix notifications table RLS policy
-- Run this if you already created the notifications table

-- Drop old policy
DROP POLICY IF EXISTS "Anyone can insert notifications" ON public.notifications;

-- Create new policy that allows authenticated users to insert
CREATE POLICY "Authenticated users can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Verify policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'notifications';
