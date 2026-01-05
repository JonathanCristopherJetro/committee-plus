# 👤 Dynamic User Name Feature

## ✨ Fitur Baru: Nama User yang Personal

Dashboard sekarang menampilkan **nama pertama user** yang diambil dari data registrasi!

---

## 🎯 Cara Kerja

### 1. Saat Register
```
Full Name: John Doe    ← User input nama lengkap
Email: john@gmail.com
Password: ******
```

Data `John Doe` disimpan di Supabase sebagai `user_metadata.full_name`

### 2. Saat Login & Masuk Dashboard
```javascript
// Aplikasi fetch user data
const user = await supabase.auth.getUser();

// Ambil full_name dari metadata
const fullName = user.user_metadata?.full_name; // "John Doe"

// Extract nama pertama (split by space, ambil index 0)
const firstName = fullName.split(' ')[0]; // "John"

// Tampilkan di Dashboard
"Hi, John! 👋"
```

---

## 📝 Contoh Hasil

### Input saat Register:
| Full Name | Hasil di Dashboard |
|-----------|-------------------|
| `John Doe` | `Hi, John! 👋` |
| `Jane Smith Johnson` | `Hi, Jane! 👋` |
| `Alex` | `Hi, Alex! 👋` |
| `Muhammad Ridwan` | `Hi, Muhammad! 👋` |

---

## 🔧 Implementasi Teknis

### File yang Diupdate:
- ✅ `screens/main/DashboardScreen.tsx`

### Kode yang Ditambahkan:
```typescript
const [userName, setUserName] = useState<string>('User');
const [loading, setLoading] = useState(true);

useEffect(() => {
  fetchUserProfile();
}, []);

const fetchUserProfile = async () => {
  // Get current user
  const { data: { user } } = await supabase.auth.getUser();
  
  // Get full name from metadata
  const fullName = user.user_metadata?.full_name || 'User';
  
  // Extract first name
  const firstName = fullName.split(' ')[0];
  
  setUserName(firstName);
  setLoading(false);
};
```

### UI dengan Loading State:
```tsx
{loading ? (
  <ActivityIndicator size="small" color={COLORS.primary} />
) : (
  <>
    <Text>Hi, {userName}! 👋</Text>
    <Text>Welcome back</Text>
  </>
)}
```

---

## ✅ Fitur yang Tersedia

1. **Dynamic Name Display**
   - Nama diambil dari data user saat register
   - Hanya menampilkan nama pertama (kata pertama)

2. **Fallback Handling**
   - Jika `full_name` tidak ada → gunakan email (sebelum @)
   - Jika email juga tidak ada → gunakan "User"
   - Contoh: `john@gmail.com` → "Hi, john! 👋"

3. **Loading State**
   - Menampilkan loading spinner saat fetch data
   - Smooth transition ke nama user

4. **Error Handling**
   - Console log untuk debugging
   - Tidak crash jika ada error
   - Fallback ke nama default

---

## 🧪 Testing

### Test Case 1: User dengan Full Name Lengkap
```
1. Register dengan:
   Full Name: Sarah Johnson
   Email: sarah@gmail.com
   Password: test123

2. Login
3. Hasil: "Hi, Sarah! 👋"
```

### Test Case 2: User dengan Nama Tunggal
```
1. Register dengan:
   Full Name: Alex
   Email: alex@gmail.com
   Password: test123

2. Login
3. Hasil: "Hi, Alex! 👋"
```

### Test Case 3: User dengan Nama Panjang
```
1. Register dengan:
   Full Name: Muhammad Rizki Pratama
   Email: rizki@gmail.com
   Password: test123

2. Login
3. Hasil: "Hi, Muhammad! 👋"
```

---

## 🔍 Debugging

### Melihat Data User di Console:
```javascript
// Log otomatis muncul saat Dashboard load:
console.log('Full name:', fullName);      // "John Doe"
console.log('First name:', firstName);    // "John"
```

### Cek Data di Supabase Dashboard:
1. Login ke Supabase Dashboard
2. Go to: Authentication → Users
3. Klik user yang ingin dilihat
4. Lihat `user_metadata` → `full_name`

---

## 🎨 UI/UX

### Before:
```
Hi, Bagas! 👋          ← Hard-coded
Welcome back
```

### After:
```
Hi, [YourFirstName]! 👋    ← Dynamic dari database
Welcome back
```

---

## 📱 Demo Flow

1. **Register**
   ```
   Full Name: Jetro Kusuma
   Email: jetro@gmail.com
   Password: test123
   ```

2. **Login**
   ```
   Email: jetro@gmail.com
   Password: test123
   ```

3. **Dashboard Shows**
   ```
   Hi, Jetro! 👋
   Welcome back
   ```

4. **Logout & Login Again**
   - Nama tetap muncul (data persistent)

---

## 🚀 Next Features (Optional)

Fitur yang bisa ditambahkan:
- [ ] Edit profile (update nama)
- [ ] Avatar/profile picture
- [ ] Display full name di profile screen
- [ ] Capitalize first letter otomatis

---

## ✨ Kesimpulan

✅ **Dashboard sekarang menampilkan nama user yang personal!**
✅ **Data diambil dari registrasi user**
✅ **Hanya menampilkan nama pertama untuk greeting yang lebih friendly**
✅ **Ada loading state dan error handling**

**Reload aplikasi di Expo Go untuk melihat perubahan!** 🎉
