-- FINAL PROGRESS FIX - Target specific event and ensure milestone status updates
-- This script specifically fixes milestone progress for the INSPACE 2026 event

SELECT '=== FINAL MILESTONE PROGRESS FIX ===' as action;

-- Step 1: Direct milestone status fix
-- Update milestone status for ALL milestones regardless of sub-milestone structure
UPDATE milestone_items
SET
  -- Calculate progress directly from all tasks under this milestone (including via sub-milestones)
  progress = (
    SELECT
      CASE
        WHEN COUNT(t.id) = 0 THEN 0
        ELSE ROUND((COUNT(CASE WHEN t.status IN ('completed', 'done') THEN 1 END)::DECIMAL / COUNT(t.id)::DECIMAL) * 100)
      END
    FROM milestone_sub_items sm
    LEFT JOIN task_items t ON sm.id = t.sub_milestone_id
    WHERE sm.milestone_id = milestone_items.id
  ),
  status = (
    SELECT
      CASE
        WHEN COUNT(t.id) = 0 THEN 'pending'
        WHEN ROUND((COUNT(CASE WHEN t.status IN ('completed', 'done') THEN 1 END)::DECIMAL / COUNT(t.id)::DECIMAL) * 100) >= 100 THEN 'completed'
        WHEN COUNT(CASE WHEN t.status IN ('completed', 'done', 'in_progress') THEN 1 END) > 0 THEN 'in_progress'
        ELSE 'pending'
      END
    FROM milestone_sub_items sm
    LEFT JOIN task_items t ON sm.id = t.sub_milestone_id
    WHERE sm.milestone_id = milestone_items.id
  ),
  updated_at = NOW()
WHERE section_id IS NOT NULL;

-- Step 2: Verify the fix - show milestone stats for all events
SELECT
  'Post-fix: Milestone status for all events' as info,
  es.title as event_section,
  COUNT(mi.id) as total_milestones,
  COUNT(CASE WHEN mi.status = 'completed' THEN 1 END) as completed_milestones,
  FORMAT('%s/%s completed',
    COUNT(CASE WHEN mi.status = 'completed' THEN 1 END)::TEXT,
    COUNT(mi.id)::TEXT
  ) as progress_summary
FROM milestone_items mi
JOIN event_sections es ON mi.section_id = es.id
GROUP BY es.title
ORDER BY es.title;

-- Step 3: Specific check for INSPACE 2026 event
SELECT
  'INSPACE 2026 Event Milestones' as check,
  mi.id as milestone_id,
  mi.title as milestone_title,
  mi.status as milestone_status,
  mi.progress as milestone_progress,
  COUNT(DISTINCT sm.id) as sub_milestones,
  COUNT(DISTINCT t.id) as total_tasks,
  COUNT(DISTINCT CASE WHEN t.status IN ('completed', 'done') THEN 1 END) as completed_tasks
FROM milestone_items mi
LEFT JOIN milestone_sub_items sm ON mi.id = sm.milestone_id
LEFT JOIN task_items t ON sm.id = t.sub_milestone_id
JOIN event_sections es ON mi.section_id = es.id
JOIN events e ON es.event_id = e.id
WHERE e.name LIKE '%INSPACE%'
GROUP BY mi.id, mi.title, mi.status, mi.progress
ORDER BY mi.progress DESC;

-- Step 4: Force cache-clearing update - make sure all milestones have updated_at timestamp
UPDATE milestone_items
SET updated_at = NOW()
WHERE section_id IS NOT NULL;

SELECT '✅ Milestone progress fix completed!' as result;
SELECT '📊 All milestone statuses should now be updated correctly' as note;
SELECT '🔄 App cache should be cleared to see changes' as final_note;
