-- ====================================================================
-- CREATE EVENT-IMAGES STORAGE BUCKET FOR LOGO AND BANNER UPLOADS
-- ====================================================================
-- Run this in Supabase SQL Editor to create the storage bucket
-- ====================================================================

-- Create the event-images bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('event-images', 'event-images', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for event-images bucket

-- Drop existing policies first (if they exist) to avoid conflicts
DROP POLICY IF EXISTS "Public access for event images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload event images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own event images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own event images" ON storage.objects;

-- Allow anyone to view uploaded images (for public access)
CREATE POLICY "Public access for event images" ON storage.objects
FOR SELECT USING (bucket_id = 'event-images');

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload event images" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'event-images'
  AND auth.role() = 'authenticated'
);

-- Allow users to update their own uploaded images
CREATE POLICY "Users can update their own event images" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'event-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own uploaded images
CREATE POLICY "Users can delete their own event images" ON storage.objects
FOR DELETE USING (
  bucket_id = 'event-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ====================================================================
-- VERIFICATION: Check if bucket and policies were created
-- ====================================================================
-- Run these queries to verify:

-- SELECT * FROM storage.buckets WHERE id = 'event-images';

-- SELECT schemaname, tablename, policyname
-- FROM pg_policies
-- WHERE schemaname = 'storage'
--   AND tablename = 'objects'
--   AND policyname LIKE '%event%';

-- ====================================================================
-- USAGE IN REACT NATIVE APP:
-- ====================================================================
-- Images will be uploaded to:
-- - Logos: event-images/logos/filename.jpg
-- - Banners: event-images/banners/filename.jpg
--
-- Public URLs will be accessible via:
-- https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/event-images/logos/filename.jpg
-- ====================================================================
