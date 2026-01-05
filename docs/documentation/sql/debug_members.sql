-- Check if event creators are in event_members table as owners
SELECT
  e.id as event_id,
  e.name as event_name,
  e.created_by,
  p.full_name as creator_name,
  em.role,
  em.status,
  COUNT(em.id) OVER (PARTITION BY e.id) as total_members
FROM events e
LEFT JOIN profiles p ON e.created_by = p.id
LEFT JOIN event_members em ON e.id = em.event_id AND e.created_by = em.user_id
WHERE em.role = 'owner' OR em.role IS NULL
ORDER BY e.created_at DESC;
