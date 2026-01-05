-- Add event creators as owners in event_members if they don't exist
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

SELECT 'Event creators added as owners' as message, COUNT(*) as creators_added
FROM (
  SELECT e.id
  FROM events e
  WHERE NOT EXISTS (
    SELECT 1 FROM event_members em
    WHERE em.event_id = e.id AND em.user_id = e.created_by
  )
) added;
