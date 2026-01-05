# GUIDE TUGAS BESAR PEMROGRAMAN MOBILE
## Periode: Pertemuan 8-14 (Post-UTS hingga UAS)

---

## 📋 OVERVIEW PROJECT

### Deskripsi
Setelah mempelajari fundamental React Native di **pertemuan 1-7**, Anda akan mengembangkan sebuah aplikasi mobile menggunakan **React Native + Expo + Supabase** dari **pertemuan 8-14** (7 pertemuan). Project ini mensimulasikan kondisi real-world development dimana saya akan berperan sebagai **client** yang akan memberikan requirement, feedback, dan meminta perubahan seperti di dunia kerja nyata.

### Struktur Kuliah (16 Pertemuan Total)
- **Pertemuan 1-7**: Fundamental React Native (teori & praktik)
- **Pertemuan 8 (UTS)**: Ujian Tengah Semester
- **Pertemuan 8-14**: Pengerjaan Tugas Besar (Project Development)
- **Pertemuan 15-16**: Presentasi Final & UAS

### Tujuan Pembelajaran
1. Mampu mengembangkan aplikasi mobile end-to-end
2. Memahami workflow development dengan version control (Git/GitHub)
3. Mampu berkolaborasi dalam tim
4. Mampu merespon dan mengimplementasikan feedback client
5. Memahami integrasi frontend dengan backend (Supabase)

---

## 👥 PEMBAGIAN KELOMPOK

- **Jumlah kelompok**: 7 kelompok
- **Anggota per kelompok**: 2 orang
- **Pembagian tugas**: Fleksibel, tapi harus jelas kontribusi masing-masing anggota

> ⚠️ **Penting**: Semua anggota kelompok harus aktif berkontribusi. Commit history GitHub akan menjadi salah satu indikator penilaian individu.

---

## 🛠️ TECH STACK WAJIB

| Technology | Fungsi | Dokumentasi |
|------------|--------|-------------|
| **React Native** | Framework mobile | https://reactnative.dev/ |
| **Expo** | Development platform | https://docs.expo.dev/ |
| **Supabase** | Backend & Database | https://supabase.com/docs |
| **GitHub** | Version Control | https://docs.github.com/ |

### Additional Libraries (Opsional)
- React Navigation (untuk navigasi antar screen)
- Expo Image Picker (untuk upload gambar)
- React Hook Form (untuk form management)
- Zustand / Context API (untuk state management)

---

## 📅 TIMELINE & DELIVERABLES

### **Pertemuan 8 (UTS + Project Briefing)**
**Agenda:**
- Ujian Tengah Semester (UTS)
- Project briefing & team formation
- Penjelasan guide tugas besar

**Deliverables:**
- Pembentukan kelompok (submit via LMS)
- Pemilihan tema aplikasi (lihat pilihan tema di bawah)
- Setup GitHub repository via GitHub Classroom

**Deadline:** Akhir pertemuan 8

---

### **Pertemuan 9: Proposal & Design**
**Deliverables:**
1. **Document Proposal** (PDF/Markdown) berisi:
   - Deskripsi aplikasi
   - Target user
   - Fitur-fitur utama (minimal 5 fitur)
   - User flow diagram
   
2. **Wireframe/Mockup** (low-fidelity):
   - Minimal 5 screen utama
   - Bisa menggunakan: Figma, Draw.io, atau sketsa manual (difoto)

3. **Database Schema Design**:
   - Tabel apa saja yang dibutuhkan
   - Relasi antar tabel
   - Field-field yang diperlukan

**Deadline:** H-1 sebelum pertemuan 9  
**Format Submit:** Upload ke GitHub repository di folder `/docs`

---

### **Pertemuan 10: Development Sprint 1 (Week 1)**
**Focus:** 
- Setup project (Expo + Supabase)
- Implementasi UI dasar
- Setup navigation
- Minimal 2-3 screen skeleton sudah ada

**Tips:**
- Commit regularly (minimal 2-3x per minggu)
- Buat branch untuk setiap fitur
- Gunakan Pull Request untuk merge

---

### **Pertemuan 11: Development Sprint 1 (Week 2)**
**Focus:**
- Lanjutan implementasi UI
- Integrasi autentikasi (login/register)
- Setup Supabase tables
- Navigasi antar screen

**Target:** Minimal 3 screen sudah jalan dengan navigasi

---

### **Pertemuan 12: MONITORING 1 - Presentasi UI/UX & Progress Code**
**Yang dipresentasikan:**
1. **Demo aplikasi** (running di emulator/device):
   - Screen yang sudah selesai
   - Navigasi antar screen
   - Autentikasi (login/register)

2. **Code walkthrough**:
   - Struktur folder
   - Komponen utama
   - Integrasi Supabase

3. **Progress report**:
   - Apa yang sudah selesai
   - Kendala yang dihadapi
   - Rencana 2 minggu ke depan

**Durasi:** 10 menit/kelompok (7 menit presentasi + 3 menit Q&A)  
**Format:** Live demo + slide (opsional)

> 💡 **Note**: Saya akan memberikan feedback dan mungkin ada **perubahan requirement** di sini!

---

### **Pertemuan 13: Development Sprint 2 (Week 1)**
**Focus:**
- Implementasi fitur-fitur utama
- Integrasi CRUD dengan Supabase
- Perbaikan berdasarkan feedback Monitoring 1
- Handle error & validation

**Expected Progress:**
- Minimal 5 screen sudah selesai
- Fitur CRUD utama sudah berfungsi
- Database integration solid

---

### **Pertemuan 14: Development Sprint 2 (Week 2) + MONITORING 2**

**Development Focus (sebelum presentasi):**
- Polish UI/UX
- Bug fixing
- Implementasi fitur tambahan
- Testing

**MONITORING 2 - Presentasi Final UI/UX & Code Review:**

**Yang dipresentasikan:**
1. **Full demo aplikasi**:
   - Semua fitur yang sudah selesai
   - Flow lengkap dari awal sampai akhir

2. **Technical deep dive**:
   - Penjelasan implementasi fitur kompleks
   - Handling edge cases
   - Performance optimization (jika ada)

3. **Code quality**:
   - Clean code practices
   - Dokumentasi (comments, README)
   - Testing (jika ada)

**Durasi:** 12 menit/kelompok (9 menit presentasi + 3 menit Q&A)

> 💡 **Note**: Feedback di sini adalah final feedback sebelum UAS!

---

### **Pertemuan 15: Final Preparation & Konsultasi**
**Focus:**
- Final bug fixing
- Polish UI/UX berdasarkan feedback Monitoring 2
- Persiapan presentasi final
- Update dokumentasi lengkap

**Format:** Konsultasi kelompok (tidak ada presentasi formal)  
**Catatan:** Saya akan tersedia untuk konsultasi last-minute

---

### **Pertemuan 16 (UAS): PRESENTASI FINAL & DEMO APLIKASI**
**Yang dipresentasikan:**
1. **Aplikasi final** (full demo):
   - Semua fitur berfungsi dengan baik
   - UI/UX yang polished
   - Error handling yang baik

2. **Technical presentation**:
   - Arsitektur aplikasi
   - Keputusan teknis yang diambil (dan alasannya)
   - Challenges & solutions

3. **Live Q&A**:
   - Pertanyaan teknis dari dosen
   - Pertanyaan tentang implementasi tertentu
   - Kemungkinan request fitur on-the-spot (harus bisa jelaskan cara implementasinya)

**Durasi:** 15 menit/kelompok (10 menit presentasi + 5 menit Q&A)

---

## 📊 RINGKASAN TIMELINE

| Pertemuan | Minggu ke- | Agenda Utama |
|-----------|------------|--------------|
| 1-7 | 1-7 | **Fundamental React Native** |
| 8 | 8 | **UTS + Project Briefing** |
| 9 | 9 | Proposal & Design |
| 10-11 | 10-11 | Development Sprint 1 |
| 12 | 12 | **MONITORING 1** (Presentasi) |
| 13-14 | 13-14 | Development Sprint 2 + **MONITORING 2** |
| 15 | 15 | Final Preparation & Konsultasi |
| 16 | 16 | **UAS - PRESENTASI FINAL** |

---

## 🎯 PILIHAN TEMA APLIKASI

Pilih salah satu tema berikut (atau usulkan tema sendiri dengan approval dosen):

1. **E-Commerce / Marketplace**
2. **Task Management / To-Do App**
3. **Social Media**
4. **Booking / Reservation System**
5. **Educational / E-Learning App**
6. **Health / Fitness Tracker**
7. **Event Management**
8. **Food Delivery / Restaurant App**
9. **Finance / Expense Tracker**
10. **News / Content Reader**

> 💡 **Catatan**: Anda bebas menentukan fitur-fitur aplikasi sesuai kreativitas, selama memenuhi fitur wajib yang tercantum di bawah. Tema di atas hanya sebagai panduan umum.

---

## ✅ FITUR WAJIB (UNTUK SEMUA TEMA)

### Must Have (Wajib ada untuk lulus):
1. **Autentikasi** - Register, Login, Logout, Session management
2. **Minimal 5 Screen** - dengan navigasi yang baik antar screen
3. **CRUD Operations** - Create, Read, Update, Delete data
4. **Database Integration** - Minimal 3 tabel di Supabase dengan relasi
5. **Form Validation** - Input validation dan error handling

### Should Have (Target nilai A):
6. **Image Upload** - Upload dan display gambar
7. **Search & Filter** - Fitur pencarian dan filtering data
8. **Responsive Design** - Layout rapi, loading states, error states

### Nice to Have (Bonus):
9. Push Notification
10. Dark Mode
11. Offline Mode
12. Advanced Animation
13. Unit Testing

---

## 📊 RUBRIK PENILAIAN

| Komponen | Bobot | Kriteria |
|----------|-------|----------|
| **Monitoring 1** | 15% | Proposal, wireframe, database design, progress code |
| **Monitoring 2** | 20% | UI implementation, fitur selesai, code quality |
| **Presentasi Final (UAS)** | 25% | Demo aplikasi, penjelasan teknis, Q&A |
| **Code Quality** | 15% | Clean code, struktur folder, dokumentasi, commit history |
| **Fungsionalitas** | 15% | Fitur berfungsi, bug handling, UX |
| **Kontribusi Individu** | 10% | GitHub commit history, peer review |

**Total: 100%**

### Detail Penilaian Code Quality:
- Clean code practices (naming, structure)
- Proper component composition
- Comments untuk logic kompleks
- README.md yang lengkap
- Commit messages yang descriptive
- Regular commits (tidak numpuk di akhir)

---

## 🔧 GITHUB WORKFLOW

### Setup Awal:
1. Accept invitation dari GitHub Classroom
2. Clone repository ke lokal
3. Setup Expo project
4. First commit & push

### Daily Workflow:
```bash
# Sebelum mulai coding
git pull origin main

# Buat branch untuk fitur baru
git checkout -b feature/nama-fitur

# Setelah selesai coding
git add .
git commit -m "feat: deskripsi perubahan"
git push origin feature/nama-fitur

# Buat Pull Request di GitHub
# Minta review dari partner
# Merge setelah OK
```

### Commit Message Convention:
```
feat: menambahkan fitur baru
fix: memperbaiki bug
docs: update dokumentasi
style: perubahan styling
refactor: refactoring code
```

### Struktur Folder yang Recommended:
```
/my-app
├── /assets              # Images, fonts, etc
├── /components          # Reusable components
│   ├── /common          # Button, Input, etc
│   └── /specific        # ProductCard, etc
├── /screens             # Screen components
├── /navigation          # Navigation setup
├── /services            # API calls, Supabase config
├── /utils               # Helper functions
├── /constants           # Colors, fonts, etc
├── /docs                # Documentation
│   ├── proposal.md
│   ├── wireframes/
│   └── database-schema.md
├── App.js
├── README.md
└── package.json
```

---

## 📚 DOKUMENTASI WAJIB

### 1. README.md (di root folder)
Harus berisi:
```markdown
# Nama Aplikasi

## Deskripsi
Penjelasan singkat tentang aplikasi

## Anggota Kelompok
- Nama 1 (NPM) - Role
- Nama 2 (NPM) - Role

## Tech Stack
- React Native
- Expo
- Supabase

## Fitur
1. Fitur 1
2. Fitur 2
...

## Cara Menjalankan
1. Clone repository
2. `npm install`
3. Setup Supabase (lihat .env.example)
4. `expo start`

## Screenshots
[Tambahkan screenshots aplikasi]

## Link Demo
[Jika ada video demo]
```

### 2. Database Schema Documentation
File: `/docs/database-schema.md`
- Gambar ERD
- Penjelasan tiap tabel
- Relasi antar tabel

### 3. API Documentation
File: `/docs/api-documentation.md`
- Endpoint yang digunakan
- Request/Response format

---

## ⚠️ PERATURAN & KETENTUAN

### DO's ✅
- Commit regularly (minimal 2-3x per minggu)
- Komunikasi aktif dengan partner kelompok
- Bertanya jika ada kesulitan
- Menghadiri semua sesi monitoring
- Test aplikasi di real device (tidak hanya emulator)

### DON'Ts ❌
- Copy-paste code tanpa memahami
- Commit semua code di akhir (akan ketahuan!)
- Free-riding (tidak berkontribusi)
- Menggunakan template premium berbayar
- Plagiarisme dari kelompok lain

### Konsekuensi Pelanggaran:
- **Plagiarisme**: Nilai 0 untuk semua anggota kelompok
- **Free-riding**: Pengurangan nilai individu hingga 50%
- **Tidak hadir monitoring tanpa alasan**: Pengurangan nilai monitoring tersebut

---

## 💡 TIPS & BEST PRACTICES

### 1. Time Management
- Jangan menunda-nunda
- Breakdown task menjadi bagian kecil
- Gunakan GitHub Issues untuk tracking task

### 2. Komunikasi Tim
- Daily/weekly standup (informal)
- Bagi tugas yang jelas
- Review code satu sama lain

### 3. Development
- Start simple, then iterate
- Test di real device secara berkala
- Handle error dengan baik (jangan biarkan app crash)
- Simpan credentials di .env (jangan di-commit!)

### 4. Presentasi
- Practice sebelum presentasi
- Siapkan aplikasi dalam kondisi siap demo
- Antisipasi pertanyaan teknis
- Tunjukkan enthusiasm!

### 5. Dealing with "Client Cerewet" (saya)
- Dengarkan requirement dengan baik
- Klarifikasi jika tidak jelas
- Jangan defensive saat diberi feedback
- Implementasikan feedback dengan cepat

---

## 🎓 KRITERIA KESUKSESAN

Aplikasi Anda dianggap berhasil jika:

1. ✅ Semua fitur wajib berfungsi dengan baik
2. ✅ Tidak ada critical bug
3. ✅ UI/UX user-friendly dan konsisten
4. ✅ Code terstruktur dengan baik
5. ✅ Dokumentasi lengkap
6. ✅ Kedua anggota kelompok berkontribusi aktif
7. ✅ Responsif terhadap feedback client

---

## 📌 CHECKLIST SEBELUM SUBMISSION FINAL

### Technical:
- [ ] Semua fitur wajib sudah diimplementasikan
- [ ] Aplikasi tidak crash saat digunakan
- [ ] Handle error dengan graceful
- [ ] Loading states untuk async operations
- [ ] Form validation berfungsi
- [ ] Database integration berfungsi sempurna
- [ ] Autentikasi berfungsi (login/logout/register)

### Code Quality:
- [ ] Code sudah di-refactor dan clean
- [ ] Tidak ada console.log yang tidak perlu
- [ ] Proper naming conventions
- [ ] Components terpisah dengan baik
- [ ] Comments untuk logic kompleks

### Documentation:
- [ ] README.md lengkap dengan screenshots
- [ ] Database schema terdokumentasi
- [ ] API documentation (jika ada custom API)
- [ ] Setup instructions jelas

### GitHub:
- [ ] Commit history teratur dan descriptive
- [ ] Tidak ada credentials di repository
- [ ] .gitignore sudah proper
- [ ] Kedua anggota punya commit yang seimbang

### Presentation:
- [ ] Slide presentasi sudah siap (jika diperlukan)
- [ ] Demo scenario sudah dipractice
- [ ] Aplikasi sudah di-test di device
- [ ] Siap menjawab pertanyaan teknis

---

## 🚀 PENUTUP

Project ini adalah kesempatan Anda untuk:
- Belajar development cycle yang real
- Build portfolio project
- Praktik soft skills (komunikasi, problem-solving)
- Pengalaman kerja dalam tim

**Remember**: Saya di sini sebagai "client" yang akan menantang Anda, tapi juga sebagai dosen yang ingin melihat Anda sukses. Jangan ragu untuk bertanya dan berkonsultasi!

**Good luck dan selamat coding!** 🎉

---

**Contact:**
- Email: aidil@lecturer.itk.ac.id
- Office: B206
- Office Hours: Senin Sesi 3

---

*Dokumen ini adalah guide lengkap untuk Tugas Besar Pemrograman Mobile. Simpan dan jadikan referensi selama pengerjaan project.*

*Last updated: 13 Oktober 2025*