-- ============================================================================
-- FINAL FIX FOR DIVISION_HEAD INVITATIONS
-- ============================================================================
-- Handles remaining issues after UI fixes are applied
-- ============================================================================

-- Step 1: Fix RLS Policy (drop old, create new if needed)
DO $$
BEGIN
    -- Check if the old policy name exists
    IF EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'event_divisions'
        AND policyname = 'Users can view divisions in their events'
    ) THEN
        -- Drop the old restrictive policy
        EXECUTE 'DROP POLICY "Users can view divisions in their events" ON event_divisions';
        RAISE NOTICE 'Dropped old restrictive policy';
    END IF;

    -- Create the new policy if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'event_divisions'
        AND policyname = 'Users can view divisions in accessible events'
    ) THEN
        EXECUTE '
            CREATE POLICY "Users can view divisions in accessible events"
            ON event_divisions FOR SELECT
            USING (
                EXISTS (SELECT 1 FROM events WHERE events.id = event_divisions.event_id AND events.created_by = auth.uid())
                OR EXISTS (SELECT 1 FROM event_editors WHERE event_editors.event_id = event_divisions.event_id AND event_editors.user_id = auth.uid() AND event_editors.status = ''active'')
                OR EXISTS (SELECT 1 FROM event_members WHERE event_members.event_id = event_divisions.event_id AND event_members.user_id = auth.uid() AND event_members.status = ''active'')
            )
        ';
        RAISE NOTICE 'Created new permissive policy';
    END IF;
END $$;

-- Step 2: Fix Constraint (drop old, create new if needed)
DO $$
BEGIN
    -- Drop old constraint if exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'event_editors'
        AND constraint_name = 'division_head_must_have_division'
    ) THEN
        ALTER TABLE event_editors DROP CONSTRAINT division_head_must_have_division;
        RAISE NOTICE 'Dropped old constraint';
    END IF;

    -- Create new constraint if doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'event_editors'
        AND constraint_name = 'division_head_must_have_division_updated'
    ) THEN
        ALTER TABLE event_editors ADD CONSTRAINT division_head_must_have_division_updated
        CHECK (
            role != 'division_head'
            OR (
                (status IN ('pending', 'invited') AND division_id IS NOT NULL)
                OR status IN ('accepted', 'active')
            )
        );
        RAISE NOTICE 'Created new constraint';
    END IF;
END $$;

COMMIT;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check current policies
SELECT schemaname, tablename, policyname
FROM pg_policies
WHERE tablename = 'event_divisions';

-- Check current constraints
SELECT constraint_name
FROM information_schema.table_constraints
WHERE table_name = 'event_editors'
AND constraint_name LIKE '%division_head%';

-- Check division_head data
SELECT id, role, status, division_id, event_id
FROM event_editors
WHERE role = 'division_head'
ORDER BY status, created_at DESC
LIMIT 10;

-- Test query as would be run from app (replace with actual user ID if known)
-- SELECT id, name, description FROM event_divisions WHERE event_id = 'your-event-id';

COMMIT;
