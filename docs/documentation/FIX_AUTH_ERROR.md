# 🔧 Fix: AuthApiError - Invalid Refresh Token

## Error yang Muncul
```
AuthApiError: Invalid Refresh Token: Refresh Token Not Found
```

## Penyebab
1. **Session expired** - Refresh token sudah kadaluarsa
2. **Corrupt storage** - AsyncStorage memiliki data session yang corrupt
3. **User belum login** - User belum pernah login atau sudah logout
4. **Token mismatch** - Development vs Production environment berbeda

---

## ✅ Solution 1: Clear AsyncStorage (Quickest Fix)

### Method A: Via Code (Tambah tombol clear)

Tambahkan tombol temporary di ChatScreen untuk clear session:

```typescript
// Add to ChatScreen.tsx imports
import AsyncStorage from '@react-native-async-storage/async-storage';

// Add this function
const clearSession = async () => {
  try {
    await AsyncStorage.clear();
    await supabase.auth.signOut();
    console.log('✅ Session cleared');
    Alert.alert('Success', 'Session cleared. Please restart app and login again.');
  } catch (error) {
    console.error('Error clearing session:', error);
  }
};

// Add button in render (temporary debug button)
<TouchableOpacity onPress={clearSession} style={{padding: 10, backgroundColor: 'red'}}>
  <Text style={{color: 'white'}}>Clear Session (Debug)</Text>
</TouchableOpacity>
```

### Method B: Via React Native Debugger

1. Open React Native Debugger
2. Open Console
3. Run:
```javascript
AsyncStorage.clear().then(() => console.log('Cleared!'));
```

### Method C: Uninstall & Reinstall App

1. Uninstall app dari device/emulator
2. Run `npx expo start --clear`
3. Reinstall app
4. Login fresh

---

## ✅ Solution 2: Graceful Session Handling (Best Practice)

Update ChatScreen untuk handle expired session dengan baik:

```typescript
const fetchUserId = async () => {
  try {
    // Try to get current user
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.log('Auth error:', error.message);
      
      // Clear corrupt session
      if (error.message.includes('Refresh Token')) {
        console.log('Clearing corrupt session...');
        await supabase.auth.signOut();
        await AsyncStorage.removeItem('supabase.auth.token');
      }
      
      // Try to get session as fallback
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        return;
      }
      
      // No valid session - user needs to login
      setUserId('');
      return;
    }
    
    if (user) {
      setUserId(user.id);
    }
  } catch (error) {
    console.error('Error fetching user:', error);
    setUserId('');
  }
};
```

---

## ✅ Solution 3: Add Login Check in ChatScreen

Show login message jika user belum login:

```typescript
// In ChatScreen render
if (!userId && !loading) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.emptyContainer}>
        <Ionicons name="log-in-outline" size={64} color={COLORS.textSecondary} />
        <Text style={styles.emptyText}>Silakan login terlebih dahulu</Text>
        <Button
          title="Login"
          onPress={() => navigation.navigate('Login')}
        />
      </View>
    </SafeAreaView>
  );
}
```

---

## ✅ Solution 4: Update Supabase Client Config

Add better error handling di supabase.ts:

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || 'https://zbmfvmlnlzbuuxzipyfv.supabase.co';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || 'eyJhbGci...';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Add error handler
    flowType: 'pkce', // Better for mobile
  },
  global: {
    headers: {
      'x-client-info': 'committee-app',
    },
  },
});

// Add session cleanup on error
supabase.auth.onAuthStateChange(async (event, session) => {
  console.log('Auth state changed:', event);
  
  if (event === 'TOKEN_REFRESHED') {
    console.log('✅ Token refreshed successfully');
  }
  
  if (event === 'SIGNED_OUT') {
    console.log('🔓 User signed out');
    await AsyncStorage.removeItem('supabase.auth.token');
  }
  
  if (event === 'USER_UPDATED') {
    console.log('👤 User updated');
  }
});
```

---

## 🧪 Testing Steps

### Step 1: Clear Session
```bash
# Via terminal in project root
npx expo start --clear
```

### Step 2: Login Fresh
1. Open app
2. Go to Login screen
3. Login dengan email/password atau Google
4. Verify session works

### Step 3: Check ChatScreen
1. Navigate to ChatScreen
2. Should NOT show refresh token error
3. Should either:
   - Show chat rooms (if logged in)
   - Show "Please login" (if not logged in)

---

## 🔍 Debugging

### Check Current Session
```typescript
const checkSession = async () => {
  const { data: { session }, error } = await supabase.auth.getSession();
  console.log('Current session:', session);
  console.log('Session error:', error);
};
```

### Check AsyncStorage
```typescript
const checkStorage = async () => {
  const keys = await AsyncStorage.getAllKeys();
  console.log('AsyncStorage keys:', keys);
  
  const authKey = keys.find(k => k.includes('supabase'));
  if (authKey) {
    const value = await AsyncStorage.getItem(authKey);
    console.log('Auth data:', value);
  }
};
```

---

## 📝 Quick Fix Summary

**Immediate Fix:**
```bash
1. Shake device → Reload
2. atau: npx expo start --clear
3. Login again
```

**Permanent Fix:**
1. ✅ Add error handling in fetchUserId (DONE)
2. ✅ Add userId check in fetchChatRooms (DONE)
3. ✅ Add login prompt if no user
4. ✅ Add session cleanup on auth errors

---

## ⚠️ Important Notes

1. **Dev vs Prod**: Session tokens are environment-specific. If you switch between dev/prod, clear session.

2. **Expo Go Limitation**: Expo Go shares storage between projects. Clear storage when switching projects.

3. **Token Expiry**: Supabase tokens expire. The `autoRefreshToken: true` should handle this, but corrupt sessions need manual clearing.

4. **RLS Policies**: Even with valid session, RLS policies might block queries. Check Supabase dashboard.

---

## ✅ Prevention

To prevent this error in future:

1. **Always handle auth errors gracefully**
2. **Don't assume user is logged in**
3. **Add loading states**
4. **Show helpful error messages**
5. **Clear session on logout**
6. **Test with expired tokens**

---

**Status:** Error should now be handled gracefully! 🎉
