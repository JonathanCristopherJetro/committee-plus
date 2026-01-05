-- ============================================================================
-- REMOVE EVENT MEMBER FUNCTION
-- ============================================================================
-- Function to safely remove a member from an event with permission checks
-- Run in Supabase SQL Editor
-- ============================================================================

CREATE OR REPLACE FUNCTION public.remove_event_member(p_member_id uuid, p_remover_id uuid)
RETURNS boolean AS $$
DECLARE
  member_rec RECORD;
  remover_rec RECORD;
  event_name text;
  removed_user_id uuid;
  removed_user_name text;
BEGIN
  -- Get member details
  SELECT em.*, e.name as event_name, e.created_by as event_owner
  INTO member_rec
  FROM event_members em
  JOIN events e ON e.id = em.event_id
  WHERE em.id = p_member_id;

  IF member_rec.id IS NULL THEN
    RETURN false;
  END IF;

  -- Check if remover has permission (must be owner or admin)
  SELECT role INTO remover_rec
  FROM event_members
  WHERE event_id = member_rec.event_id AND user_id = p_remover_id;

  -- Event owner can always remove, or member with chair/admin role
  IF member_rec.event_owner <> p_remover_id AND (remover_rec.role IS NULL OR remover_rec.role NOT IN ('owner', 'admin')) THEN
    RETURN false;
  END IF;

  -- Cannot remove yourself
  IF member_rec.user_id = p_remover_id THEN
    RETURN false;
  END IF;

  -- Cannot remove event owner
  IF member_rec.user_id = member_rec.event_owner THEN
    RETURN false;
  END IF;

  -- Get user info for activity log
  removed_user_id := member_rec.user_id;
  SELECT full_name INTO removed_user_name FROM profiles WHERE id = removed_user_id;

  -- Remove from event_members
  DELETE FROM event_members WHERE id = p_member_id;

  -- Also remove from event_editors if exists (cleanup)
  DELETE FROM event_editors
  WHERE event_id = member_rec.event_id AND user_id = member_rec.user_id;

  -- Log activity
  INSERT INTO activity_logs (event_id, user_id, action, entity_type, entity_id, details)
  VALUES (
    member_rec.event_id,
    p_remover_id,
    'member_removed',
    'member',
    removed_user_id,
    jsonb_build_object(
      'removed_user_name', removed_user_name,
      'removed_user_id', removed_user_id,
      'removed_by', p_remover_id
    )
  );

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permission
GRANT EXECUTE ON FUNCTION public.remove_event_member(uuid, uuid) TO authenticated;

-- ============================================================================
-- IMPORTANT: RUN ALL THESE COMMANDS IN ORDER
-- ============================================================================

-- 1. First, run the function definition above
-- 2. Then run the constraint updates below

-- Fix division head constraint for invitations (allow pending invitations without division)
ALTER TABLE event_editors
DROP CONSTRAINT IF EXISTS division_head_must_have_division;

ALTER TABLE event_editors
ADD CONSTRAINT division_head_must_have_division
CHECK (
  status IN ('pending', 'accepted', 'removed') OR  -- Invitation statuses can have null division
  (role != 'division_head' OR division_id IS NOT NULL)
);

-- ============================================================================
-- VERIFY FUNCTION WORKS: Test with this query after deployment
-- ============================================================================

/*
-- Test accept invitation function
SELECT * FROM event_editors WHERE status = 'pending' LIMIT 1;

-- If there's a pending invitation with role = 'division_head',
-- try accepting it (replace with actual invitation ID)
-- SELECT accept_event_invitation('your-invitation-id'::uuid, 'your-user-id'::uuid);
*/
