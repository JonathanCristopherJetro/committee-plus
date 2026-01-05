# 🔥 ULTIMATE FIX - RLS Policy Error 42501

## 🎯 Masalah Sebenarnya

Saya menemukan ROOT CAUSE yang sebenarnya!

### ❌ Policy yang Anda jalankan:
```sql
CREATE POLICY "Any authenticated user can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);
```

### ⚠️ Mengapa Masih Error?

Policy di atas **tidak specify ROLE**! 

Ketika policy tidak specify role, Supabase akan apply ke role `public` (default), tapi Supabase client menggunakan role `authenticated` ketika user login.

Jadi meskipun `WITH CHECK (auth.uid() IS NOT NULL)` return TRUE, tapi policy tidak apply ke role `authenticated`, makanya tetap reject!

## ✅ SOLUSI FINAL

Jalankan SQL ini:

```sql
-- Drop ALL old policies
DROP POLICY IF EXISTS "Anyone can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Any authenticated user can create notifications" ON public.notifications;

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policy with EXPLICIT ROLE specification
CREATE POLICY "Enable insert for authenticated users"
  ON public.notifications
  FOR INSERT
  TO authenticated  -- ⭐ INI YANG PENTING!
  WITH CHECK (true);

-- Verify
SELECT policyname, roles, cmd, with_check
FROM pg_policies
WHERE tablename = 'notifications' AND cmd = 'INSERT';
```

### 📊 Perbedaan:

| Element | Policy Lama | Policy Baru |
|---------|-------------|-------------|
| TO clause | ❌ Tidak ada (default ke public) | ✅ `TO authenticated` |
| WITH CHECK | `auth.uid() IS NOT NULL` | `true` (karena sudah filter by role) |
| Apply to | Role public ❌ | Role authenticated ✅ |

### 🔍 Penjelasan:

1. **`TO authenticated`** = Policy ini **HANYA** apply untuk user yang login dengan Supabase auth
2. **`WITH CHECK (true)`** = Karena sudah filter by role, kita allow semua insert dari authenticated users
3. User yang belum login (anon) **otomatis tidak bisa** insert karena policy tidak apply ke role `anon`

### ✅ Verification

Setelah run SQL, cek dengan:
```sql
SELECT policyname, roles, with_check
FROM pg_policies
WHERE tablename = 'notifications' AND cmd = 'INSERT';
```

Expected:
- `roles`: `{authenticated}` ← Must be this!
- `with_check`: `true`

## 🎯 Mengapa Ini Solusi Final?

1. ✅ Explicitly target `authenticated` role (yang digunakan Supabase client)
2. ✅ Simple `WITH CHECK (true)` (no need complex condition)
3. ✅ Security tetap terjaga (only logged-in users can insert)
4. ✅ Allows User A to create notification for User B (for task assignment)

## 📁 File

Jalankan: `fix_notifications_rls_policy_v3_FINAL.sql`

## 🧪 Test Steps

1. Run SQL di atas
2. Restart Expo app (optional, tapi recommended)
3. Create task dengan assign ke user lain
4. Harusnya sukses! 🎉
