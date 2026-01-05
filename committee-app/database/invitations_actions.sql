-- Accept/Decline invitation helpers
-- Run in Supabase SQL Editor

CREATE OR REPLACE FUNCTION public.accept_event_invitation(p_invitation_id uuid, p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  rec RECORD;
  new_role text;
  has_members_status boolean;
  has_members_joined_at boolean;
  has_editors_status boolean;
  user_email text;
  meta jsonb;
  full_name text;
BEGIN
  SELECT id, event_id, user_id, role, status INTO rec
  FROM event_editors WHERE id = p_invitation_id;

  IF rec.id IS NULL THEN
    RETURN false;
  END IF;

  IF rec.user_id <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Detect columns to avoid errors on differing schemas
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'event_members' AND column_name = 'status'
  ) INTO has_members_status;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'event_members' AND column_name = 'joined_at'
  ) INTO has_members_joined_at;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'event_editors' AND column_name = 'status'
  ) INTO has_editors_status;

  -- Activate editor (update status to accepted to avoid constraint issues)
  IF has_editors_status THEN
    UPDATE event_editors SET status = 'accepted', updated_at = NOW()
    WHERE id = p_invitation_id;
  ELSE
    UPDATE event_editors SET updated_at = NOW()
    WHERE id = p_invitation_id;
  END IF;

  -- Ensure a profile exists for the user to satisfy FK to profiles(id)
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = rec.user_id) THEN
    SELECT u.email, u.raw_user_meta_data INTO user_email, meta
    FROM auth.users u WHERE u.id = rec.user_id;
    full_name := COALESCE(meta->>'full_name', user_email, 'User');
    INSERT INTO profiles(id, full_name, updated_at)
    VALUES (rec.user_id, COALESCE(full_name, 'User'), NOW())
    ON CONFLICT (id) DO NOTHING;
  END IF;

  new_role := CASE
    WHEN rec.role = 'chair' THEN 'admin'
    WHEN rec.role = 'division_head' THEN 'admin'  -- Division Head becomes admin for now (no specific division)
    WHEN rec.role = 'staff' THEN 'member'
    ELSE 'member'
  END;

  -- For division heads, we allow null division_id for now - will assign later if needed

  -- Upsert membership without relying on unique constraints
  IF EXISTS (SELECT 1 FROM event_members WHERE event_id = rec.event_id AND user_id = rec.user_id) THEN
    IF has_members_status AND has_members_joined_at THEN
      UPDATE event_members 
      SET role = new_role, status = 'active', joined_at = COALESCE(joined_at, NOW())
      WHERE event_id = rec.event_id AND user_id = rec.user_id;
    ELSIF has_members_status THEN
      UPDATE event_members 
      SET role = new_role, status = 'active'
      WHERE event_id = rec.event_id AND user_id = rec.user_id;
    ELSE
      UPDATE event_members 
      SET role = new_role
      WHERE event_id = rec.event_id AND user_id = rec.user_id;
    END IF;
  ELSE
    IF has_members_status AND has_members_joined_at THEN
      INSERT INTO event_members(event_id, user_id, role, status, joined_at)
      VALUES (rec.event_id, rec.user_id, new_role, 'active', NOW());
    ELSIF has_members_status THEN
      INSERT INTO event_members(event_id, user_id, role, status)
      VALUES (rec.event_id, rec.user_id, new_role, 'active');
    ELSE
      INSERT INTO event_members(event_id, user_id, role)
      VALUES (rec.event_id, rec.user_id, new_role);
    END IF;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.accept_event_invitation(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.decline_event_invitation(p_invitation_id uuid, p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  rec RECORD;
BEGIN
  SELECT id, event_id, user_id, status INTO rec
  FROM event_editors WHERE id = p_invitation_id;

  IF rec.id IS NULL THEN
    RETURN false;
  END IF;

  IF rec.user_id <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE event_editors SET status = 'removed', updated_at = NOW()
  WHERE id = p_invitation_id;

  DELETE FROM event_members WHERE event_id = rec.event_id AND user_id = rec.user_id;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.decline_event_invitation(uuid, uuid) TO authenticated;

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

GRANT EXECUTE ON FUNCTION public.remove_event_member(uuid, uuid) TO authenticated;
