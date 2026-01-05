-- Create a function to automatically add event creator as owner
CREATE OR REPLACE FUNCTION add_event_creator_as_owner()
RETURNS TRIGGER AS $$
BEGIN
  -- Add the event creator as an owner member
  INSERT INTO event_members (event_id, user_id, role, status, joined_at)
  VALUES (NEW.id, NEW.created_by, 'owner', 'active', NEW.created_at)
  ON CONFLICT (event_id, user_id) DO NOTHING; -- Prevent duplicate insertions

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger to call the function when events are inserted
CREATE OR REPLACE TRIGGER auto_add_creator_as_owner
  AFTER INSERT ON events
  FOR EACH ROW
  EXECUTE FUNCTION add_event_creator_as_owner();

-- Now add missing creators for existing events
INSERT INTO event_members (event_id, user_id, role, status, joined_at)
SELECT
  e.id as event_id,
  e.created_by as user_id,
  'owner' as role,
  'active' as status,
  e.created_at as joined_at
FROM events e
WHERE NOT EXISTS (
  SELECT 1 FROM event_members em
  WHERE em.event_id = e.id AND em.user_id = e.created_by
);

-- Verify the addition
SELECT 'Auto-trigger setup complete. Missing creators added.' as status, COUNT(*) as total_creators_added
FROM (
  SELECT DISTINCT e.created_by
  FROM events e
  INNER JOIN event_members em ON e.id = em.event_id AND e.created_by = em.user_id
  WHERE em.role = 'owner'
) creators;
