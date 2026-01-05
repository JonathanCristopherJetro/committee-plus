-- Add banner and logo image fields to events table
ALTER TABLE events 
ADD COLUMN IF NOT EXISTS banner_image_url TEXT,
ADD COLUMN IF NOT EXISTS logo_image_url TEXT;