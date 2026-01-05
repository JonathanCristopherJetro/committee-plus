-- RELAXED DIVISION REQUIREMENT
-- Make division optional for initial invitations/join to simplify onboarding
-- Chairman can assign divisions later after members have joined
-- Only enforce unique chair constraint

-- Create function to handle member validation (relaxed division requirement)
CREATE OR REPLACE FUNCTION validate_member_assignment()
RETURNS TRIGGER AS $$
BEGIN
  -- For chair role, check that only one chair exists per event
  IF NEW.role = 'chair' THEN
    IF EXISTS (
      SELECT 1 FROM event_members
      WHERE event_id = NEW.event_id
      AND role = 'chair'
      AND status = 'active'
      AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000')
    ) THEN
      RAISE EXCEPTION 'Only one chairman is allowed per event';
    END IF;
  END IF;

  -- Division is optional for invitations/join, chairman can assign later
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for member operations
DROP TRIGGER IF EXISTS validate_member_assignment ON event_members;
CREATE TRIGGER validate_member_assignment
  BEFORE INSERT OR UPDATE ON event_members
  FOR EACH ROW
  EXECUTE FUNCTION validate_member_assignment();

-- Allow members to join without division initially
-- Chairman can assign divisions through the app later

COMMENT ON FUNCTION validate_member_assignment() IS 'Validates member assignments, divisions optional initially';
COMMENT ON TRIGGER validate_member_assignment ON event_members IS 'Triggers member validation with relaxed division requirements';
