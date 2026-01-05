# 📧 Email Confirmation Setup Guide

## 🚨 Masalah: Email Konfirmasi Tidak Diterima

Saat registrasi berhasil dengan log:
```json
{
  "session": null,
  "confirmation_sent_at": "2025-11-02T12:37:40.627360802Z",
  "email": "joreyjo75@gmail.com"
}
```

User berhasil dibuat tapi email tidak sampai ke inbox. Ini terjadi karena:
- Supabase menggunakan **default email provider** yang terbatas
- Email sering masuk ke **spam folder**
- Free tier memiliki **rate limit** untuk email

---

## ✅ Solusi 1: Disable Email Confirmation (Development/Testing)

**Untuk testing cepat tanpa perlu verifikasi email:**

### Langkah-langkah:

1. **Buka Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Pilih project Anda

2. **Navigate ke Authentication Settings**
   ```
   Authentication → Settings → Email Auth
   ```

3. **Disable Email Confirmations**
   - Cari bagian **"Enable email confirmations"**
   - **Uncheck** atau **Toggle OFF**
   - Klik **Save**

4. **Update Code (Opsional) - Tambah emailRedirectTo**

Ubah `RegisterScreen.tsx` untuk menambahkan redirect URL:

```tsx
const { data, error } = await supabase.auth.signUp({
  email: email.trim().toLowerCase(),
  password: password,
  options: {
    data: {
      full_name: fullName.trim(),
    },
    emailRedirectTo: 'exp://localhost:8081', // untuk Expo Go
  },
});
```

5. **Test Register Lagi**
   - User bisa langsung login setelah register
   - Tidak perlu cek email

---

## ✅ Solusi 2: Setup Custom SMTP (Production)

**Untuk production, gunakan SMTP provider sendiri:**

### A. Pilih Email Provider:

1. **Gmail** (Free, tapi ada limit)
   - Enable "Less secure app access"
   - Atau gunakan App Password

2. **SendGrid** (Recommended)
   - Free tier: 100 emails/day
   - Reliable delivery

3. **AWS SES** 
   - 62,000 emails/month free (first year)
   - High deliverability

4. **Mailgun**
   - Free tier: 5,000 emails/month

---

### B. Configure SMTP di Supabase:

1. **Go to Supabase Dashboard**
   ```
   Authentication → Settings → SMTP Settings
   ```

2. **Enable Custom SMTP**
   - Toggle ON "Enable Custom SMTP"

3. **Fill SMTP Details** (contoh untuk Gmail):
   ```
   Host: smtp.gmail.com
   Port: 587
   Username: your-email@gmail.com
   Password: your-app-password
   Sender email: your-email@gmail.com
   Sender name: Committee+ App
   ```

4. **Test Configuration**
   - Klik "Send test email"
   - Check inbox/spam

5. **Save Settings**

---

### C. Gmail App Password Setup:

1. **Enable 2FA** di Google Account
   - Go to: https://myaccount.google.com/security
   - Enable "2-Step Verification"

2. **Generate App Password**
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" dan "Other (Custom name)"
   - Nama: "Supabase SMTP"
   - Generate password (16 karakter)

3. **Copy Password** dan paste ke Supabase SMTP settings

---

## ✅ Solusi 3: Check Spam Folder

Kadang email masuk ke spam. Coba:

1. **Check Spam/Junk folder** di Gmail
2. **Search email** dari "noreply@supabase.io"
3. **Mark as Not Spam** kalau ada
4. **Add to contacts** untuk future emails

---

## ✅ Solusi 4: Custom Email Template (Opsional)

Customize email template agar lebih profesional:

### Steps:

1. **Go to Supabase Dashboard**
   ```
   Authentication → Email Templates → Confirm signup
   ```

2. **Edit Template**
   ```html
   <h2>Welcome to Committee+!</h2>
   <p>Hi {{ .Name }},</p>
   <p>Thanks for signing up! Click the link below to confirm your email:</p>
   <p><a href="{{ .ConfirmationURL }}">Confirm Email</a></p>
   ```

3. **Variables Available:**
   - `{{ .Name }}` - User's full name
   - `{{ .Email }}` - User's email
   - `{{ .ConfirmationURL }}` - Verification link
   - `{{ .SiteURL }}` - Your app URL

4. **Save Template**

---

## 🧪 Testing Steps:

### After Disabling Email Confirmation:

1. **Register new user**
   ```
   Email: test@gmail.com
   Password: Test1234!
   Full Name: Test User
   ```

2. **Check Registration Response**
   - Should see success message
   - No "check email" warning

3. **Try Login Immediately**
   - Should work without email verification

### After Setting up SMTP:

1. **Register new user**
2. **Check Email Inbox**
   - Should receive confirmation email within 1 minute
   - Check spam if not in inbox

3. **Click Confirmation Link**
   - Should redirect to app
   - User should be able to login

---

## 🔍 Troubleshooting:

### Email Still Not Received?

**Check Supabase Logs:**
```
Dashboard → Logs → API Logs
```

Filter by `auth` category, look for:
- `signup` events
- Email sending errors

**Common Issues:**

1. **"Email rate limit exceeded"**
   - Supabase free tier: 4 emails/hour
   - Solution: Wait or upgrade plan

2. **"Invalid SMTP credentials"**
   - Double check username/password
   - Ensure 2FA enabled for Gmail

3. **"Email bounced"**
   - Email address tidak valid
   - Domain email di-block

4. **"Connection timeout"**
   - SMTP port blocked (try 587 atau 465)
   - Firewall issue

---

## 📊 Current Status Check:

### Cek User di Database:

1. **Supabase Dashboard → Authentication → Users**
2. Look for your registered email
3. Check columns:
   - `email_confirmed_at` - should be NULL if not confirmed
   - `confirmation_sent_at` - timestamp email dikirim
   - `confirmed_at` - NULL kalau belum confirm

### SQL Query untuk Check:
```sql
SELECT 
  email, 
  email_confirmed_at,
  confirmation_sent_at,
  created_at
FROM auth.users
WHERE email = 'joreyjo75@gmail.com';
```

---

## 🎯 Recommendation:

**Untuk Development (sekarang):**
- ✅ **Disable email confirmations** di Supabase
- Testing jadi lebih cepat
- Tidak perlu cek email setiap kali

**Untuk Production (nanti):**
- ✅ **Setup custom SMTP** dengan SendGrid/Mailgun
- ✅ **Enable email confirmations** kembali
- ✅ **Customize email templates**
- ✅ Add password recovery email
- ✅ Monitor email deliverability

---

## 🚀 Quick Fix (Recommended untuk Testing):

**Langkah paling cepat:**

1. **Disable Email Confirmation** di Supabase Dashboard
2. **Delete test user** yang sudah ada (belum confirmed)
3. **Register ulang** dengan email yang sama
4. **Login langsung** tanpa email verification

Atau bisa langsung confirm user via SQL:

```sql
UPDATE auth.users
SET email_confirmed_at = NOW()
WHERE email = 'joreyjo75@gmail.com';
```

---

## 📝 Notes:

- Email confirmation penting untuk production
- Tapi untuk development, bisa di-disable dulu
- Jangan lupa enable kembali sebelum launch
- Always test email flow sebelum production

