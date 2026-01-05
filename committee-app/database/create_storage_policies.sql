-- ================================================
-- SUPABASE STORAGE POLICIES FOR CHAT-IMAGES
-- ================================================
-- Jalankan SQL ini di Supabase SQL Editor
-- ================================================

-- 1. DROP existing policies (jika ada) untuk clean start
DROP POLICY IF EXISTS "authenticated_upload_chat_images" ON storage.objects;
DROP POLICY IF EXISTS "public_read_chat_images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to chat-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public reads from chat-images" ON storage.objects;

-- 2. CREATE POLICY untuk INSERT (Upload)
-- Policy ini mengizinkan semua authenticated users untuk upload ke bucket chat-images
CREATE POLICY "chat_images_insert_policy"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'chat-images'
);

-- 3. CREATE POLICY untuk SELECT (Download/View)
-- Policy ini mengizinkan semua orang (termasuk tidak login) untuk view/download images
CREATE POLICY "chat_images_select_policy"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'chat-images'
);

-- 4. CREATE POLICY untuk UPDATE (Optional - jika mau edit metadata)
CREATE POLICY "chat_images_update_policy"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'chat-images' AND auth.uid()::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'chat-images'
);

-- 5. CREATE POLICY untuk DELETE (Optional - jika mau hapus files)
CREATE POLICY "chat_images_delete_policy"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'chat-images' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ================================================
-- VERIFIKASI POLICIES
-- ================================================
-- Jalankan query ini setelah create policies untuk verify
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
  AND policyname LIKE '%chat_images%'
ORDER BY cmd;

-- Expected result: 4 policies (INSERT, SELECT, UPDATE, DELETE)

-- ================================================
-- ALTERNATIVE: SIMPLE POLICY (untuk testing)
-- ================================================
-- Jika masih error, coba policy yang lebih permissive ini:

-- DROP semua policies chat-images
-- DROP POLICY IF EXISTS "chat_images_insert_policy" ON storage.objects;
-- DROP POLICY IF EXISTS "chat_images_select_policy" ON storage.objects;
-- DROP POLICY IF EXISTS "chat_images_update_policy" ON storage.objects;
-- DROP POLICY IF EXISTS "chat_images_delete_policy" ON storage.objects;

-- Simple policy: allow all authenticated users to do everything
-- CREATE POLICY "chat_images_all_access"
-- ON storage.objects
-- FOR ALL
-- TO authenticated
-- USING (bucket_id = 'chat-images')
-- WITH CHECK (bucket_id = 'chat-images');

-- Public read access
-- CREATE POLICY "chat_images_public_read"
-- ON storage.objects
-- FOR SELECT
-- TO public
-- USING (bucket_id = 'chat-images');
