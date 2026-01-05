-- ============================================================================
-- INVITE SYSTEM MIGRATION
-- ============================================================================
-- Adds fields required for the invite member system
-- Run after database_setup_approach2.sql
-- ============================================================================

BEGIN;

-- Add invite_code to events table
-- Format: COMAB12 (3-letter prefix + 4 random alphanumeric)
ALTER TABLE events
ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS max_team_size INTEGER DEFAULT 50;

-- Add invite_status to event_members table
ALTER TABLE event_members
ADD COLUMN IF NOT EXISTS invite_status TEXT DEFAULT 'accepted'
  CHECK (invite_status IN ('pending', 'accepted', 'rejected'));

-- Update existing events to have invite codes
-- Generate unique COM{4_chars} codes for existing events
UPDATE events
SET invite_code = 'COM' || upper(substring(md5(random()::text) from 1 for 4))
WHERE invite_code IS NULL;

-- Ensure uniqueness (in case of collisions)
UPDATE events e1
SET invite_code = 'COM' || upper(substring(md5(e1.id::text || random()::text) from 1 for 4))
WHERE invite_code IN (
  SELECT invite_code
  FROM events
  GROUP BY invite_code
  HAVING count(*) > 1
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_events_invite_code ON events(invite_code);
CREATE INDEX IF NOT EXISTS idx_event_members_invite_status ON event_members(invite_status);

COMMIT;

-- ============================================================================
-- MIGRATION COMPLETE!
-- ============================================================================
