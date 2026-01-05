# Testing Guide - COMMITTEE+ App

## 📱 Testing Login & Register

### ✅ Validasi yang Sudah Ditambahkan:

#### Register Screen:
1. **Validasi Nama Lengkap**: Tidak boleh kosong
2. **Validasi Email**: 
   - Tidak boleh kosong
   - Harus format email valid (contoh: user@example.com)
   - Akan di-trim dan lowercase otomatis
3. **Validasi Password**:
   - Tidak boleh kosong
   - Minimal 6 karakter
   - Harus match dengan konfirmasi password
4. **Error Handling**: Menampilkan pesan error yang jelas

#### Login Screen:
1. **Validasi Email**:
   - Tidak boleh kosong
   - Harus format email valid
   - Akan di-trim dan lowercase otomatis
2. **Validasi Password**: Tidak boleh kosong
3. **Error Messages**: Pesan error yang user-friendly
4. **Auto Navigation**: Otomatis ke Dashboard setelah login berhasil

---

## 🧪 Cara Testing:

### Test Register:
```
1. Buka aplikasi di Expo Go
2. Klik tombol "Register" di Login Screen
3. Isi form:
   - Full Name: John Doe
   - Email: test@example.com (gunakan email yang VALID)
   - Password: test123
   - Confirm Password: test123
4. Klik "Register"
5. Jika berhasil: Alert "Registrasi Berhasil!" → Redirect ke Login
6. Jika gagal: Cek pesan error
```

### Test Login:
```
1. Di Login Screen, masukkan:
   - Email: test@example.com (email yang sudah didaftarkan)
   - Password: test123
2. Klik "Login"
3. Jika berhasil: Otomatis masuk ke Dashboard
4. Jika gagal: Cek pesan error
```

---

## 🔍 Troubleshooting:

### Error: "Format email tidak valid"
**Penyebab**: Email yang dimasukkan tidak memenuhi format standar
**Solusi**: 
- Pastikan email menggunakan format: `user@domain.com`
- Contoh valid: `john@gmail.com`, `test@yahoo.com`
- Contoh invalid: `test`, `test@`, `@test.com`

### Error: "Invalid login credentials"
**Penyebab**: Email atau password salah
**Solusi**: 
- Pastikan sudah register terlebih dahulu
- Cek apakah email dan password sesuai
- Password case-sensitive (huruf besar/kecil berpengaruh)

### Error: "Email not confirmed"
**Penyebab**: Email belum diverifikasi (jika Supabase memerlukan verifikasi)
**Solusi**: 
- Cek email untuk link verifikasi dari Supabase
- Atau disable email verification di Supabase Dashboard

---

## 🎯 Tips untuk Development:

### Untuk Testing Cepat (tanpa verifikasi email):
1. Buka Supabase Dashboard
2. Go to: Authentication → Settings
3. Disable "Enable email confirmations"
4. Sekarang bisa langsung login setelah register

### Untuk Melihat User yang Terdaftar:
1. Buka Supabase Dashboard
2. Go to: Authentication → Users
3. Lihat daftar user yang sudah register

### Untuk Test Logout:
1. Login ke Dashboard
2. Scroll ke bawah ke "Quick Actions"
3. Klik tombol "Logout"
4. Akan kembali ke Login Screen

---

## 📊 Console Logs untuk Debugging:

Aplikasi sekarang menampilkan log di console untuk debugging:
- `Attempting to register with email: ...`
- `Registration successful: ...`
- `Registration error: ...`
- `Attempting to login with email: ...`
- `Login successful: ...`
- `Login error: ...`

Untuk melihat logs:
1. Di Expo Go, shake device
2. Pilih "Open React DevTools"
3. Atau lihat terminal tempat `npx expo start` berjalan

---

## ✨ Fitur yang Sudah Berfungsi:

- ✅ Register user baru dengan email & password
- ✅ Login dengan email & password
- ✅ Logout functionality
- ✅ Session persistence (tetap login setelah restart app)
- ✅ Auto-redirect setelah login/logout
- ✅ Validasi input lengkap
- ✅ Error handling yang baik
- ✅ Loading states
- ✅ User-friendly error messages

---

## 🔐 Supabase Configuration:

URL: `https://zbmfvmlnlzbuuxzipyfv.supabase.co`
Storage: AsyncStorage (untuk persist session)

Jika ingin menggunakan Supabase project sendiri:
1. Update `app.json`:
   ```json
   "extra": {
     "supabaseUrl": "YOUR_SUPABASE_URL",
     "supabaseAnonKey": "YOUR_ANON_KEY"
   }
   ```
2. Restart Expo
