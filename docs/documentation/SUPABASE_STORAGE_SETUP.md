# Supabase Storage Setup for Chat Images

## Overview
The chat image upload feature requires a Supabase Storage bucket named `chat-images` to store uploaded images.

## Setup Steps

### Option 1: Using Supabase Dashboard (Recommended)

1. **Go to Supabase Dashboard**
   - Open your project at https://app.supabase.com
   - Navigate to **Storage** in the left sidebar

2. **Create New Bucket**
   - Click **"New bucket"** button
   - **Name**: `chat-images`
   - **Public**: ✅ Enable (checked)
   - **File size limit**: 5 MB (recommended)
   - **Allowed MIME types**: `image/*` (optional, for security)
   - Click **"Create bucket"**

3. **Configure Policies** (if not auto-created)
   - Click on `chat-images` bucket
   - Go to **Policies** tab
   - Add these policies:

   **Policy 1: Allow authenticated uploads**
   - Name: `Allow authenticated uploads`
   - Target roles: `authenticated`
   - Operation: `INSERT`
   - Policy definition: `bucket_id = 'chat-images'`

   **Policy 2: Allow public reads**
   - Name: `Allow public reads`
   - Target roles: `public`
   - Operation: `SELECT`
   - Policy definition: `bucket_id = 'chat-images'`

### Option 2: Using SQL Editor

Run this SQL in Supabase SQL Editor:

```sql
-- 1. Create the storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-images',
  'chat-images',
  true,
  5242880,  -- 5 MB in bytes
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']::text[]
);

-- 2. Create policy for authenticated uploads
CREATE POLICY "Allow authenticated uploads to chat-images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'chat-images');

-- 3. Create policy for public reads
CREATE POLICY "Allow public reads from chat-images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'chat-images');
```

## Verification

### Test the bucket setup:

1. **Check bucket exists**:
```sql
SELECT * FROM storage.buckets WHERE id = 'chat-images';
```
Expected result: One row with `name = 'chat-images'` and `public = true`

2. **Check policies**:
```sql
SELECT * FROM pg_policies WHERE tablename = 'objects' AND policyname LIKE '%chat-images%';
```
Expected result: Two policies (INSERT for authenticated, SELECT for public)

3. **Test upload from app**:
   - Open ChatRoomScreen
   - Tap image icon
   - Select an image
   - Confirm it uploads successfully

## Storage URL Format

Uploaded images will be stored at:
```
https://{project-ref}.supabase.co/storage/v1/object/public/chat-images/{room_id}/{timestamp}_{filename}
```

Example:
```
https://abcdefgh.supabase.co/storage/v1/object/public/chat-images/123e4567-e89b-12d3-a456-426614174000/1704123456789_photo.jpg
```

## File Organization

Images are organized by chat room:
```
chat-images/
├── {room_id_1}/
│   ├── 1704123456789_photo.jpg
│   ├── 1704123500123_image.png
│   └── ...
├── {room_id_2}/
│   ├── 1704123600000_screenshot.png
│   └── ...
└── ...
```

## Security Considerations

### Current Setup (Development)
- ✅ Public bucket (anyone can read)
- ✅ Authenticated users can upload
- ⚠️ No file size validation in policies
- ⚠️ No MIME type validation in policies

### Production Recommendations
1. **Add file size limits** in bucket settings (already 5MB above)
2. **Restrict MIME types** to images only
3. **Add RLS policies** for deletion (only sender can delete)
4. **Implement virus scanning** for uploaded files
5. **Set up CDN** for faster image delivery
6. **Add image compression** before upload
7. **Implement upload quotas** per user/room

### Enhanced Policy (Production)
```sql
-- Only allow image uploads with size limit
CREATE POLICY "Restricted uploads to chat-images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'chat-images' 
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM chat_rooms 
    WHERE id IN (
      SELECT room_id FROM chat_participants 
      WHERE user_id = auth.uid()
    )
  )
  AND (
    LOWER(RIGHT(name, 4)) IN ('.jpg', '.png', '.gif')
    OR LOWER(RIGHT(name, 5)) IN ('.jpeg', '.webp')
  )
);
```

## Troubleshooting

### Error: "Bucket not found"
- Verify bucket name is exactly `chat-images` (case-sensitive)
- Check bucket exists in Supabase dashboard Storage section
- Ensure you're connected to the correct Supabase project

### Error: "Permission denied"
- Verify policies are created correctly
- Check user is authenticated (logged in)
- Ensure bucket is set to `public = true`

### Error: "File too large"
- Default limit is 5 MB
- Reduce image size before upload
- Or increase bucket file_size_limit setting

### Error: "Invalid MIME type"
- Check allowed_mime_types in bucket settings
- Ensure image is valid format (JPEG, PNG, GIF, WebP)

### Images not displaying
- Check public URL is correct format
- Verify bucket is set to public
- Test URL directly in browser
- Check CORS settings in Supabase

## Migration from Existing Setup

If you already have images stored elsewhere:

```sql
-- Example: Copy from old bucket to chat-images
INSERT INTO storage.objects (bucket_id, name, owner, metadata)
SELECT 
  'chat-images' as bucket_id,
  name,
  owner,
  metadata
FROM storage.objects
WHERE bucket_id = 'old-bucket-name';
```

## Monitoring

Track storage usage in Supabase Dashboard:
- **Storage** → **Usage** tab
- Monitor total files and storage size
- Set up alerts for quota limits

## Cost Considerations

Supabase Storage pricing (as of 2024):
- **Free tier**: 1 GB storage
- **Pro tier**: 100 GB included, $0.021/GB after
- **Bandwidth**: Free for first 2 GB/month, then $0.09/GB

Image optimization tips:
- Compress images before upload (quality: 80-90%)
- Use WebP format (smaller file sizes)
- Implement thumbnail generation for previews
- Clean up old/deleted images periodically

## Backup Strategy

```sql
-- Periodic backup of image metadata
COPY (
  SELECT 
    id,
    name,
    bucket_id,
    owner,
    created_at,
    updated_at,
    last_accessed_at,
    metadata
  FROM storage.objects
  WHERE bucket_id = 'chat-images'
) TO '/path/to/backup/chat-images-metadata.csv' CSV HEADER;
```

## Next Steps After Setup

1. ✅ Create `chat-images` bucket in Supabase
2. ✅ Test image upload from app
3. ✅ Verify images display correctly in chat
4. 📋 Set up backup strategy
5. 📋 Monitor storage usage
6. 📋 Implement image compression (optional)
7. 📋 Add CDN for production (optional)

## Related Documentation
- `CHAT_MESSAGE_INTERACTIONS.md` - Full feature documentation
- Supabase Storage Docs: https://supabase.com/docs/guides/storage
