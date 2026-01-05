# Fix RLS Policy Error 42501 - Notifications Table

## ❌ Problem
Error saat create task baru:
```
[NotificationService] Error creating notification: 
{"code":"42501","details":null,"hint":null,"message":"new row violates row-level security policy for table \"notifications\""}
```

## 🔍 Root Cause
Policy RLS yang dibuat menggunakan `auth.role() = 'authenticated'` yang **SALAH**.

### Penjelasan:
- `auth.role()` = Database role PostgreSQL (seperti 'postgres', 'anon', 'authenticated' as string)
- `auth.uid()` = User ID yang sedang login (NULL jika belum login)

**Policy lama yang salah:**
```sql
CREATE POLICY "Authenticated users can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');  -- ❌ SALAH
```

**Mengapa salah?**
- `auth.role()` return string seperti 'authenticated', 'anon', etc
- Tapi dalam konteks RLS, comparison ini tidak bekerja dengan baik
- Cara yang benar adalah menggunakan `auth.uid()` untuk cek apakah user sudah login

## ✅ Solution

### Policy yang benar:
```sql
CREATE POLICY "Any authenticated user can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);  -- ✅ BENAR
```

**Mengapa benar?**
- `auth.uid()` return NULL jika user belum login
- `auth.uid() IS NOT NULL` = user sudah login
- Ini standard practice untuk RLS di Supabase

## 🛠️ Cara Fix

Jalankan SQL berikut di Supabase SQL Editor:

```sql
-- Drop old policy
DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Anyone can insert notifications" ON public.notifications;

-- Create correct policy
CREATE POLICY "Any authenticated user can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);
```

## 🔒 Security Note

Policy ini memang **allow any authenticated user to insert notification for anyone**, karena:

1. **Use Case**: Ketika User A assign task ke User B, maka User A perlu permission untuk create notification untuk User B
2. **Application Logic**: Validasi siapa yang bisa assign task sudah dilakukan di application level (role hierarchy, etc)
3. **Standard Practice**: Ini adalah pattern yang umum digunakan untuk notification system

Jika ingin lebih restrictive, bisa tambahkan kondisi:
```sql
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM event_members em
    WHERE em.user_id = auth.uid()
    AND em.event_id = notifications.event_id
  )
)
```

Tapi ini akan slow down insert, jadi lebih baik validasi di application level saja.

## ✅ Verification

Setelah run SQL, verify dengan query ini:
```sql
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'notifications';
```

Expected result:
- Policy name: `Any authenticated user can create notifications`
- Command: `INSERT`
- With Check: `(auth.uid() IS NOT NULL)`

## 📝 Files Updated
1. `create_notifications_table.sql` - Updated untuk future reference
2. `fix_notifications_rls_policy_v2.sql` - Script fix terbaru (gunakan ini!)

## 🧪 Testing
Setelah run SQL:
1. Buka app
2. Create task baru dengan assign ke user lain
3. Harusnya tidak ada error lagi
4. User yang di-assign harusnya dapat notification
