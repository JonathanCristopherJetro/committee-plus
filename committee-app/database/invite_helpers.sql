-- Helper function to safely get user id by email for invitations
-- Run in Supabase SQL Editor

CREATE OR REPLACE FUNCTION public.get_user_id_by_email(p_email text)
RETURNS uuid AS $$
DECLARE
  uid uuid;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE email = p_email;
  RETURN uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_user_id_by_email(text) TO anon;
GRANT EXECUTE ON FUNCTION public.get_user_id_by_email(text) TO authenticated;