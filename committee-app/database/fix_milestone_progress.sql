-- =============================================================================
-- FIX MILESTONE PROGRESS SCRIPT
-- =============================================================================
-- Purpose: Recalculate and fix milestone progress that isn't updating correctly
-- Issue: Milestone progress shows 0/9 completed when it should be 8/9
-- =============================================================================

BEGIN;

-- =============================================================================
-- Step 1: ANALYSIS - Show current state before fixes
-- =============================================================================

-- Show current milestone progress and status
SELECT 'BEFORE FIX: Current milestone status' as info;
SELECT
  m.id,
  m.title,
  m.progress as current_progress,
  m.status as current_status,
  COUNT(DISTINCT t.id) as total_tasks,
  COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) as completed_tasks,
  CASE
    WHEN COUNT(DISTINCT sm.id) > 0 AND COUNT(DISTINCT t.id) > 0 THEN
      (COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END)::DECIMAL / COUNT(DISTINCT t.id)::DECIMAL * 100)::INTEGER
    ELSE 0
  END as calculated_progress
FROM milestone_items m
LEFT JOIN milestone_sub_items sm ON m.id = sm.milestone_id
LEFT JOIN task_items t ON sm.id = t.sub_milestone_id
WHERE m.section_id IS NOT NULL
GROUP BY m.id, m.title, m.progress, m.status
ORDER BY m.id;

-- =============================================================================
-- Step 2: FIX PROGRESS FOR SUB-MILESTONES FIRST
-- =============================================================================

-- Update sub-milestone progress to match actual task completion
UPDATE milestone_sub_items
SET progress = (
  SELECT
    CASE
      WHEN COUNT(t.id) = 0 THEN 0
      ELSE (COUNT(CASE WHEN t.status = 'completed' THEN 1 END)::DECIMAL / COUNT(t.id)::DECIMAL * 100)::INTEGER
    END
  FROM task_items t
  WHERE t.sub_milestone_id = milestone_sub_items.id
),
status = (
  SELECT
    CASE
      WHEN COUNT(t.id) = 0 THEN 'pending'
      WHEN COUNT(CASE WHEN t.status = 'completed' THEN 1 END)::DECIMAL / NULLIF(COUNT(t.id), 0)::DECIMAL >= 1.0 THEN 'completed'
      WHEN COUNT(CASE WHEN t.status IN ('in_progress', 'completed') THEN 1 END) > 0 THEN 'in_progress'
      ELSE 'pending'
    END
  FROM task_items t
  WHERE t.sub_milestone_id = milestone_sub_items.id
),
updated_at = NOW()
WHERE EXISTS (
  SELECT 1 FROM task_items t
  WHERE t.sub_milestone_id = milestone_sub_items.id
  AND t.status IN ('completed', 'in_progress', 'pending')
);

-- =============================================================================
-- Step 3: FIX PROGRESS FOR MILESTONES
-- =============================================================================

-- Update milestone progress and status based on sub-milestones
UPDATE milestone_items
SET progress = (
  SELECT
    CASE
      WHEN COUNT(sm.id) = 0 THEN 0
      ELSE AVG(sm.progress)::INTEGER
    END
  FROM milestone_sub_items sm
  WHERE sm.milestone_id = milestone_items.id
),
status = (
  SELECT
    CASE
      WHEN COUNT(sm.id) = 0 THEN 'pending'
      WHEN AVG(sm.progress) >= 100 THEN 'completed'
      WHEN AVG(sm.progress) > 0 THEN 'in_progress'
      ELSE 'pending'
    END
  FROM milestone_sub_items sm
  WHERE sm.milestone_id = milestone_items.id
),
updated_at = NOW()
WHERE id IN (
  SELECT DISTINCT milestone_id
  FROM milestone_sub_items
  WHERE EXISTS (
    SELECT 1 FROM task_items t
    WHERE t.sub_milestone_id = milestone_sub_items.id
  )
);

-- =============================================================================
-- Step 4: HANDLE MILESTONES WITH NO SUB-MILESTONES (DIRECT TASKS)
-- =============================================================================

-- For any milestones with direct tasks (edge case), set progress to 0
UPDATE milestone_items
SET progress = 0,
    status = 'pending',
    updated_at = NOW()
WHERE id NOT IN (
  SELECT DISTINCT milestone_id
  FROM milestone_sub_items
) AND progress != 0;

-- =============================================================================
-- Step 5: VERIFICATION - CHECK THE FIX
-- =============================================================================

-- Summary verification by section
SELECT 'FINAL VERIFICATION SUMMARY' as step;
SELECT
  section_id as section,
  COUNT(*) as total_milestones,
  COUNT(CASE WHEN m.status = 'completed' THEN 1 END) as completed_milestones,
  FORMAT('%s/%s', COUNT(CASE WHEN m.status = 'completed' THEN 1 END)::TEXT, COUNT(*)::TEXT) as progress_display,
  ROUND(AVG(m.progress))::INTEGER as avg_progress_percent
FROM milestone_items m
WHERE m.section_id IS NOT NULL
GROUP BY m.section_id
ORDER BY m.section_id;

-- Detailed milestone breakdown
SELECT 'AFTER FIX: Detailed Milestone Status' as info;
SELECT
  m.id as milestone_id,
  m.title,
  m.status,
  m.progress as progress_percent,
  COUNT(DISTINCT t.id) as total_tasks,
  COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) as completed_tasks,
  FORMAT('%s/%s', COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END)::TEXT, COUNT(DISTINCT t.id)::TEXT) as task_completion
FROM milestone_items m
LEFT JOIN milestone_sub_items sm ON m.id = sm.milestone_id
LEFT JOIN task_items t ON sm.id = t.sub_milestone_id
WHERE m.section_id IS NOT NULL
GROUP BY m.id, m.title, m.status, m.progress
ORDER BY m.progress DESC, m.title;

COMMIT;

-- =============================================================================
-- SCRIPT COMPLETE
-- =============================================================================
-- Expected result: Milestone progress should now show correct completion status
-- Example: If you have 8 milestones fully completed out of 9 total,
-- the display should show "8/9" instead of "0/9"
-- =============================================================================
