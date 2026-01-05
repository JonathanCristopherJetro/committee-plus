-- ============================================================================
-- CREATE EVENT-FILES BUCKET FOR EVENT DOCUMENTS
-- ============================================================================
-- This script creates the event-files bucket for storing event document uploads
-- in the sections functionality.
--
-- EXECUTION:
-- 1. Copy this entire script
-- 2. Open Supabase Dashboard → SQL Editor → New Query
-- 3. Paste and click "RUN"
-- 4. Verify new bucket appears in Storage → Buckets
-- ============================================================================

BEGIN;

-- ============================================================================
-- CLEAN UP EXISTING POLICIES (IF ANY)
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated uploads to event-files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates to event-files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes to event-files" ON storage.objects;
DROP POLICY IF EXISTS "Allow public access to event-files" ON storage.objects;

-- ============================================================================
-- CHECK IF BUCKET EXISTS
-- ============================================================================

-- Check if event-files bucket already exists
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'event-files';

-- ============================================================================
-- CREATE EVENT-FILES BUCKET
-- ============================================================================

-- Create the event-files bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-files',
  'event-files',
  true, -- Public access for viewing files
  10485760, -- 10MB file size limit
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
    'image/jpeg',
    'image/png',
    'image/gif'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- CREATE STORAGE POLICIES
-- ============================================================================

-- Policy to allow authenticated users to upload files to event-files bucket
CREATE POLICY "Allow authenticated uploads to event-files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'event-files' AND
  auth.role() = 'authenticated'
);

-- Policy to allow authenticated users to update their own files
CREATE POLICY "Allow authenticated updates to event-files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'event-files' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy to allow authenticated users to delete their own files
CREATE POLICY "Allow authenticated deletes to event-files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'event-files' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy to allow public access to read files (for viewing downloaded content)
CREATE POLICY "Allow public access to event-files"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'event-files');

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================

COMMIT;

-- ============================================================================
-- MIGRATION COMPLETE!
-- ============================================================================
-- The event-files bucket has been created with:
-- • 10MB file size limit
-- • Support for common document and image formats
-- • Public read access for viewing files
-- • Authenticated upload/update/delete permissions
--
-- Users can now upload documents to event sections!
-- ============================================================================
