# FIX: StorageApiError - Row-Level Security Policy Error

## ⚠️ Error yang Terjadi
```
Error uploading image: StorageApiError: new row violates row-level security policy
status: 400, statusCode: 403
```

## 🎯 Root Cause
Bucket `chat-images` **tidak memiliki RLS (Row-Level Security) Policy** untuk INSERT operations.

Supabase Storage menggunakan PostgreSQL RLS untuk mengontrol akses. Tanpa policy, semua operasi ditolak.

---

## ✅ SOLUSI LENGKAP

### Step 1: Buka Supabase SQL Editor

1. Go to: https://app.supabase.com
2. Pilih project Anda
3. Klik **SQL Editor** di sidebar kiri
4. Klik **New query**

### Step 2: Jalankan SQL Berikut

**Copy-paste SQL ini dan klik "Run":**

```sql
-- 1. DROP existing policies (clean start)
DROP POLICY IF EXISTS "chat_images_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "chat_images_select_policy" ON storage.objects;

-- 2. CREATE INSERT POLICY (untuk upload)
CREATE POLICY "chat_images_insert_policy"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'chat-images');

-- 3. CREATE SELECT POLICY (untuk view/download)
CREATE POLICY "chat_images_select_policy"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'chat-images');
```

### Step 3: Verify Policies Berhasil Dibuat

Jalankan query ini untuk verify:

```sql
SELECT 
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE tablename = 'objects'
  AND policyname LIKE '%chat_images%';
```

**Expected Result:**
| policyname | cmd | roles |
|------------|-----|-------|
| chat_images_insert_policy | INSERT | {authenticated} |
| chat_images_select_policy | SELECT | {public} |

### Step 4: Test Upload Lagi

1. Restart aplikasi Expo (reload)
2. Buka ChatRoomScreen
3. Tap icon image
4. Select image
5. **Should work now!** ✅

---

## 🔍 Alternative: Via Supabase Dashboard

Jika lebih suka menggunakan UI:

### Method 1: Storage Policies Tab

1. Supabase Dashboard → **Storage**
2. Click bucket **chat-images**
3. Go to **Policies** tab
4. Click **New policy**

**Policy 1: Insert (Upload)**
- Policy name: `Allow authenticated uploads`
- Allowed operation: `INSERT`
- Target roles: `authenticated`
- USING expression: `bucket_id = 'chat-images'`
- WITH CHECK expression: `bucket_id = 'chat-images'`

**Policy 2: Select (Read)**
- Policy name: `Allow public reads`
- Allowed operation: `SELECT`
- Target roles: `public`
- USING expression: `bucket_id = 'chat-images'`

### Method 2: Policies Editor (Advanced)

1. Supabase Dashboard → **Authentication** → **Policies**
2. Search for table: `storage.objects`
3. Click **New policy**
4. Choose **For full customization**
5. Copy SQL dari Step 2 di atas

---

## 🧪 Testing Script

Untuk test apakah policies sudah benar, jalankan ini di browser console (Supabase Dashboard):

```javascript
// Test upload (harus login dulu)
const { data, error } = await supabase.storage
  .from('chat-images')
  .upload('test/test.jpg', new Blob(['hello']), {
    contentType: 'image/jpeg',
  });

console.log('Upload test:', { data, error });
// Expected: data should have path, error should be null

// Test public read
const { data: urlData } = supabase.storage
  .from('chat-images')
  .getPublicUrl('test/test.jpg');

console.log('Public URL:', urlData.publicUrl);
// Expected: valid URL
```

---

## ⚡ Quick Fix (Testing Only)

Jika mau cepat untuk testing (NOT for production):

```sql
-- Policy super permissive (allow semua untuk authenticated users)
CREATE POLICY "chat_images_all_access"
ON storage.objects
FOR ALL
TO authenticated
USING (bucket_id = 'chat-images')
WITH CHECK (bucket_id = 'chat-images');

-- Public read
CREATE POLICY "chat_images_public_read"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'chat-images');
```

---

## 📋 Troubleshooting Checklist

Sebelum jalankan SQL, verify:

- [ ] Bucket `chat-images` exists?
  ```sql
  SELECT * FROM storage.buckets WHERE id = 'chat-images';
  ```

- [ ] Bucket is public?
  ```sql
  SELECT id, name, public FROM storage.buckets WHERE id = 'chat-images';
  -- public column should be TRUE
  ```

- [ ] No conflicting policies?
  ```sql
  SELECT * FROM pg_policies WHERE tablename = 'objects';
  -- Check jika ada policies lain yang blocking
  ```

- [ ] User is authenticated?
  - Check di app apakah user sudah login
  - Verify token masih valid

---

## 🎯 What Each Policy Does

### INSERT Policy (Upload)
```sql
CREATE POLICY "chat_images_insert_policy"
ON storage.objects
FOR INSERT
TO authenticated  -- Hanya user yang login
WITH CHECK (bucket_id = 'chat-images');  -- Hanya ke bucket ini
```
- **Who**: Authenticated users (yang sudah login)
- **What**: Can upload files
- **Where**: Only to `chat-images` bucket
- **Why**: Prevent anonymous uploads, prevent uploads to wrong bucket

### SELECT Policy (Download/View)
```sql
CREATE POLICY "chat_images_select_policy"
ON storage.objects
FOR SELECT
TO public  -- Semua orang, termasuk tidak login
USING (bucket_id = 'chat-images');  -- Hanya dari bucket ini
```
- **Who**: Everyone (public)
- **What**: Can view/download files
- **Where**: Only from `chat-images` bucket
- **Why**: Images need to be publicly viewable in chat

---

## 🔒 Production Recommendations

Untuk production, tambahkan restrictions:

```sql
-- INSERT: Only allow to own user folder
CREATE POLICY "chat_images_insert_own_folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'chat-images' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM chat_rooms 
    WHERE id IN (
      SELECT room_id FROM chat_participants 
      WHERE user_id = auth.uid()
    )
  )
);

-- DELETE: Only own files
CREATE POLICY "chat_images_delete_own"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'chat-images' AND
  owner = auth.uid()
);
```

---

## 📚 Related Documentation

- Supabase Storage RLS: https://supabase.com/docs/guides/storage/security/access-control
- PostgreSQL RLS: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Storage Policies: https://supabase.com/docs/guides/storage#policy-examples

---

## ✅ Success Indicators

After fixing, you should see:

**Console Logs:**
```
LOG: uploadChatImage called with: {...}
LOG: User authenticated: abc-123
LOG: Fetching image from URI...
LOG: Image ArrayBuffer created, size: 123456
LOG: Uploading to Supabase Storage with path: roomId/timestamp.jpg
LOG: Upload successful ✅
LOG: Public URL generated: https://...
LOG: Image uploaded successfully
LOG: Image message sent successfully
```

**In Chat:**
- Image appears as 200x200 thumbnail
- Can tap to see (in future)
- Shows in message bubble with timestamp

---

**EXECUTE SQL NOW AND TEST AGAIN!** 🚀
