# 📁 Database Setup Scripts

Folder ini berisi script SQL untuk setup database COMMITTEE+ di Supabase.

## 📄 File-file:

### 1. `database_cleanup.sql`
**Fungsi:** Menghapus semua tabel database untuk clean setup.

⚠️ **WARNING:** Script ini akan **MENGHAPUS SEMUA DATA**!

**Cara Pakai:**
1. Buka Supabase Dashboard → SQL Editor → New Query
2. Copy & paste isi `database_cleanup.sql`
3. Klik **RUN** ▶️
4. Semua tabel akan terhapus

**Kapan Digunakan:**
- Setup ulang database dari awal
- Menghapus data testing
- Reset database sebelum production

---

### 2. `invite_system_migration.sql` *(NEW - Pending)*
**Fungsi:** Tambahkan field untuk sistem invite member.

**Fields yang Ditambahkan:**
- `events.invite_code` - Kode unik event dalam format COMAB12
- `events.max_team_size` - Limit maksimal anggota event
- `event_members.invite_status` - Status invite ('pending', 'accepted', 'rejected')

**Cara Pakai:**
```sql
-- Run after database_setup_approach2.sql
ALTER TABLE events ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS max_team_size INTEGER DEFAULT 50;
ALTER TABLE event_members ADD COLUMN IF NOT EXISTS invite_status TEXT DEFAULT 'accepted' CHECK (invite_status IN ('pending', 'accepted', 'rejected'));
```

---

### 3. `database_setup_approach2.sql`

### 2. `database_setup_approach2.sql`
**Fungsi:** Membuat 9 tabel database lengkap dengan RLS policies, indexes, dan triggers.

**Approach:** Menggunakan `DEFERRABLE INITIALLY DEFERRED` constraint untuk handle circular dependency antara `events` ↔ `event_members`.

**Cara Pakai:**
1. Buka Supabase Dashboard → SQL Editor → New Query
2. Copy & paste isi `database_setup_approach2.sql`
3. Klik **RUN** ▶️
4. Verify di Table Editor bahwa 9 tabel sudah dibuat

**Tabel yang Dibuat:**
1. ✅ `profiles` - Profil user
2. ✅ `events` - Data event
3. ✅ `divisions` - Divisi/tim dalam event
4. ✅ `event_members` - Anggota event dengan role
5. ✅ `tasks` - Task yang harus diselesaikan
6. ✅ `task_assignees` - Assignment task
7. ✅ `task_comments` - Diskusi di task
8. ✅ `documents` - File attachments
9. ✅ `activity_logs` - Timeline aktivitas

**Fitur:**
- ✅ Row Level Security (RLS) enabled
- ✅ RLS Policies untuk permissions
- ✅ Indexes untuk performance
- ✅ Auto-update `updated_at` timestamps
- ✅ Validasi data dengan CHECK constraints
- ✅ Cascade delete untuk data consistency

---

## 🚀 Quick Start

### First Time Setup:
```bash
# 1. Jalankan setup script
Run: database_setup_approach2.sql
```

### Reset Database:
```bash
# 1. Cleanup dulu
Run: database_cleanup.sql

# 2. Setup ulang
Run: database_setup_approach2.sql
```

---

## 📊 Dokumentasi Lengkap

Untuk dokumentasi detail tentang schema database, relasi antar tabel, dan fitur-fitur yang akan dibangun, lihat:

📖 **[DATABASE_SCHEMA_SUMMARY.md](../../docs/DATABASE_SCHEMA_SUMMARY.md)**

Dokumentasi mencakup:
- Detail kolom setiap tabel
- Relasi antar tabel
- Fitur aplikasi terkait setiap tabel
- RLS policies
- Roadmap implementasi

---

## 🔧 Troubleshooting

### Error: "relation does not exist"
**Solusi:** Jalankan cleanup dulu, baru setup ulang.

### Error: "duplicate key value"
**Solusi:** Ada data konflik. Cleanup lalu setup ulang.

### Error: "permission denied"
**Solusi:** Pastikan RLS policies sudah dibuat dengan benar.

### Circular Dependency Issue
**Solusi:** Sudah diselesaikan dengan DEFERRABLE constraint di Approach 2.

---

## 📝 Notes

- Script menggunakan `IF NOT EXISTS` jadi aman dijalankan multiple times
- Semua script dalam transaction (`BEGIN`...`COMMIT`) jadi atomic
- Jika ada error, semua perubahan akan di-rollback
- Test script di development dulu sebelum production!

---

**Last Updated:** November 2025  
**Version:** 1.0
