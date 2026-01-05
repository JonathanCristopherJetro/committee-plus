-- Fix notifications table RLS policy - Version 2
-- The issue: auth.role() is for database roles, not user authentication
-- Solution: Use auth.uid() IS NOT NULL to check if user is authenticated

-- Drop old policy
DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Anyone can insert notifications" ON public.notifications;

-- Create new policy that allows any authenticated user to insert notifications
-- This is needed because when User A assigns task to User B, 
-- User A needs permission to create notification for User B
CREATE POLICY "Any authenticated user can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Verify the policy
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'notifications';
