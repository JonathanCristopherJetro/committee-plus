-- Diagnostic query to check milestone progress calculation
SELECT
  'DIAGNOSTIC: Milestone Progress Check' as info,
  m.id,
  m.title,
  m.progress as milestone_progress,
  m.status as milestone_status,
  COUNT(DISTINCT sm.id) as sub_milestone_count,
  AVG(sm.progress)::INTEGER as avg_sub_progress,
  COUNT(DISTINCT t.id) as total_tasks,
  COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) as completed_tasks,
  CASE
    WHEN COUNT(DISTINCT sm.id) > 0 AND COUNT(DISTINCT t.id) > 0 THEN
      (COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END)::DECIMAL / COUNT(DISTINCT t.id)::DECIMAL * 100)::INTEGER
    ELSE 0
  END as expected_progress
FROM milestone_items m
LEFT JOIN milestone_sub_items sm ON m.id = sm.milestone_id
LEFT JOIN task_items t ON sm.id = t.sub_milestone_id
WHERE m.id = '42fdcbc8-9029-42f4-b0b7-f03253f29ce2' -- The Coba milestone
GROUP BY m.id, m.title, m.progress, m.status;

-- Check sub-milestones for this milestone
SELECT
  'SUB-MILESTONES for Coba milestone' as info,
  sm.id,
  sm.title,
  sm.progress as sub_progress,
  sm.status as sub_status,
  COUNT(t.id) as tasks_in_sub,
  COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_in_sub
FROM milestone_sub_items sm
LEFT JOIN task_items t ON sm.id = t.sub_milestone_id
WHERE sm.milestone_id = '42fdcbc8-9029-42f4-b0b7-f03253f29ce2'
GROUP BY sm.id, sm.title, sm.progress, sm.status
ORDER BY sm.position;

-- Check actual tasks
SELECT
  'TASKS for Coba milestone' as info,
  t.id,
  sm.title as sub_milestone,
  t.title as task_title,
  t.status as task_status
FROM milestone_sub_items sm
JOIN task_items t ON sm.id = t.sub_milestone_id
WHERE sm.milestone_id = '42fdcbc8-9029-42f4-b0b7-f03253f29ce2'
ORDER BY sm.position, t.position;
