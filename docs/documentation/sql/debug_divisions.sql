-- Check if divisions exist in database
SELECT
  d.id,
  d.name,
  d.event_id,
  e.name as event_name,
  COUNT(em.id) as member_count
FROM divisions d
LEFT JOIN events e ON d.event_id = e.id
LEFT JOIN event_members em ON d.id = em.division_id
GROUP BY d.id, d.name, d.event_id, e.name
ORDER BY d.created_at DESC;

-- Check event_divisions specifically (if different table exists)
SELECT
  count(*) as division_count,
  event_id
FROM event_divisions
GROUP BY event_id;
