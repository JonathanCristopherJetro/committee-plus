# COMMITTEE App
### Deskripsi aplikasi:
COMMITTEE+ adalah aplikasi mobile berbasis Supabase yang dirancang untuk memudahkan manajemen dan koordinasi internal kepanitiaan event.
Aplikasi ini membantu Ketua Panitia dalam mengatur struktur organisasi, mengundang anggota melalui QR Code, mengelola tugas per divisi, dan memantau progress event secara real time.
Selain itu, fitur AI Task Assistant akan membantu menyusun daftar tugas dan timeline otomatis berdasarkan jenis event, sehingga koordinasi antar divisi menjadi lebih efisien dan profesional.
### Target user:
Ketua dan anggota panitia event kampus (BEM, UKM, Himpunan, Panitia Acara Kampus)
Organisasi atau komunitas yang sering menyelenggarakan kegiatan internal
Mahasiswa atau tim volunteer yang membutuhkan sistem koordinasi formal.
### Fitur-fitur utama (minimal 5 fitur):
1. Fitur Komunikasi & Chat Internal
2. Fitur Timeline & Event Progress Monitoring
3. Fitur Log Aktivitas
4. Fitur Task Division Manajemen
5. Fitur Document Center
6. Fitur Notifikasi & Reminder Otomatis
7. Fitur Absensi & Kehadiran Panitia

### User flow diagram:

Berikut adalah *user flow* dasar untuk dua skenario utama: **(1) Ketua membuat event dan mengundang anggota** dan **(2) Anggota bergabung dengan event dan mengelola tugas**.

**Alur 1: Ketua (Admin) Membuat Event**

1.  **Mulai** -> Buka Aplikasi.
2.  Pilih **"Buat Event Baru"**.
3.  Isi detail event (Nama, Tanggal, Jenis Event).
4.  *Opsi (AI)*: "Mau generate daftar tugas & timeline otomatis?" -> (Ya/Tidak).
5.  Event terbuat -> Masuk ke **Dashboard Event (Admin)**.
6.  Navigasi ke menu "Divisi" -> Buat Divisi (Acara, Humas, Logistik, dll.).
7.  Navigasi ke menu "Anggota" -> Klik **"Undang Anggota"**.
8.  Sistem menampilkan **QR Code** unik & link undangan.
9.  Bagikan QR Code ke calon anggota -> **Selesai**.

**Alur 2: Anggota Bergabung & Mengerjakan Tugas**

1.  **Mulai** -> Buka Aplikasi.
2.  Pilih **"Gabung Event"**.
3.  **Scan QR Code** yang diberikan Ketua.
4.  Konfirmasi bergabung & **Pilih Divisi** (jika diwajibkan).
5.  Masuk ke **Dashboard Event (Anggota)**.
6.  Lihat "Tugas Saya" di dashboard atau navigasi ke menu "Tugas".
7.  Lihat daftar tugas (To Do, In Progress, Done).
8.  Pilih satu tugas -> Kerjakan tugas di dunia nyata.
9.  Update status tugas (misal: dari "To Do" -> "In Progress" atau "Selesai").
10. Ketua/Koordinator menerima notifikasi & progress di timeline ter-update -> **Selesai**.

Berikut ini adalah gambar user flow sementara:
![alt text](images/userflow.png)
---

### Wireframe/Mockup (low-fidelity):
Gambar Wireframe Aplikasi:
    ![wireframe](images/wireframe.png)


### Database Schema Design**:
   ### Tabel dan Field yang Dibutuhkan

*(Catatan: Supabase secara otomatis menangani tabel `auth.users`. Kita akan membuat tabel `profiles` untuk menyimpan data publik user.)*

1.  **`profiles`** (Menyimpan data publik pengguna)
    * `id` (uuid, Primary Key, Foreign Key ke `auth.users.id`)
    * `full_name` (text)
    * `avatar_url` (text, link ke Supabase Storage)
    * `phone_number` (text, opsional)

2.  **`events`** (Menyimpan data setiap event)
    * `id` (uuid, Primary Key)
    * `name` (text, not null)
    * `description` (text)
    * `event_date` (timestamp)
    * `event_type` (text, misal: "Seminar", "Konser", "Lomba" - untuk AI)
    * `created_by` (uuid, Foreign Key ke `profiles.id`)
    * `invite_code` (text, unique, untuk QR code)
    * `created_at` (timestamp, default now())

3.  **`divisions`** (Daftar divisi dalam satu event)
    * `id` (uuid, Primary Key)
    * `event_id` (uuid, Foreign Key ke `events.id`)
    * `name` (text, misal: "Acara", "Humas", "Logistik")

4.  **`members`** (Tabel penghubung/junction antara user, event, dan divisi)
    * `id` (uuid, Primary Key)
    * `user_id` (uuid, Foreign Key ke `profiles.id`)
    * `event_id` (uuid, Foreign Key ke `events.id`)
    * `division_id` (uuid, Foreign Key ke `divisions.id`, nullable)
    * `role` (text, enum: "Ketua", "Koordinator", "Anggota", default: "Anggota")
    * `joined_at` (timestamp, default now())

5.  **`tasks`** (Daftar semua tugas)
    * `id` (uuid, Primary Key)
    * `event_id` (uuid, Foreign Key ke `events.id`)
    * `division_id` (uuid, Foreign Key ke `divisions.id`, nullable)
    * `title` (text, not null)
    * `description` (text)
    * `status` (text, enum: "todo", "in_progress", "done", default: "todo")
    * `due_date` (timestamp)
    * `created_by` (uuid, Foreign Key ke `profiles.id`)
    * `created_at` (timestamp, default now())

6.  **`task_assignees`** (Menangani *assignment* tugas, karena 1 tugas bisa >1 orang)
    * `id` (uuid, Primary Key)
    * `task_id` (uuid, Foreign Key ke `tasks.id`)
    * `user_id` (uuid, Foreign Key ke `profiles.id`)

7.  **`documents`** (Fitur Document Center)
    * `id` (uuid, Primary Key)
    * `event_id` (uuid, Foreign Key ke `events.id`)
    * `division_id` (uuid, Foreign Key ke `divisions.id`, nullable)
    * `file_name` (text)
    * `file_url` (text, link ke Supabase Storage)
    * `file_type` (text, misal: "pdf", "docx")
    * `uploaded_by` (uuid, Foreign Key ke `profiles.id`)
    * `uploaded_at` (timestamp, default now())

8.  **`messages`** (Fitur Chat Internal)
    * `id` (uuid, Primary Key)
    * `event_id` (uuid, Foreign Key ke `events.id`)
    * `division_id` (uuid, Foreign Key ke `divisions.id`, nullable - jika null, berarti chat umum)
    * `sender_id` (uuid, Foreign Key ke `profiles.id`)
    * `content` (text)
    * `created_at` (timestamp, default now())

9.  **`activity_logs`** (Fitur Log Aktivitas)
    * `id` (uuid, Primary Key)
    * `event_id` (uuid, Foreign Key ke `events.id`)
    * `user_id` (uuid, Foreign Key ke `profiles.id`)
    * `action_text` (text, misal: "Budi menyelesaikan tugas 'Buat Proposal'")
    * `created_at` (timestamp, default now())

10. **`attendance_sessions`** (Sesi absen yang dibuka, misal: "Rapat Pleno 1")
    * `id` (uuid, Primary Key)
    * `event_id` (uuid, Foreign Key ke `events.id`)
    * `name` (text)
    * `session_time` (timestamp)
    * `is_open` (boolean, default: true)

11. **`attendance_records`** (Rekaman siapa yang hadir di sesi mana)
    * `id` (uuid, Primary Key)
    * `session_id` (uuid, Foreign Key ke `attendance_sessions.id`)
    * `user_id` (uuid, Foreign Key ke `profiles.id`)
    * `check_in_time` (timestamp, default now())

### Relasi Antar Tabel (Ringkasan)

* **One-to-One:**
    * `auth.users` (1) --- (1) `profiles`

* **One-to-Many:**
    * `profiles` (1) --- (Many) `events` (Satu user bisa membuat banyak event)
    * `events` (1) --- (Many) `divisions` (Satu event punya banyak divisi)
    * `events` (1) --- (Many) `tasks` (Satu event punya banyak tugas)
    * `events` (1) --- (Many) `documents` (Satu event punya banyak dokumen)
    * `events` (1) --- (Many) `messages` (Satu event punya banyak chat)
    * `events` (1) --- (Many) `activity_logs`
    * `events` (1) --- (Many) `attendance_sessions`
    * `attendance_sessions` (1) --- (Many) `attendance_records`

* **Many-to-Many:**
    * `profiles` (Many) --- `members` --- (Many) `events` (Banyak user bisa join banyak event)
    * `tasks` (Many) --- `task_assignees` --- (Many) `profiles` (Banyak tugas bisa di-assign ke banyak user)
    * *Relasi implisit:* Anggota dan Divisi terhubung melalui tabel `members`.

    Gambar ERD sementara:
    ![alt text](images/erd.png)