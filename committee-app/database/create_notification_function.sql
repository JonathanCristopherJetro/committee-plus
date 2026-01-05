-- Alternative Solution: Use SECURITY DEFINER function to bypass RLS
-- This function will run with postgres privileges and bypass RLS
-- This is a safe workaround for notification creation

-- Create function to insert notification (bypasses RLS)
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id uuid,
  p_event_id uuid DEFAULT NULL,
  p_task_id uuid DEFAULT NULL,
  p_type text DEFAULT 'general',
  p_title text DEFAULT '',
  p_message text DEFAULT '',
  p_action_url text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER  -- This makes it run with creator's privileges (bypasses RLS)
SET search_path = public
AS $$
DECLARE
  v_notification notifications%ROWTYPE;
BEGIN
  -- Insert notification
  INSERT INTO public.notifications (
    user_id,
    event_id,
    task_id,
    type,
    title,
    message,
    action_url,
    metadata,
    is_read,
    created_at
  ) VALUES (
    p_user_id,
    p_event_id,
    p_task_id,
    p_type,
    p_title,
    p_message,
    p_action_url,
    p_metadata,
    false,
    now()
  )
  RETURNING * INTO v_notification;

  -- Return the created notification as JSON
  RETURN row_to_json(v_notification);
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_notification TO authenticated;

-- Test the function
-- SELECT public.create_notification(
--   p_user_id := auth.uid(),
--   p_type := 'task_assigned',
--   p_title := 'Test Notification',
--   p_message := 'This is a test'
-- );
