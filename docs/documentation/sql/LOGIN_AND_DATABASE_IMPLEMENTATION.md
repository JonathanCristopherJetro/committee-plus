# Committee+ - Login & Database Implementation Guide

## 📋 Overview

Dokumen ini menjelaskan implementasi alur login dan setup database aplikasi Committee+. Aplikasi ini menggunakan **React Native Expo** dengan **Supabase** sebagai backend, menyediakan autentikasi yang aman dan basis data PostgreSQL dengan Row Level Security (RLS).

## 🔄 App Initialization Flow

### Navigation Structure
```
App Navigator (Root)
├── SplashScreen → Periksa onboarding & auth status
├── OnboardingScreen → Tampilan onboarding pertama kali
├── AuthNavigator → Login/Register/Forgot Password
│   ├── LoginScreen (Email + Google OAuth)
│   ├── RegisterScreen
│   └── ResetPasswordScreen
└── MainNavigator → Aplikasi utama
    ├── DashboardScreen
    ├── EventsListScreen
    ├── EventDetailScreen
    ├── TasksScreen
    ├── ChatScreen
    └── ProfileScreen
```

### Initialization Logic

```typescript
// AppNavigator.tsx - initializeApp()
const initializeApp = async () => {
  // 1. Load theme preference
  const pref = await AsyncStorage.getItem('theme_preference');
  setIsDark(pref === 'dark');

  // 2. Check onboarding status
  const onboardingCompleted = await checkOnboardingStatus();
  if (!onboardingCompleted) {
    setAppState('onboarding');
    return;
  }

  // 3. Check authentication status
  const { data: { session } } = await supabase.auth.getSession();
  setIsAuthenticated(!!session);
  setAppState(!!session ? 'main' : 'auth');
};
```

### Authentication State Monitoring

```typescript
// Real-time auth state listener
supabase.auth.onAuthStateChange((event, session) => {
  console.log('🔄 Auth state changed:', {
    event,
    userEmail: session?.user?.email || 'none',
    hasSession: !!session,
  });

  setIsAuthenticated(!!session);
  setAppState(!!session ? 'main' : 'auth');
});
```

## 🔐 Authentication Implementation

### Supabase Client Configuration

```typescript
// services/supabase.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'YOUR_SUPABASE_URL';
const supabaseAnonKey = 'YOUR_SUPABASE_ANON_KEY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,           // Persistent session storage
    autoRefreshToken: true,         // Auto refresh tokens
    persistSession: true,           // Persist across app restarts
    detectSessionInUrl: false,      // Disable for mobile
  },
});
```

### Email/Password Login

#### LoginScreen Implementation

```typescript
// Email validation
const isValidEmail = (email: string) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const handleLogin = async () => {
  // Validasi input
  if (!email.trim() || !isValidEmail(email.trim())) {
    Alert.alert('Error', 'Email tidak valid');
    return;
  }
  if (!password) {
    Alert.alert('Error', 'Password wajib diisi');
    return;
  }

  setLoading(true);
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: password,
    });

    if (error) {
      // Error handling
      let errorMessage = error.message;
      if (error.message.includes('Invalid login credentials')) {
        errorMessage = 'Email atau password salah';
      }
      Alert.alert('Login Gagal', errorMessage);
      return;
    }

    // Success - navigation otomatis via AppNavigator
    console.log('Login successful:', data);
  } catch (err) {
    console.error('Unexpected error:', err);
    Alert.alert('Error', 'Terjadi kesalahan tidak terduga');
  } finally {
    setLoading(false);
  }
};
```

#### Login UI Features

```typescript
// LoginScreen.tsx - Komponen utama
const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  return (
    <View style={styles.mainContainer}>
      {/* Blue gradient background */}
      <View style={styles.blueSection}>
        <LinearGradient colors={[COLORS.primary, COLORS.primaryLight]}>
          // Logo dan title
        </LinearGradient>
      </View>

      <KeyboardAvoidingView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.headerSection}>
            <Image source={require('../../assets/images/logo.png')} />
            <Text style={styles.title}>Sign in to your Account</Text>
            <Text style={styles.subtitle}>Enter your email and password</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            {/* Email Input */}
            <Input
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            {/* Password Input */}
            <Input
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {/* Login Button */}
            <Button
              title="Login"
              onPress={handleLogin}
              loading={loading}
            />

            {/* Divider */}
            <View style={styles.divider}>
              <Text style={styles.dividerText}>Or login with</Text>
            </View>

            {/* Google Login Button */}
            <TouchableOpacity
              style={styles.googleButton}
              onPress={handleGoogleLogin}
              disabled={googleLoading}
            >
              <GoogleLogo size={20} />
              <Text>Continue with Google</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};
```

### Google OAuth Implementation

#### Supabase Google OAuth Setup

1. **Dashboard Configuration:**
   - Go to Supabase Dashboard → Authentication → Providers
   - Enable Google provider
   - Add Authorized domains: `committeeapp://auth/callback`
   - Configure OAuth consent screen

2. **App Configuration:**
   ```typescript
   const handleGoogleLogin = async () => {
     try {
       setGoogleLoading(true);

       const { data, error } = await supabase.auth.signInWithOAuth({
         provider: 'google',
         options: {
           redirectTo: 'committeeapp://auth/callback',
           skipBrowserRedirect: false,
         },
       });

       if (error) {
         Alert.alert('Login Gagal', error.message);
         return;
       }

       if (data?.url) {
         // Start polling for auth completion
         startOAuthPolling();

         // Open browser for OAuth
         await WebBrowser.openBrowserAsync(data.url, {
           dismissButtonStyle: 'cancel',
           presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
         });
       }
     } catch (err) {
       Alert.alert('Error', err.message);
     } finally {
       setGoogleLoading(false);
     }
   };
   ```

3. **OAuth Polling Mechanism:**
   ```typescript
   const startOAuthPolling = () => {
     const pollingInterval = setInterval(async () => {
       try {
         const { data: session, error } = await supabase.auth.getSession();

         if (session?.session) {
           clearInterval(pollingInterval);
           setOAuthPolling(null);
           setGoogleLoading(false);
           Alert.alert('Login Berhasil!', `Selamat datang ${session.session.user.email}!`);
           return;
         }

         console.log('⏳ Polling check: no auth session yet...');
       } catch (err) {
         console.log('Polling check failed:', err);
       }
     }, 3000); // Check every 3 seconds

     setOAuthPolling(pollingInterval);

     // Timeout after 30 seconds
     setTimeout(() => {
       clearInterval(pollingInterval);
       setOAuthPolling(null);
       setGoogleLoading(false);
       Alert.alert('OAuth Timeout', 'Login Google gagal. Coba refresh aplikasi.');
     }, 30000);
   };
   ```

## 🗄️ Database Implementation

### Setup Database - Approach 2: Deferrable Constraints

#### Prerequisites
- Supabase project aktif
- SQL Editor access di Supabase Dashboard

#### Step-by-Step Database Setup

1. **Copy & Paste Setup Script:**
   - File: `database/database_setup_approach2.sql`
   - Buka Supabase Dashboard → SQL Editor
   - Paste seluruh script
   - Klik **"RUN"**

2. **Verifikasi Setup:**
   - Cek Table Editor untuk memastikan semua tabel terbuat
   - Konfirmasi RLS policies aktif
   - Test insert basic data

### Core Tables Schema

#### 1. profiles (extends auth.users)
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### 2. events
```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'planning'
    CHECK (status IN ('planning', 'in_progress', 'completed', 'cancelled')),
  budget DECIMAL(12, 2),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT valid_dates CHECK (end_date >= start_date)
);
```

#### 3. event_members (Tabel pivot dengan deferrable foreign key)
```sql
CREATE TABLE event_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  division_id UUID REFERENCES divisions(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'member'
    CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(event_id, user_id),

  -- DEFERRABLE FOREIGN KEY
  CONSTRAINT fk_event_members_event
    FOREIGN KEY (event_id)
    REFERENCES events(id)
    ON DELETE CASCADE
    DEFERRABLE INITIALLY DEFERRED
);
```

### Row Level Security (RLS) Policies

#### Enable RLS
```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_members ENABLE ROW LEVEL SECURITY;
-- ... enable untuk semua tabel
```

#### Sample Policies

```sql
-- Users can view events they are members of
CREATE POLICY "Users can view events they are members of"
  ON events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = events.id
      AND event_members.user_id = auth.uid()
    )
  );

-- Event owners and admins can update events
CREATE POLICY "Event owners and admins can update events"
  ON events FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = events.id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );
```

### Database Indexes untuk Performance

```sql
-- Event indexes
CREATE INDEX idx_events_created_by ON events(created_by);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_start_date ON events(start_date);

-- Event members indexes
CREATE INDEX idx_event_members_event_id ON event_members(event_id);
CREATE INDEX idx_event_members_user_id ON event_members(user_id);
CREATE INDEX idx_event_members_division_id ON event_members(division_id);

-- Task indexes
CREATE INDEX idx_tasks_event_id ON tasks(event_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
```

### Auto-Update Triggers

#### Timestamp Updates
```sql
-- Function untuk update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply ke semua tabel
CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### Chat Auto-Creation Triggers
```sql
-- Auto-create event chat room
CREATE OR REPLACE FUNCTION create_event_chat_room()
RETURNS TRIGGER AS $$
DECLARE
  new_room_id UUID;
BEGIN
  INSERT INTO chat_rooms (event_id, name, type, created_by)
  VALUES (NEW.id, NEW.name || ' - General Chat', 'event', NEW.created_by)
  RETURNING id INTO new_room_id;

  INSERT INTO chat_participants (room_id, user_id, role)
  VALUES (new_room_id, NEW.created_by, 'admin');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## 🔒 Security Implementation

### Authentication Security
- **JWT Tokens**: Token-based authentication
- **Session Persistence**: AsyncStorage untuk mobile
- **Auto Token Refresh**: Tokens otomatis diperbarui
- **Secure Logout**: Session dihapus sepenuhnya

### Data Security
- **Row Level Security**: Database-level access control
- **Parameterized Queries**: Mencegah SQL injection
- **Foreign Key Constraints**: Data integrity
- **Cascading Deletes**: Automatic cleanup

### File Storage Security
```sql
-- Storage bucket untuk file uploads
CREATE POLICY "Users can upload to their event buckets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'event-files' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
```

## 📱 App Configuration

### Environment Variables

```bash
# app.json untuk Expo
{
  "expo": {
    "scheme": "committeeapp",
    "extra": {
      "supabaseUrl": "YOUR_SUPABASE_URL",
      "supabaseAnonKey": "YOUR_SUPABASE_ANON_KEY"
    }
  }
}
```

### App Linking Setup

```json
// app.json - Android
{
  "intentFilters": [
    {
      "action": "VIEW",
      "data": [
        {
          "scheme": "committeeapp"
        }
      ],
      "category": ["BROWSABLE", "DEFAULT"]
    }
  ]
}

// app.json - iOS
{
  "scheme": "committeeapp",
  "associatedDomains": ["applinks:YOUR_DOMAIN.com"]
}
```

## 🔄 Testing Implementation

### Authentication Testing
```typescript
// Test login functionality
describe('Authentication', () => {
  it('should login with valid credentials', async () => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'test@example.com',
      password: 'password123'
    });
    expect(error).toBeNull();
    expect(data.session).toBeTruthy();
  });

  it('should handle invalid credentials', async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: 'test@example.com',
      password: 'wrongpassword'
    });
    expect(error).toBeTruthy();
  });
});
```

### Database Testing
```sql
-- Test RLS policies
SET LOCAL auth.uid TO 'some-user-id';

-- Should work (user is event member)
SELECT * FROM events WHERE id = 'event-id';

-- Should fail (user is not member)
SET LOCAL auth.uid TO 'other-user-id';
SELECT * FROM events WHERE id = 'event-id';
```

## 🚀 Deployment Checklist

### Pre-Deployment
- [ ] **Supabase Setup Complete**
  - Database script executed
  - RLS policies configured
  - Storage buckets created

- [ ] **Authentication Configured**
  - Email provider enabled
  - Google OAuth configured
  - App schemes registered

- [ ] **App Configuration**
  - Environment variables set
  - Deep linking configured
  - App icons and assets ready

### Testing Checklist
- [ ] **Login Flow**
  - Email/password login works
  - Google OAuth works
  - Session persistence
  - Logout functionality

- [ ] **Database**
  - RLS policies enforced
  - Indexes optimized
  - Triggers working

- [ ] **Error Handling**
  - Network errors handled
  - Invalid credentials
  - Session expiry

## 📝 Troubleshooting

### Common Issues

#### OAuth Loading Forever
```
Issue: Google OAuth polling hangs
Solution: Check redirect URI matches exactly
Workaround: Manual browser URL copy-paste
```

#### RLS Policy Errors
```
Issue: No data returned from queries
Solution: Verify user is properly authenticated
Check: auth.uid() returns correct user ID
```

#### Database Setup Fails
```
Issue: Deferrable constraints cause issues
Solution: Use approach 1 script instead (simpler constraints)
Fallback: Manual table creation step-by-step
```

#### Session Not Persisting
```
Issue: User logged out on app restart
Solution: Check AsyncStorage implementation
Verify: supabase.auth persistence config
```

### Debugging Tools

```typescript
// Debug auth state
supabase.auth.onAuthStateChange((event, session) => {
  console.log('Auth event:', event);
  console.log('Session:', session?.user?.email);
});

// Debug database queries
const { data, error } = await supabase.from('events').select('*');
if (error) console.error('DB Error:', error);
```

---

## 🎯 Quick Start Commands

```bash
# 1. Setup project
git clone <repo-url>
cd committee-app
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with Supabase credentials

# 3. Setup database
# Copy database/database_setup_approach2.sql to Supabase SQL Editor
# Run the script

# 4. Start development
npm start
# Choose platform (iOS/Android/Web)

# 5. Build for production
npx expo build:android
npx expo build:ios
```

---

**Catatan:** Implementasi ini menggunakan supabase-js v2+, React Navigation v6, dan Expo SDK ~54. Pastikan semua dependencies kompatibel sebelum deployment.
