# Troubleshooting Image Upload Issues

## Problem 1: "Error sending image message: Error: Failed to upload image"

### Checklist untuk Debug:

1. **Verifikasi Bucket Exists dan Public**
   ```sql
   -- Jalankan di Supabase SQL Editor
   SELECT id, name, public, file_size_limit, allowed_mime_types
   FROM storage.buckets
   WHERE id = 'chat-images';
   ```
   
   **Expected Result:**
   - `id`: 'chat-images'
   - `name`: 'chat-images'
   - `public`: `true` ← **Harus true!**
   - `file_size_limit`: null atau angka (contoh: 5242880 untuk 5MB)

2. **Verifikasi Storage Policies**
   ```sql
   SELECT policyname, cmd, roles, with_check, qual
   FROM pg_policies
   WHERE tablename = 'objects'
     AND (qual LIKE '%chat-images%' OR with_check LIKE '%chat-images%');
   ```

   **Expected Policies:**
   - Policy untuk INSERT (authenticated atau public)
   - Policy untuk SELECT (public)

3. **Jika Policies Tidak Ada, Create Manual:**
   ```sql
   -- Policy 1: Allow authenticated users to upload
   CREATE POLICY "authenticated_upload_chat_images"
   ON storage.objects
   FOR INSERT
   TO authenticated
   WITH CHECK (bucket_id = 'chat-images');

   -- Policy 2: Allow everyone to read (public bucket)
   CREATE POLICY "public_read_chat_images"
   ON storage.objects
   FOR SELECT
   TO public
   USING (bucket_id = 'chat-images');
   ```

4. **Check Console Logs** di React Native Debugger:
   - Cari log yang dimulai dengan `"uploadChatImage called with:"`
   - Cari error message dari Supabase
   - Perhatikan:
     - Apakah user authenticated?
     - Apakah blob created dengan size > 0?
     - Apa exact error dari Supabase?

### Common Errors dan Solutions:

#### Error: "ReferenceError: Property 'blob' doesn't exist" ✅ FIXED
**Cause:** `response.blob()` tidak tersedia di React Native environment
**Solution:** ✅ **Sudah diperbaiki!** Sekarang menggunakan `arrayBuffer()` + `Uint8Array`
```typescript
// OLD (BROKEN):
const blob = await response.blob();
const { data, error } = await supabase.storage
  .from('chat-images')
  .upload(path, blob);

// NEW (FIXED):
const arrayBuffer = await response.arrayBuffer();
const uint8Array = new Uint8Array(arrayBuffer);
const { data, error } = await supabase.storage
  .from('chat-images')
  .upload(path, uint8Array, {
    contentType: 'image/jpeg',
  });
```

#### Error: "new row violates row-level security policy"
**Cause:** Storage bucket tidak memiliki policy untuk INSERT
**Solution:**
```sql
CREATE POLICY "allow_authenticated_uploads"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'chat-images');
```

#### Error: "Bucket not found"
**Cause:** Bucket 'chat-images' belum dibuat
**Solution:** 
- Buka Supabase Dashboard → Storage → Create bucket `chat-images`
- Atau jalankan SQL:
```sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-images', 'chat-images', true);
```

#### Error: "File size is 0"
**Cause:** Image URI tidak valid atau tidak bisa di-fetch
**Solution:**
- Check image picker permissions
- Verify imageUri format (should start with `file://` or `content://`)
- Try with different image

#### Error: "Failed to fetch image: 403"
**Cause:** Permissions issue saat fetch dari URI
**Solution:**
- Check media library permissions
- Re-request permissions

### Advanced Debugging

**1. Test Upload Directly from Browser Console:**
```javascript
// Di browser (Supabase Dashboard → SQL Editor)
const { data, error } = await supabase.storage
  .from('chat-images')
  .upload('test/test.jpg', new Blob(['test']), {
    contentType: 'image/jpeg',
  });

console.log({ data, error });
```

**2. Check Storage Usage:**
```sql
SELECT 
  bucket_id,
  COUNT(*) as file_count,
  SUM((metadata->>'size')::int) / 1024 / 1024 as total_mb
FROM storage.objects
WHERE bucket_id = 'chat-images'
GROUP BY bucket_id;
```

**3. List Recent Uploads:**
```sql
SELECT 
  name,
  created_at,
  metadata->>'size' as size_bytes,
  metadata->>'mimetype' as mime_type
FROM storage.objects
WHERE bucket_id = 'chat-images'
ORDER BY created_at DESC
LIMIT 10;
```

**4. Test Public URL:**
- Copy public URL dari console log
- Paste di browser
- Should show image (if upload succeeded)

### Alternative Upload Method (if blob fails):

Jika masih error, coba dengan `expo-file-system`:

```bash
npx expo install expo-file-system
```

```typescript
import * as FileSystem from 'expo-file-system';

export const uploadChatImageAlt = async (
  roomId: string,
  imageUri: string,
  fileName: string
) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Read as base64
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  // Convert to blob
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: 'image/jpeg' });

  // Upload...
  const timestamp = Date.now();
  const filePath = `${roomId}/${timestamp}_${fileName}`;
  
  const { data, error } = await supabase.storage
    .from('chat-images')
    .upload(filePath, blob);

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from('chat-images')
    .getPublicUrl(filePath);

  return urlData.publicUrl;
};
```

---

## Problem 2: "Input hilang saat reply"

### Sudah Fixed! ✅

**Issue:** `inputContainer` menggunakan `flexDirection: 'row'` yang membuat reply preview dan input row berada di satu baris horizontal.

**Solution:** Remove `flexDirection: 'row'` dari `inputContainer` style, sehingga menjadi vertical stack (default).

**Before:**
```typescript
inputContainer: {
  flexDirection: 'row',  // ← PROBLEM
  alignItems: 'flex-end',
  // ...
}
```

**After:**
```typescript
inputContainer: {
  // flexDirection removed - now stacks vertically
  paddingHorizontal: SPACING.md,
  paddingVertical: SPACING.sm,
  // ...
}
```

**Structure now:**
```
inputContainer (vertical stack)
├── replyInputPreview (if replying)
│   ├── Author name
│   ├── Message preview
│   └── Close button
└── inputRow (horizontal)
    ├── Image button
    ├── TextInput
    └── Send button
```

---

## Testing Steps

1. **Test Upload**
   - Open chat room
   - Tap image icon
   - Select image
   - Watch console for logs
   - Should see success message

2. **Test Reply**
   - Long-press any message
   - Tap "Reply"
   - Should see reply preview above input
   - Input should still be visible and typeable
   - Type message and send
   - Should see reply indicator in new message

3. **Test Delete**
   - Long-press own message
   - Tap "Delete"
   - Confirm
   - Message should show "[Message deleted]" with gray background

4. **Test Copy**
   - Long-press any message (not deleted)
   - Tap "Copy"
   - Should see "Copied" alert
   - Paste somewhere to verify

---

## Console Logs to Watch

When uploading image, you should see:
```
uploadChatImage called with: { roomId: '...', imageUri: '...', fileName: '...' }
User authenticated: abc123...
Fetching image from URI...
Image blob created, size: 123456, type: image/jpeg
Uploading to Supabase Storage with path: room-id/timestamp_userid.jpg
Upload successful, data: { path: '...' }
Public URL generated: https://...supabase.co/storage/v1/object/public/chat-images/...
Starting image upload for room: ...
Image uploaded successfully, URL: ...
Image message sent successfully
```

If error occurs, look for:
```
Supabase upload error: { ... }
Error details: { ... }
Error sending image message: ...
```

---

## Quick Fixes Summary

### For Upload Issues:
1. ✅ Verify bucket exists and is public
2. ✅ Create INSERT policy for authenticated users
3. ✅ Create SELECT policy for public reads
4. ✅ Check console logs for specific errors
5. ✅ Test with small image first (<1MB)

### For Input Issues:
1. ✅ Already fixed - removed flexDirection: 'row'
2. ✅ Reply preview shows above input
3. ✅ Input remains visible and functional

### For Permission Issues:
```typescript
// Re-request permissions
const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
if (status !== 'granted') {
  Alert.alert('Permission needed');
}
```

---

## Contact Points

If still having issues:
1. Check Supabase Dashboard → Storage → chat-images bucket
2. Check Supabase Dashboard → Storage → Policies tab
3. Check React Native Debugger console
4. Check network tab for failed requests
5. Share console logs for further debugging
