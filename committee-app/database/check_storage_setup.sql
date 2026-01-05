-- Check if chat-images bucket exists
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'chat-images';

-- Check storage policies for chat-images
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'objects'
  AND (qual LIKE '%chat-images%' OR with_check LIKE '%chat-images%');

-- If bucket doesn't exist, create it:
-- INSERT INTO storage.buckets (id, name, public, file_size_limit)
-- VALUES ('chat-images', 'chat-images', true, 5242880);

-- Create policy for authenticated uploads (if not exists)
-- CREATE POLICY "Allow authenticated uploads to chat-images"
-- ON storage.objects
-- FOR INSERT
-- TO authenticated
-- WITH CHECK (bucket_id = 'chat-images');

-- Create policy for public reads (if not exists)
-- CREATE POLICY "Allow public reads from chat-images"
-- ON storage.objects
-- FOR SELECT
-- TO public
-- USING (bucket_id = 'chat-images');

-- Alternative: Allow anyone to upload (for testing, NOT recommended for production)
-- CREATE POLICY "Allow public uploads to chat-images"
-- ON storage.objects
-- FOR INSERT
-- TO public
-- WITH CHECK (bucket_id = 'chat-images');
