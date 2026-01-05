CREATE TABLE IF NOT EXISTS meeting_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room TEXT NOT NULL,
  url TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE meeting_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Select own or event meeting codes"
  ON meeting_codes FOR SELECT
  USING (
    created_by = auth.uid() OR (
      event_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM event_members em
        WHERE em.event_id = meeting_codes.event_id
        AND em.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Insert meeting codes"
  ON meeting_codes FOR INSERT
  WITH CHECK (
    created_by = auth.uid() AND (
      event_id IS NULL OR EXISTS (
        SELECT 1 FROM event_members em
        WHERE em.event_id = meeting_codes.event_id
        AND em.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Update own meeting codes"
  ON meeting_codes FOR UPDATE
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Delete own meeting codes"
  ON meeting_codes FOR DELETE
  USING (created_by = auth.uid());

CREATE UNIQUE INDEX IF NOT EXISTS idx_meeting_codes_room ON meeting_codes(room);
CREATE INDEX IF NOT EXISTS idx_meeting_codes_event_id ON meeting_codes(event_id);
CREATE INDEX IF NOT EXISTS idx_meeting_codes_created_by ON meeting_codes(created_by);
CREATE INDEX IF NOT EXISTS idx_meeting_codes_created_at ON meeting_codes(created_at DESC);