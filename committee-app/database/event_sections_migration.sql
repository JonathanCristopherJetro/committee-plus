-- ============================================================================
-- EVENT SECTIONS MIGRATION
-- ============================================================================
-- This script adds the missing sections tables to support the EventDetailScreen
-- sections functionality.
--
-- EXECUTION:
-- 1. Copy this entire script
-- 2. Open Supabase Dashboard → SQL Editor → New Query
-- 3. Paste and click "RUN"
-- 4. Verify new tables appear in Table Editor
-- ============================================================================

BEGIN;

-- ============================================================================
-- CREATE EVENT SECTIONS TABLES
-- ============================================================================

-- 1. EVENT_SECTIONS TABLE - Main sections table
CREATE TABLE IF NOT EXISTS event_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('milestone', 'timeline', 'documents', 'notes')),
  title TEXT NOT NULL,
  description TEXT,
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_event_sections_event
    FOREIGN KEY (event_id)
    REFERENCES events(id)
    ON DELETE CASCADE
);

-- 2. MILESTONE_ITEMS TABLE - Milestone section items
CREATE TABLE IF NOT EXISTS milestone_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES event_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date TIMESTAMPTZ NOT NULL,
  completed_date TIMESTAMPTZ,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_milestone_items_section
    FOREIGN KEY (section_id)
    REFERENCES event_sections(id)
    ON DELETE CASCADE
);

-- 3. TIMELINE_ITEMS TABLE - Timeline section items
CREATE TABLE IF NOT EXISTS timeline_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES event_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  location TEXT,
  event_type TEXT NOT NULL DEFAULT 'other' CHECK (event_type IN ('meeting', 'deadline', 'activity', 'milestone', 'other')),
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_timeline_items_section
    FOREIGN KEY (section_id)
    REFERENCES event_sections(id)
    ON DELETE CASCADE
);

-- 4. DOCUMENT_ITEMS TABLE - Documents section items
CREATE TABLE IF NOT EXISTS document_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES event_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT,
  file_name TEXT,
  file_type TEXT,
  file_size BIGINT,
  external_link TEXT,
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_document_items_section
    FOREIGN KEY (section_id)
    REFERENCES event_sections(id)
    ON DELETE CASCADE
);

-- 5. NOTES_ITEMS TABLE - Notes section items
CREATE TABLE IF NOT EXISTS notes_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES event_sections(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_notes_items_section
    FOREIGN KEY (section_id)
    REFERENCES event_sections(id)
    ON DELETE CASCADE
);

-- ============================================================================
-- ADD ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE event_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestone_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes_items ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- CREATE RLS POLICIES
-- ============================================================================

-- EVENT_SECTIONS POLICIES
CREATE POLICY "Users can view event sections for their events"
  ON event_sections FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = event_sections.event_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create sections for events they can edit"
  ON event_sections FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = event_sections.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can update sections for events they can edit"
  ON event_sections FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = event_sections.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can delete sections for events they can edit"
  ON event_sections FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = event_sections.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- MILESTONE_ITEMS POLICIES
CREATE POLICY "Users can view milestone items in their events"
  ON milestone_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = milestone_items.section_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage milestone items in events they can edit"
  ON milestone_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = milestone_items.section_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- TIMELINE_ITEMS POLICIES
CREATE POLICY "Users can view timeline items in their events"
  ON timeline_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = timeline_items.section_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage timeline items in events they can edit"
  ON timeline_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = timeline_items.section_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- DOCUMENT_ITEMS POLICIES
CREATE POLICY "Users can view document items in their events"
  ON document_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = document_items.section_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage document items in events they can edit"
  ON document_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = document_items.section_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- NOTES_ITEMS POLICIES
CREATE POLICY "Users can view notes items in their events"
  ON notes_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = notes_items.section_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage notes items in events they can edit"
  ON notes_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = notes_items.section_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- ============================================================================
-- CREATE INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_event_sections_event_id ON event_sections(event_id);
CREATE INDEX IF NOT EXISTS idx_event_sections_type ON event_sections(type);
CREATE INDEX IF NOT EXISTS idx_event_sections_position ON event_sections(position);

CREATE INDEX IF NOT EXISTS idx_milestone_items_section_id ON milestone_items(section_id);
CREATE INDEX IF NOT EXISTS idx_milestone_items_position ON milestone_items(position);
CREATE INDEX IF NOT EXISTS idx_milestone_items_status ON milestone_items(status);

CREATE INDEX IF NOT EXISTS idx_timeline_items_section_id ON timeline_items(section_id);
CREATE INDEX IF NOT EXISTS idx_timeline_items_position ON timeline_items(position);
CREATE INDEX IF NOT EXISTS idx_timeline_items_start_date ON timeline_items(start_date);

CREATE INDEX IF NOT EXISTS idx_document_items_section_id ON document_items(section_id);
CREATE INDEX IF NOT EXISTS idx_document_items_position ON document_items(position);

CREATE INDEX IF NOT EXISTS idx_notes_items_section_id ON notes_items(section_id);
CREATE INDEX IF NOT EXISTS idx_notes_items_position ON notes_items(position);

-- ============================================================================
-- CREATE FUNCTIONS & TRIGGERS FOR AUTO-UPDATING TIMESTAMPS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to the new tables
CREATE TRIGGER update_event_sections_updated_at
  BEFORE UPDATE ON event_sections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_milestone_items_updated_at
  BEFORE UPDATE ON milestone_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timeline_items_updated_at
  BEFORE UPDATE ON timeline_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_items_updated_at
  BEFORE UPDATE ON document_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notes_items_updated_at
  BEFORE UPDATE ON notes_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================

COMMIT;

-- ============================================================================
-- MIGRATION COMPLETE!
-- ============================================================================
-- The following tables have been added:
-- 1. event_sections - Main sections table
-- 2. milestone_items - Milestone section items
-- 3. timeline_items - Timeline section items
-- 4. document_items - Documents section items
-- 5. notes_items - Notes section items
--
-- The sections functionality should now work in EventDetailScreen!
-- ============================================================================
