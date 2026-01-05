-- ============================================================================
-- CHECK DIVISIONS DATA FOR DEBUGGING
-- ============================================================================
-- This script helps debug why divisions don't appear in invite member modal
-- ============================================================================

-- Check if event_divisions table has data for a specific event
-- Replace 'YOUR_EVENT_ID_HERE' with actual event ID

SELECT
  'event_divisions' as table_name,
  COUNT(*) as total_records,
  COUNT(DISTINCT event_id) as events_with_divisions
FROM event_divisions;

-- Show divisions for a specific event (replace with your event ID)
-- SELECT * FROM event_divisions WHERE event_id = 'YOUR_EVENT_ID_HERE';

-- Also check the old divisions table if it still exists
SELECT
  'divisions' as table_name,
  COUNT(*) as total_records,
  COUNT(DISTINCT event_id) as events_with_divisions
FROM divisions
WHERE EXISTS (
  SELECT 1 FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_name = 'divisions'
);

-- Show all divisions from old table if exists
-- SELECT * FROM divisions WHERE event_id = 'YOUR_EVENT_ID_HERE';

-- Check what tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name LIKE '%division%'
ORDER BY table_name;

COMMIT;
