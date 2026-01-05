-- ============================================================================
-- QUICK FIX: Add invite_code column to events table
-- ============================================================================
-- Run this in Supabase SQL Editor to fix the "invite_code does not exist" error
-- ============================================================================

-- Step 1: Add invite_code column to events table
ALTER TABLE events
ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;

-- Step 2: Add max_team_size column
ALTER TABLE events
ADD COLUMN IF NOT EXISTS max_team_size INTEGER DEFAULT 50;

-- Step 3: Add status and invite_status columns to event_members table
ALTER TABLE event_members
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active'
  CHECK (status IN ('active', 'pending', 'inactive'));

ALTER TABLE event_members
ADD COLUMN IF NOT EXISTS invite_status TEXT DEFAULT 'accepted'
  CHECK (invite_status IN ('pending', 'accepted', 'rejected'));

-- Step 4: Generate unique codes for existing events (if any)
UPDATE events
SET invite_code = 'COM' || upper(substring(md5(random()::text || id::text) from 1 for 4))
WHERE invite_code IS NULL;

-- Step 5: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_events_invite_code ON events(invite_code);
CREATE INDEX IF NOT EXISTS idx_event_members_status ON event_members(status);
CREATE INDEX IF NOT EXISTS idx_event_members_invite_status ON event_members(invite_status);
CREATE INDEX IF NOT EXISTS idx_event_members_event_user ON event_members(event_id, user_id);

-- ============================================================================
-- DONE! You can now use the Share Event Code feature
-- ============================================================================
