-- ============================================================================
-- FIX CHAIRMAN ACCESS TO DIVISION CHAT ROOMS
-- ============================================================================
-- Issue: Chairman tidak bisa mengakses division chat rooms yang dibuat setelah
--        assign division head, karena query untuk menambahkan chairman menggunakan
--        .eq('status', 'active') yang tidak cocok dengan invited members
-- Solution: Add all chairmen to existing division chat rooms
-- ============================================================================

-- Step 1: Find all chairmen who are missing from division chat rooms
-- Step 2: Add them as admin to all division chat rooms in their events

DO $$
DECLARE
  chairman_record RECORD;
  division_room_record RECORD;
BEGIN
  -- Loop through all chairmen (owners and chairs) in all events
  FOR chairman_record IN 
    SELECT DISTINCT 
      em.user_id,
      em.event_id,
      em.role
    FROM event_members em
    WHERE em.role IN ('owner', 'chair')
      AND (em.invite_status = 'accepted' OR em.status = 'active')
  LOOP
    -- For each chairman, add them to all division chat rooms in their event
    FOR division_room_record IN
      SELECT cr.id as room_id
      FROM chat_rooms cr
      WHERE cr.event_id = chairman_record.event_id
        AND cr.type = 'division'
        -- Only get rooms where chairman is not already a participant
        AND NOT EXISTS (
          SELECT 1 
          FROM chat_participants cp 
          WHERE cp.room_id = cr.id 
            AND cp.user_id = chairman_record.user_id
        )
    LOOP
      -- Add chairman as admin to the division chat room
      INSERT INTO chat_participants (room_id, user_id, role)
      VALUES (
        division_room_record.room_id,
        chairman_record.user_id,
        'admin'
      )
      ON CONFLICT (room_id, user_id) DO NOTHING;
      
      RAISE NOTICE 'Added chairman % to division chat room %', 
        chairman_record.user_id, division_room_record.room_id;
    END LOOP;
  END LOOP;
END $$;

-- Verify: Check chairman access to division chat rooms
SELECT 
  e.name as event_name,
  em.role as chairman_role,
  p.full_name as chairman_name,
  COUNT(DISTINCT cr.id) as total_division_rooms,
  COUNT(DISTINCT cp.room_id) as accessible_rooms,
  COUNT(DISTINCT cr.id) - COUNT(DISTINCT cp.room_id) as missing_access
FROM events e
JOIN event_members em ON em.event_id = e.id
JOIN profiles p ON p.id = em.user_id
LEFT JOIN chat_rooms cr ON cr.event_id = e.id AND cr.type = 'division'
LEFT JOIN chat_participants cp ON cp.room_id = cr.id AND cp.user_id = em.user_id
WHERE em.role IN ('owner', 'chair')
  AND (em.invite_status = 'accepted' OR em.status = 'active')
GROUP BY e.id, e.name, em.role, p.full_name
ORDER BY missing_access DESC;
