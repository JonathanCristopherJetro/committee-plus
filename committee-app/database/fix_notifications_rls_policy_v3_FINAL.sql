-- COMPLETE FIX for RLS Policy 42501 - Notifications Table
-- This is the ultimate fix that should work

-- Step 1: Drop ALL existing policies
DROP POLICY IF EXISTS "Anyone can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Any authenticated user can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can insert notifications" ON public.notifications;

-- Step 2: Make sure RLS is enabled
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Step 3: Create the correct INSERT policy
-- This policy allows any logged-in user to create notifications for anyone
-- This is necessary because when User A assigns task to User B,
-- User A needs to create a notification for User B
CREATE POLICY "Enable insert for authenticated users"
  ON public.notifications
  FOR INSERT
  TO authenticated  -- Important: specify the role
  WITH CHECK (true);  -- Allow insert for any authenticated user

-- Step 4: Verify all policies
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
ORDER BY cmd;

-- Expected output for INSERT policy:
-- policyname: "Enable insert for authenticated users"
-- roles: {authenticated}
-- cmd: INSERT
-- with_check: true
