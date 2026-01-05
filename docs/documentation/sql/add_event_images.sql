-- ============================================================================
-- ADD LOGO AND BANNER COLUMNS TO EVENTS TABLE
-- ============================================================================
-- Adds logo_url and banner_url columns to support logo and banner customization
-- for events
-- ============================================================================

-- Add logo_url column
ALTER TABLE events ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- Add banner_url column
ALTER TABLE events ADD COLUMN IF NOT EXISTS banner_url TEXT;

-- Create indexes for performance (optional but recommended)
CREATE INDEX IF NOT EXISTS idx_events_logo_url ON events(logo_url);
CREATE INDEX IF NOT EXISTS idx_events_banner_url ON events(banner_url);

COMMIT;

-- ============================================================================
-- VERIFICATION: Run this query to check the columns were added
-- ============================================================================
-- SELECT
--   column_name,
--   data_type,
--   is_nullable
-- FROM information_schema.columns
-- WHERE table_name = 'events'
--   AND table_schema = 'public'
--   AND column_name IN ('logo_url', 'banner_url')
-- ORDER BY column_name;
