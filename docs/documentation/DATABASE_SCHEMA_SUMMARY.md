# 📊 COMMITTEE+ Database Schema Summary

## Overview
Database untuk aplikasi manajemen event/kepanitiaan dengan 9 tabel utama yang mendukung kolaborasi tim, manajemen task, dan tracking aktivitas.

---

## 🗂️ Tabel-Tabel Database

### 1. **PROFILES** 
**Fungsi:** Menyimpan informasi profil user yang terdaftar (extends dari `auth.users` Supabase)

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key, reference ke auth.users |
| full_name | TEXT | Nama lengkap user (wajib) |
| avatar_url | TEXT | URL foto profil |
| phone | TEXT | Nomor telepon |
| bio | TEXT | Biografi singkat |
| created_at | TIMESTAMPTZ | Waktu dibuat |
| updated_at | TIMESTAMPTZ | Waktu update terakhir |

**Fitur Terkait:**
- ✅ **Profile Management:** Edit profil (nama, foto, bio, telepon)
- ✅ **Avatar Upload:** Upload dan crop foto profil
- ✅ **Profile View:** Lihat profil user lain di dalam event
- ✅ **Search Members:** Cari member berdasarkan nama

---

### 2. **EVENTS**
**Fungsi:** Menyimpan data event/acara yang dikelola

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| name | TEXT | Nama event (wajib) |
| description | TEXT | Deskripsi event |
| start_date | TIMESTAMPTZ | Tanggal mulai (wajib) |
| end_date | TIMESTAMPTZ | Tanggal selesai (wajib) |
| location | TEXT | Lokasi event |
| status | TEXT | Status: planning, in_progress, completed, cancelled |
| budget | DECIMAL | Budget event |
| created_by | UUID | Pembuat event |
| created_at | TIMESTAMPTZ | Waktu dibuat |
| updated_at | TIMESTAMPTZ | Waktu update |

**Validasi:**
- `end_date` harus >= `start_date`
- Status hanya boleh: 'planning', 'in_progress', 'completed', 'cancelled'

**Fitur Terkait:**
- 🎯 **Create Event:** Buat event baru dengan form wizard (nama, tanggal, lokasi, budget)
- 🎯 **Event List:** Tampilkan semua event yang user ikuti
- 🎯 **Event Detail:** Overview event dengan tabs (Tasks, Team, Timeline, Documents)
- 🎯 **Update Event:** Edit informasi event (admin/owner saja)
- 🎯 **Delete Event:** Hapus event (owner saja)
- 🎯 **Event Status:** Update status event (planning → in_progress → completed)
- 🎯 **Event Calendar:** Kalender view untuk melihat jadwal event
- 🎯 **Event Statistics:** Dashboard dengan metrics (total tasks, completed %, budget usage)

---

### 3. **DIVISIONS**
**Fungsi:** Pembagian divisi/tim dalam sebuah event (contoh: Acara, Konsumsi, Dokumentasi)

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| event_id | UUID | Reference ke events |
| name | TEXT | Nama divisi (wajib) |
| description | TEXT | Deskripsi divisi |
| head_id | UUID | Ketua divisi |
| created_at | TIMESTAMPTZ | Waktu dibuat |
| updated_at | TIMESTAMPTZ | Waktu update |

**Validasi:**
- Kombinasi `event_id` + `name` harus unik (tidak boleh ada divisi dengan nama sama dalam 1 event)

**Fitur Terkait:**
- 👥 **Manage Divisions:** CRUD divisi dalam event
- 👥 **Assign Division Head:** Pilih ketua divisi
- 👥 **Division Members:** Lihat anggota per divisi
- 👥 **Division Tasks:** Filter tasks berdasarkan divisi
- 👥 **Division Chart:** Organizational chart divisi
- 👥 **Transfer Members:** Pindahkan member antar divisi

---

### 4. **EVENT_MEMBERS**
**Fungsi:** Daftar anggota yang tergabung dalam event dengan role dan divisi

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| event_id | UUID | Reference ke events (DEFERRABLE) |
| user_id | UUID | Reference ke auth.users |
| division_id | UUID | Reference ke divisions (optional) |
| role | TEXT | Role: owner, admin, member |
| joined_at | TIMESTAMPTZ | Waktu bergabung |

**Validasi:**
- Kombinasi `event_id` + `user_id` harus unik (user tidak boleh join event 2x)
- Role hanya boleh: 'owner', 'admin', 'member'

**Fitur Terkait:**
- 👤 **Invite Members:** Undang user lain ke event via email/link
- 👤 **Accept Invitation:** Terima undangan join event
- 👤 **Remove Member:** Kick member dari event (admin/owner)
- 👤 **Assign Role:** Ubah role member (owner → admin → member)
- 👤 **Member List:** Lihat semua anggota dengan filter role/divisi
- 👤 **Leave Event:** Keluar dari event
- 👤 **Member Statistics:** Lihat kontribusi member (tasks completed, activity)

---

### 5. **TASKS**
**Fungsi:** Task/pekerjaan yang harus diselesaikan dalam event

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| event_id | UUID | Reference ke events |
| title | TEXT | Judul task (wajib) |
| description | TEXT | Deskripsi task |
| status | TEXT | Status: todo, in_progress, review, done |
| priority | TEXT | Prioritas: low, medium, high, urgent |
| due_date | TIMESTAMPTZ | Deadline task |
| created_by | UUID | Pembuat task |
| created_at | TIMESTAMPTZ | Waktu dibuat |
| updated_at | TIMESTAMPTZ | Waktu update |

**Validasi:**
- Status: 'todo', 'in_progress', 'review', 'done'
- Priority: 'low', 'medium', 'high', 'urgent'

**Fitur Terkait:**
- ✏️ **Create Task:** Buat task baru dengan form (title, description, priority, due date)
- ✏️ **Task List:** Tampilkan tasks dengan filter (status, priority, assignee, division)
- ✏️ **Task Detail:** Detail task dengan comments, attachments, assignees
- ✏️ **Update Task:** Edit informasi task
- ✏️ **Delete Task:** Hapus task
- ✏️ **Change Status:** Drag & drop untuk ubah status (Kanban board)
- ✏️ **Task Timeline:** Gantt chart untuk visualisasi timeline tasks
- ✏️ **My Tasks:** Filter tasks yang di-assign ke user
- ✏️ **Overdue Tasks:** Notifikasi tasks yang lewat deadline
- ✏️ **Task Templates:** Template task untuk event berulang

---

### 6. **TASK_ASSIGNEES**
**Fungsi:** Assignment task ke user atau divisi (satu task bisa di-assign ke banyak user/divisi)

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| task_id | UUID | Reference ke tasks |
| user_id | UUID | Reference ke auth.users (optional) |
| division_id | UUID | Reference ke divisions (optional) |
| assigned_at | TIMESTAMPTZ | Waktu di-assign |

**Validasi:**
- Salah satu antara `user_id` ATAU `division_id` harus diisi (tidak boleh kosong/kedua-duanya)
- Kombinasi `task_id` + `user_id` harus unik
- Kombinasi `task_id` + `division_id` harus unik

**Fitur Terkait:**
- 🎯 **Assign to User:** Assign task ke specific user
- 🎯 **Assign to Division:** Assign task ke seluruh divisi
- 🎯 **Multiple Assignees:** Assign satu task ke banyak orang
- 🎯 **Unassign:** Remove assignee dari task
- 🎯 **Workload View:** Lihat beban kerja per user
- 🎯 **Auto Assignment:** Suggest assignment berdasarkan workload/skill

---

### 7. **TASK_COMMENTS**
**Fungsi:** Kolom diskusi dan update progress di setiap task

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| task_id | UUID | Reference ke tasks |
| user_id | UUID | Reference ke auth.users |
| content | TEXT | Isi comment (wajib) |
| created_at | TIMESTAMPTZ | Waktu dibuat |
| updated_at | TIMESTAMPTZ | Waktu update |

**Fitur Terkait:**
- 💬 **Add Comment:** Tambah comment pada task
- 💬 **Edit Comment:** Edit comment sendiri
- 💬 **Delete Comment:** Hapus comment sendiri
- 💬 **Mention User:** @mention user dalam comment
- 💬 **Rich Text:** Format teks (bold, italic, list)
- 💬 **Comment Notifications:** Push notification saat di-mention
- 💬 **Comment Thread:** Reply to specific comment
- 💬 **Emoji Reactions:** React dengan emoji

---

### 8. **DOCUMENTS**
**Fungsi:** File attachment untuk event atau task (proposal, budget, foto, dll)

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| event_id | UUID | Reference ke events |
| task_id | UUID | Reference ke tasks (optional) |
| name | TEXT | Nama file (wajib) |
| file_url | TEXT | URL file di storage (wajib) |
| file_type | TEXT | Tipe file (pdf, jpg, etc) |
| file_size | BIGINT | Ukuran file (bytes) |
| uploaded_by | UUID | User yang upload |
| uploaded_at | TIMESTAMPTZ | Waktu upload |

**Fitur Terkait:**
- 📎 **Upload Document:** Upload file ke event/task (Supabase Storage)
- 📎 **Document Library:** Lihat semua dokumen dalam event
- 📎 **Download Document:** Download file
- 📎 **Delete Document:** Hapus dokumen (uploader/admin)
- 📎 **Document Preview:** Preview PDF/image dalam app
- 📎 **Search Documents:** Cari dokumen berdasarkan nama
- 📎 **Document Categories:** Kategorikan dokumen (proposal, report, budget)
- 📎 **Version Control:** Track versi dokumen yang sama

---

### 9. **ACTIVITY_LOGS**
**Fungsi:** Tracking semua aktivitas dalam event untuk timeline dan audit trail

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| id | UUID | Primary Key |
| event_id | UUID | Reference ke events |
| user_id | UUID | Reference ke auth.users |
| action | TEXT | Aksi yang dilakukan (wajib) |
| entity_type | TEXT | Tipe entitas (task, member, etc) |
| entity_id | UUID | ID entitas terkait |
| details | JSONB | Detail tambahan (flexible) |
| created_at | TIMESTAMPTZ | Waktu aktivitas |

**Contoh Log:**
```json
{
  "action": "created_task",
  "entity_type": "task",
  "entity_id": "abc-123",
  "details": {
    "task_title": "Buat proposal",
    "assigned_to": ["user1", "user2"]
  }
}
```

**Fitur Terkait:**
- 📜 **Activity Feed:** Timeline aktivitas di dashboard event
- 📜 **User Activity:** Lihat kontribusi user
- 📜 **Audit Trail:** Track perubahan penting
- 📜 **Filter Activities:** Filter by user, action type, date range
- 📜 **Export Log:** Export activity log untuk reporting
- 📜 **Real-time Updates:** Live feed menggunakan Supabase Realtime

---

## 🔐 Row Level Security (RLS)

Semua tabel menggunakan RLS dengan policies:

### **Profiles**
- ✅ Semua user bisa melihat profil user lain
- ✅ User hanya bisa edit profil sendiri

### **Events**
- ✅ User hanya bisa melihat event yang mereka ikuti
- ✅ User bisa membuat event baru (otomatis jadi owner)
- ✅ Owner/Admin bisa edit event
- ✅ Owner bisa delete event

### **Divisions**
- ✅ Member event bisa lihat divisi
- ✅ Owner/Admin bisa manage divisi

### **Event Members**
- ✅ Member event bisa lihat member lain
- ✅ Owner/Admin bisa add/remove/update member

### **Tasks**
- ✅ Member event bisa lihat dan buat task
- ✅ Creator task & Admin bisa edit/delete task

### **Task Assignees, Comments, Documents**
- ✅ Member event bisa lihat dan manage
- ✅ Creator bisa edit/delete miliknya sendiri

### **Activity Logs**
- ✅ Member event bisa lihat log
- ✅ System bisa insert log (auto-logging)

---

## 🚀 Fitur Utama yang Akan Dibangun

### **Phase 1: Event Management** (Priority: HIGH)
1. ✅ Create Event dengan wizard flow
2. ✅ Event List dengan card layout
3. ✅ Event Detail dengan tabs
4. ✅ Update/Delete Event
5. ✅ Event Status Management

### **Phase 2: Team Management** (Priority: HIGH)
1. ✅ Manage Divisions (CRUD)
2. ✅ Invite & Manage Members
3. ✅ Assign Roles
4. ✅ Member Profile View

### **Phase 3: Task Management** (Priority: HIGH)
1. ✅ Create & List Tasks
2. ✅ Task Detail dengan Comments
3. ✅ Assign Tasks ke User/Division
4. ✅ Update Task Status
5. ✅ Filter & Search Tasks
6. ✅ Kanban Board View

### **Phase 4: Collaboration** (Priority: MEDIUM)
1. ✅ Task Comments dengan @mention
2. ✅ Document Upload & Management
3. ✅ Activity Feed/Timeline
4. ✅ Real-time Updates (Supabase Realtime)

### **Phase 5: Advanced Features** (Priority: LOW)
1. ⏳ Push Notifications
2. ⏳ Task Templates
3. ⏳ Gantt Chart / Timeline View
4. ⏳ Calendar View
5. ⏳ Analytics & Reports
6. ⏳ Export Data (PDF/Excel)

---

## 📊 Relasi Antar Tabel

```
auth.users (Supabase Auth)
    ↓
profiles (1:1)
    ↓
events ←→ event_members (many-to-many dengan role)
    ↓           ↓
divisions   tasks ← task_assignees → user/division
    ↓           ↓           ↓
    └──────→ members   task_comments
                ↓
            documents
                ↓
            activity_logs
```

---

## 🔧 Teknologi Pendukung

- **Database:** PostgreSQL (via Supabase)
- **Auth:** Supabase Auth (Email/Password, Google OAuth)
- **Storage:** Supabase Storage (untuk documents/avatars)
- **Realtime:** Supabase Realtime Subscriptions
- **Security:** Row Level Security (RLS)
- **Validation:** PostgreSQL CHECK constraints
- **Performance:** Indexes pada foreign keys dan frequently queried columns

---

## 📝 Catatan Implementasi

1. **Circular Dependency:** Tabel `events` dan `event_members` menggunakan `DEFERRABLE INITIALLY DEFERRED` constraint
2. **Auto Timestamps:** Trigger `update_updated_at_column()` untuk auto-update `updated_at`
3. **Soft Delete:** Menggunakan `ON DELETE SET NULL` untuk `created_by` agar history tetap ada
4. **Cascade Delete:** Hapus event akan otomatis hapus divisions, tasks, members, dll
5. **Unique Constraints:** Prevent duplicate data (e.g., user tidak bisa join event 2x)

---

**Created:** November 2025  
**Version:** 1.0  
**Status:** Ready for Implementation 🚀
