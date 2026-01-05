-- ============================================================================
-- MILESTONE SYSTEM MIGRATION - COMPLETE WITH ROLE-BASED ACCESS
-- ============================================================================
-- This script implements the complete milestone system with:
-- 1. Role-based permission system (Chair, Division Head, Staff)
-- 2. Hierarchical milestone structure
-- 3. Task management system
-- 4. Division-based organization
--
-- EXECUTION:
-- 1. Copy this entire script
-- 2. Open Supabase Dashboard → SQL Editor → New Query
-- 3. Paste and click "RUN"
-- 4. Verify new tables appear in Table Editor
-- ============================================================================

BEGIN;

-- ============================================================================
-- PHASE 1: DIVISION AND ROLE MANAGEMENT TABLES
-- ============================================================================

-- 1. EVENT_DIVISIONS TABLE - Divisions within an event
CREATE TABLE IF NOT EXISTS event_divisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- 'Accommodation', 'Decor', 'Food', 'Program', etc
  head_user_id UUID NOT NULL REFERENCES auth.users(id),
  description TEXT,
  color TEXT DEFAULT '#3BB9FF', -- For UI theming
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_event_divisions_event
    FOREIGN KEY (event_id)
    REFERENCES events(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_event_divisions_head
    FOREIGN KEY (head_user_id)
    REFERENCES auth.users(id)
);

-- 2. EVENT_EDITORS TABLE - Role-based access control
CREATE TABLE IF NOT EXISTS event_editors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('chair', 'division_head', 'staff')),
  division_id UUID REFERENCES event_divisions(id) ON DELETE SET NULL, -- nullable for chair
  invited_by_user_id UUID NOT NULL REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'removed')),
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_event_editors_event
    FOREIGN KEY (event_id)
    REFERENCES events(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_event_editors_user
    FOREIGN KEY (user_id)
    REFERENCES auth.users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_event_editors_division
    FOREIGN KEY (division_id)
    REFERENCES event_divisions(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_event_editors_invited_by
    FOREIGN KEY (invited_by_user_id)
    REFERENCES auth.users(id),
  CONSTRAINT unique_event_user UNIQUE(event_id, user_id),
  CONSTRAINT division_head_must_have_division
    CHECK (role != 'division_head' OR division_id IS NOT NULL)
);

-- ============================================================================
-- PHASE 2: ENHANCED MILESTONE HIERARCHICAL SYSTEM
-- ============================================================================

-- 3. ENHANCE EXISTING MILESTONE_ITEMS TABLE
-- Add division_id and role tracking to existing milestone_items table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'milestone_items' AND column_name = 'division_id') THEN
    ALTER TABLE milestone_items
    ADD COLUMN division_id UUID REFERENCES event_divisions(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'milestone_items' AND column_name = 'created_by_user_id') THEN
    ALTER TABLE milestone_items
    ADD COLUMN created_by_user_id UUID REFERENCES auth.users(id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'milestone_items' AND column_name = 'updated_by_user_id') THEN
    ALTER TABLE milestone_items
    ADD COLUMN updated_by_user_id UUID REFERENCES auth.users(id);
  END IF;
END $$;

-- 4. MILESTONE_SUB_ITEMS TABLE - Sub-milestones
CREATE TABLE IF NOT EXISTS milestone_sub_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id UUID NOT NULL REFERENCES milestone_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date TIMESTAMPTZ,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  position INTEGER NOT NULL DEFAULT 1,
  created_by_user_id UUID NOT NULL REFERENCES auth.users(id),
  updated_by_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_milestone_sub_items_milestone
    FOREIGN KEY (milestone_id)
    REFERENCES milestone_items(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_milestone_sub_items_created_by
    FOREIGN KEY (created_by_user_id)
    REFERENCES auth.users(id),
  CONSTRAINT fk_milestone_sub_items_updated_by
    FOREIGN KEY (updated_by_user_id)
    REFERENCES auth.users(id)
);

-- 5. TASK_ITEMS TABLE - Individual tasks
CREATE TABLE IF NOT EXISTS task_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sub_milestone_id UUID NOT NULL REFERENCES milestone_sub_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assigned_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  position INTEGER NOT NULL DEFAULT 1,
  due_date TIMESTAMPTZ,
  estimated_hours DECIMAL(4,1), -- 0.5 to 999.9 hours
  actual_hours DECIMAL(4,1), -- actual time spent
  completed_at TIMESTAMPTZ,
  created_by_user_id UUID NOT NULL REFERENCES auth.users(id),
  updated_by_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_task_items_sub_milestone
    FOREIGN KEY (sub_milestone_id)
    REFERENCES milestone_sub_items(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_task_items_assigned_user
    FOREIGN KEY (assigned_user_id)
    REFERENCES auth.users(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_task_items_created_by
    FOREIGN KEY (created_by_user_id)
    REFERENCES auth.users(id),
  CONSTRAINT fk_task_items_updated_by
    FOREIGN KEY (updated_by_user_id)
    REFERENCES auth.users(id)
);

-- 6. TASK_COMMENTS TABLE - Optional comments on tasks
CREATE TABLE IF NOT EXISTS task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES task_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_task_comments_task
    FOREIGN KEY (task_id)
    REFERENCES task_items(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_task_comments_user
    FOREIGN KEY (user_id)
    REFERENCES auth.users(id)
);

-- ============================================================================
-- PHASE 3: UPDATE EXISTING TABLES FOR BACKWARD COMPATIBILITY
-- ============================================================================

-- Add default chair role for existing event owners
INSERT INTO event_editors (event_id, user_id, role, invited_by_user_id, status)
SELECT
  e.id as event_id,
  e.created_by as user_id,
  'chair' as role,
  e.created_by as invited_by_user_id,
  'active' as status
FROM events e
WHERE NOT EXISTS (
  SELECT 1 FROM event_editors ee
  WHERE ee.event_id = e.id AND ee.user_id = e.created_by
);

-- ============================================================================
-- PHASE 4: ENABLE RLS AND CREATE POLICIES
-- ============================================================================

ALTER TABLE event_divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_editors ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestone_sub_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PHASE 5: RLS POLICIES FOR ROLE-BASED ACCESS
-- ============================================================================

-- Drop existing policies first to avoid conflicts
DROP POLICY IF EXISTS "Users can view divisions in their events" ON event_divisions;
DROP POLICY IF EXISTS "Only chairs can manage divisions" ON event_divisions;
DROP POLICY IF EXISTS "Users can view all editors in their events" ON event_editors;
DROP POLICY IF EXISTS "Only event owners can manage editors" ON event_editors;
DROP POLICY IF EXISTS "Users can view milestones in their events" ON milestone_items;
DROP POLICY IF EXISTS "Role-based milestone creation" ON milestone_items;
DROP POLICY IF EXISTS "Role-based milestone updates" ON milestone_items;
DROP POLICY IF EXISTS "Only chairs can delete milestones" ON milestone_items;
DROP POLICY IF EXISTS "Users can view sub-milestones in accessible events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can manage sub-milestones in their events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can create sub-milestones in their events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can update sub-milestones in their events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can delete sub-milestones in their events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can view tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Users can view tasks in accessible events" ON task_items;
DROP POLICY IF EXISTS "Task creation by authorized roles" ON task_items;
DROP POLICY IF EXISTS "Users can create tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Task status updates by assigned user or managers" ON task_items;
DROP POLICY IF EXISTS "Users can update tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Task deletion by managers only" ON task_items;
DROP POLICY IF EXISTS "Users can delete tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Users can view comments on tasks they can access" ON task_comments;
DROP POLICY IF EXISTS "Users can manage their own comments" ON task_comments;

-- EVENT_DIVISIONS POLICIES
CREATE POLICY "Users can view divisions in their events"
  ON event_divisions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_divisions.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.status = 'active'
    )
  );

CREATE POLICY "Only chairs can manage divisions"
  ON event_divisions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM event_editors
      WHERE event_editors.event_id = event_divisions.event_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role = 'chair'
      AND event_editors.status = 'active'
    )
  );

-- EVENT_EDITORS POLICIES - SIMPLIFIED TO AVOID RECURSION
CREATE POLICY "Users can view all editors in their events"
  ON event_editors FOR SELECT
  USING (
    -- Users can see all editors in events they own (events.created_by)
    event_id IN (SELECT id FROM events WHERE created_by = auth.uid())
  );

CREATE POLICY "Only event owners can manage editors"
  ON event_editors FOR ALL
  USING (
    -- Only event owners can manage editors (highly restricted to avoid recursion)
    event_id IN (SELECT id FROM events WHERE created_by = auth.uid())
  )
  WITH CHECK (
    -- Same condition for inserts/updates
    event_id IN (SELECT id FROM events WHERE created_by = auth.uid())
  );

-- MILESTONE_ITEMS POLICIES (Enhanced)
CREATE POLICY "Users can view milestones in their events"
  ON milestone_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_editors ON event_editors.event_id = event_sections.event_id
      WHERE event_sections.id = milestone_items.section_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.status = 'active'
    )
  );

CREATE POLICY "Role-based milestone creation"
  ON milestone_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_editors ON event_editors.event_id = event_sections.event_id
      WHERE event_sections.id = milestone_items.section_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role IN ('chair', 'division_head')
      AND event_editors.status = 'active'
      AND (event_editors.role = 'chair' OR event_editors.division_id = milestone_items.division_id)
    )
  );

CREATE POLICY "Role-based milestone updates"
  ON milestone_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_editors ON event_editors.event_id = event_sections.event_id
      WHERE event_sections.id = milestone_items.section_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role IN ('chair', 'division_head')
      AND event_editors.status = 'active'
      AND (event_editors.role = 'chair' OR event_editors.division_id = milestone_items.division_id)
    )
  );

CREATE POLICY "Only chairs can delete milestones"
  ON milestone_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_editors ON event_editors.event_id = event_sections.event_id
      WHERE event_sections.id = milestone_items.section_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.role = 'chair'
      AND event_editors.status = 'active'
    )
  );

-- MILESTONE_SUB_ITEMS POLICIES - ROLE-BASED WITH EVENT ACCESS
CREATE POLICY "Users can view sub-milestones in accessible events"
  ON milestone_sub_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      AND event_members.invite_status = 'accepted'
      AND event_members.status = 'active'
    )
  );

CREATE POLICY "Users can create sub-milestones in their events"
  ON milestone_sub_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      AND event_members.invite_status = 'accepted'
      AND event_members.status = 'active'
      AND event_members.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can update sub-milestones in their events"
  ON milestone_sub_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      AND event_members.invite_status = 'accepted'
      AND event_members.status = 'active'
      AND event_members.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can delete sub-milestones in their events"
  ON milestone_sub_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      AND event_members.invite_status = 'accepted'
      AND event_members.status = 'active'
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- TASK_ITEMS POLICIES - ROLE-BASED WITH RESTRICTED TASK ACCESS
CREATE POLICY "Users can view tasks in their events"
  ON task_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_editors ee ON ee.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND ee.user_id = auth.uid()
      AND ee.status = 'active'
      AND (
        -- Chair can see all tasks in their events
        ee.role = 'chair'
        OR
        -- Division heads can see tasks in their division's milestones
        (ee.role = 'division_head' AND ee.division_id = milestone_items.division_id)
        OR
        -- Staff can only see tasks assigned to them
        (ee.role = 'staff' AND task_items.assigned_user_id = auth.uid())
      )
    )
  );

CREATE POLICY "Users can create tasks in their events"
  ON task_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_editors ee ON ee.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND ee.user_id = auth.uid()
      AND ee.status = 'active'
      AND ee.role IN ('chair', 'division_head') -- Allow chair and division_head to create tasks
      AND (ee.role = 'chair' OR ee.division_id = milestone_items.division_id)
    )
  );

CREATE POLICY "Users can update tasks in their events"
  ON task_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_editors ee ON ee.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND ee.user_id = auth.uid()
      AND ee.status = 'active'
      AND ee.role IN ('chair', 'division_head')
    )
  );

CREATE POLICY "Users can delete tasks in their events"
  ON task_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_editors ee ON ee.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND ee.user_id = auth.uid()
      AND ee.status = 'active'
      AND ee.role IN ('chair', 'division_head')
    )
  );

-- TASK_COMMENTS POLICIES - CONSISTENT WITH RESTRICTED TASK ACCESS
CREATE POLICY "Users can view comments on tasks they can access"
  ON task_comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM task_items ti
      JOIN milestone_sub_items ms ON ms.id = ti.sub_milestone_id
      JOIN milestone_items m ON m.id = ms.milestone_id
      JOIN event_sections es ON es.id = m.section_id
      JOIN event_members em ON em.event_id = es.event_id
      WHERE ti.id = task_comments.task_id
      AND em.user_id = auth.uid()
      AND em.invite_status = 'accepted'
      AND em.status = 'active'
      AND (
        -- Administrators, owners and chairs can see all task comments in their events
        em.role IN ('owner', 'admin', 'chair')
        OR
        -- Regular members can only see comments on tasks assigned to them
        (em.role = 'staff' AND ti.assigned_user_id = auth.uid())
      )
    )
  );

CREATE POLICY "Users can manage their own comments"
  ON task_comments FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- PHASE 6: AUTO-CALCULATION FUNCTIONS & TRIGGERS
-- ============================================================================

-- Function to auto-calculate milestone progress from sub-milestones
CREATE OR REPLACE FUNCTION calculate_milestone_progress(milestone_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    total_progress INTEGER;
    sub_count INTEGER;
BEGIN
    SELECT
        COALESCE(AVG(progress), 0)::INTEGER,
        COUNT(*)
    INTO total_progress, sub_count
    FROM milestone_sub_items
    WHERE milestone_id = milestone_uuid;

    -- Return 0 if no sub-milestones exist
    IF sub_count = 0 THEN
        RETURN 0;
    END IF;

    RETURN total_progress;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-calculate sub-milestone progress from tasks
CREATE OR REPLACE FUNCTION calculate_sub_milestone_progress(sub_milestone_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    completed_tasks INTEGER;
    total_tasks INTEGER;
BEGIN
    SELECT
        COUNT(*) FILTER (WHERE status = 'completed'),
        COUNT(*)
    INTO completed_tasks, total_tasks
    FROM task_items
    WHERE sub_milestone_id = sub_milestone_uuid;

    -- Return 0 if no tasks exist
    IF total_tasks = 0 THEN
        RETURN 0;
    END IF;

    RETURN ((completed_tasks::DECIMAL / total_tasks::DECIMAL) * 100)::INTEGER;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-calculate event progress from milestones
CREATE OR REPLACE FUNCTION calculate_event_progress(event_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    total_progress INTEGER;
    milestone_count INTEGER;
BEGIN
    SELECT
        COALESCE(AVG(progress), 0)::INTEGER,
        COUNT(*)
    INTO total_progress, milestone_count
    FROM milestone_items
    WHERE section_id IN (
        SELECT id FROM event_sections
        WHERE event_id = event_uuid AND type = 'milestone'
    );

    -- Return 0 if no milestones exist
    IF milestone_count = 0 THEN
        RETURN 0;
    END IF;

    RETURN total_progress;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update milestone progress when sub-milestones change
CREATE OR REPLACE FUNCTION update_milestone_progress()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE milestone_items
    SET progress = calculate_milestone_progress(
        CASE
            WHEN TG_OP = 'DELETE' THEN OLD.milestone_id
            ELSE NEW.milestone_id
        END
    ),
    updated_at = NOW()
    WHERE id = CASE
        WHEN TG_OP = 'DELETE' THEN OLD.milestone_id
        ELSE NEW.milestone_id
    END;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to update sub-milestone progress when tasks change
CREATE OR REPLACE FUNCTION update_sub_milestone_progress()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE milestone_sub_items
    SET progress = calculate_sub_milestone_progress(
        CASE
            WHEN TG_OP = 'DELETE' THEN OLD.sub_milestone_id
            ELSE NEW.sub_milestone_id
        END
    ),
    updated_at = NOW()
    WHERE id = CASE
        WHEN TG_OP = 'DELETE' THEN OLD.sub_milestone_id
        ELSE NEW.sub_milestone_id
    END;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
DROP TRIGGER IF EXISTS trigger_update_milestone_progress ON milestone_sub_items;
CREATE TRIGGER trigger_update_milestone_progress
    AFTER INSERT OR UPDATE OR DELETE ON milestone_sub_items
    FOR EACH ROW EXECUTE FUNCTION update_milestone_progress();

DROP TRIGGER IF EXISTS trigger_update_sub_milestone_progress ON task_items;
CREATE TRIGGER trigger_update_sub_milestone_progress
    AFTER INSERT OR UPDATE OR DELETE ON task_items
    FOR EACH ROW EXECUTE FUNCTION update_sub_milestone_progress();

-- ============================================================================
-- PHASE 7: INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_event_divisions_event_id ON event_divisions(event_id);
CREATE INDEX IF NOT EXISTS idx_event_divisions_head_user_id ON event_divisions(head_user_id);

CREATE INDEX IF NOT EXISTS idx_event_editors_event_id ON event_editors(event_id);
CREATE INDEX IF NOT EXISTS idx_event_editors_user_id ON event_editors(user_id);
CREATE INDEX IF NOT EXISTS idx_event_editors_role ON event_editors(role);
CREATE INDEX IF NOT EXISTS idx_event_editors_division_id ON event_editors(division_id);
CREATE INDEX IF NOT EXISTS idx_event_editors_status ON event_editors(status);

CREATE INDEX IF NOT EXISTS idx_milestone_items_division_id ON milestone_items(division_id);

CREATE INDEX IF NOT EXISTS idx_milestone_sub_items_milestone_id ON milestone_sub_items(milestone_id);
CREATE INDEX IF NOT EXISTS idx_milestone_sub_items_position ON milestone_sub_items(position);
CREATE INDEX IF NOT EXISTS idx_milestone_sub_items_status ON milestone_sub_items(status);

CREATE INDEX IF NOT EXISTS idx_task_items_sub_milestone_id ON task_items(sub_milestone_id);
CREATE INDEX IF NOT EXISTS idx_task_items_assigned_user_id ON task_items(assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_task_items_status ON task_items(status);
CREATE INDEX IF NOT EXISTS idx_task_items_priority ON task_items(priority);
CREATE INDEX IF NOT EXISTS idx_task_items_position ON task_items(position);
CREATE INDEX IF NOT EXISTS idx_task_items_due_date ON task_items(due_date);

CREATE INDEX IF NOT EXISTS idx_task_comments_task_id ON task_comments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_user_id ON task_comments(user_id);

-- Apply triggers to new tables (drop if exists first)
DROP TRIGGER IF EXISTS update_event_divisions_updated_at ON event_divisions;
DROP TRIGGER IF EXISTS update_event_editors_updated_at ON event_editors;
DROP TRIGGER IF EXISTS update_milestone_sub_items_updated_at ON milestone_sub_items;
DROP TRIGGER IF EXISTS update_task_items_updated_at ON task_items;
DROP TRIGGER IF EXISTS update_task_comments_updated_at ON task_comments;

CREATE TRIGGER update_event_divisions_updated_at
  BEFORE UPDATE ON event_divisions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_event_editors_updated_at
  BEFORE UPDATE ON event_editors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_milestone_sub_items_updated_at
  BEFORE UPDATE ON milestone_sub_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_task_items_updated_at
  BEFORE UPDATE ON task_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_task_comments_updated_at
  BEFORE UPDATE ON task_comments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- PHASE 8: SAMPLE DATA FOR TESTING (Optional)
-- ============================================================================

-- Uncomment these lines if you want to insert sample data for testing

/*
-- Sample divisions for an event (INSPACE)
INSERT INTO event_divisions (event_id, name, head_user_id, description, color) VALUES
('your-event-uuid', 'Program', 'head-user-uuid', 'Event program management', '#3BB9FF'),
('your-event-uuid', 'Accommodation', 'head-user-uuid', 'Venue and accommodation', '#10b981'),
('your-event-uuid', 'Decor', 'head-user-uuid', 'Stage and decoration', '#f59e0b');

-- Sample milestone (Opening)
INSERT INTO milestone_items (section_id, division_id, title, description, target_date) VALUES
('section-uuid', 'division-uuid', 'Opening Ceremony', 'Complete opening ceremony setup', '2025-12-15 08:00:00+00');

-- Sample sub-milestones
INSERT INTO milestone_sub_items (milestone_id, title, description, target_date) VALUES
('milestone-uuid', 'Venue Setup', 'Book and prepare event venue', '2025-12-14 17:00:00+00'),
('milestone-uuid', 'Registration System', 'Set up participant registration', '2025-12-14 20:00:00+00');

-- Sample tasks
INSERT INTO task_items (sub_milestone_id, title, description, assigned_user_id, priority) VALUES
('sub-milestone-uuid', 'Book Main Hall', 'Reserve the main event hall for opening', 'staff-uuid', 'high'),
('sub-milestone-uuid', 'Arrange Seating', 'Set up seating arrangement for 500 people', 'staff-uuid', 'medium');
*/

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================

COMMIT;

-- ============================================================================
-- MILESTONE SYSTEM MIGRATION COMPLETE!
-- ============================================================================
-- New tables added:
-- 1. event_divisions - Divisions within events (Accommodation, Decor, etc)
-- 2. event_editors - Role-based access (chair, division_head, staff)
-- 3. milestone_sub_items - Sub-milestones within milestones
-- 4. task_items - Individual tasks within sub-milestones
-- 5. task_comments - Comments on tasks
--
-- Enhanced tables:
-- - milestone_items (added division_id and user tracking)
--
-- Features implemented:
-- ✅ Role-based permissions (Chair, Division Head, Staff)
-- ✅ Hierarchical milestone structure
-- ✅ Task assignment and status tracking
-- ✅ Auto-progress calculation (task → sub-milestone → milestone → event)
-- ✅ Comprehensive RLS policies
-- ✅ Performance indexes
-- ============================================================================
