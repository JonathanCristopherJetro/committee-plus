# 🔐 Google OAuth Login - Setup Guide

## Status: ✅ Implemented (Needs Configuration)

Fitur Google OAuth Login sudah **fully implemented** di kode. Yang perlu dilakukan hanya **konfigurasi** di Supabase dan Google Cloud Console.

---

## 📋 Checklist

### ✅ Already Done:
- [x] Install `expo-auth-session` & `expo-web-browser`
- [x] Implement OAuth flow di LoginScreen
- [x] Add "Login with Google" button
- [x] Implement polling mechanism
- [x] Configure app scheme: `committeeapp`
- [x] Add loading states & error handling

### ⚠️ Need Configuration:
- [ ] Enable Google OAuth di Supabase
- [ ] Create Google Cloud OAuth Client
- [ ] Configure Redirect URIs
- [ ] Test Google login flow

---

## 🚀 Setup Instructions

### Step 1: Google Cloud Console

1. **Go to Google Cloud Console:**
   - https://console.cloud.google.com/

2. **Create New Project (or use existing):**
   ```
   Project Name: COMMITTEE+ App
   Location: No organization
   ```

3. **Enable Google+ API:**
   ```
   APIs & Services → Library → Search "Google+ API" → Enable
   ```

4. **Create OAuth 2.0 Client ID:**
   ```
   APIs & Services → Credentials → Create Credentials → OAuth Client ID
   
   Application Type: Web Application
   Name: COMMITTEE+ OAuth Client
   
   Authorized JavaScript Origins:
   - https://zbmfvmlnlzbuuxzipyfv.supabase.co
   
   Authorized Redirect URIs:
   - https://zbmfvmlnlzbuuxzipyfv.supabase.co/auth/v1/callback
   ```

5. **Copy Credentials:**
   ```
   ✅ Client ID: [COPY THIS]
   ✅ Client Secret: [COPY THIS]
   ```

6. **Configure OAuth Consent Screen:**
   ```
   User Type: External
   
   App Information:
   - App Name: COMMITTEE+
   - User Support Email: your@email.com
   - App Logo: (optional)
   
   Developer Contact:
   - your@email.com
   
   Scopes:
   - .../auth/userinfo.email
   - .../auth/userinfo.profile
   - openid
   
   Test Users: (add your email for testing)
   ```

---

### Step 2: Supabase Dashboard

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard
   - Select project: zbmfvmlnlzbuuxzipyfv

2. **Enable Google Provider:**
   ```
   Authentication → Providers → Google
   
   ☑ Enable Google Provider
   
   Authorized Client IDs:
   - [PASTE CLIENT ID dari Google Console]
   
   Client ID (for OAuth):
   - [PASTE CLIENT ID dari Google Console]
   
   Client Secret (for OAuth):
   - [PASTE CLIENT SECRET dari Google Console]
   ```

3. **Configure Redirect URLs:**
   ```
   Authentication → URL Configuration
   
   Redirect URLs:
   - committeeapp://auth/callback
   - exp://localhost:8081/--/auth/callback
   - http://localhost:8081
   ```

4. **Save Configuration**

---

### Step 3: Test Implementation

#### Test 1: Development (Expo Go)

```bash
# Start Expo
cd committee-app
npx expo start

# Scan QR code dengan Expo Go
```

**Expected Flow:**
```
1. Open app → Login Screen
2. Click "Login with Google"
3. Loading spinner shows
4. Browser opens with Google login
5. Select/login with Google account
6. Authorize app
7. Browser redirects
8. App detects session (polling)
9. Success alert appears
10. Auto navigate to Dashboard
```

#### Test 2: Check Console Logs

Terminal akan menampilkan:
```
Starting Google login...
Redirect URI: committeeapp://auth/callback
OAuth URL generated: https://...
Browser opened successfully for OAuth
🔄 Starting OAuth polling...
⏳ Polling check: no auth session yet...
🎉 OAuth completed! User: user@gmail.com
```

#### Test 3: Verify User in Supabase

```
Supabase Dashboard → Authentication → Users

Should see new user:
- Email: your-google-email@gmail.com
- Provider: Google
- Last Sign In: Just now
```

---

## 🧪 Testing Scenarios

### Scenario 1: Success Flow
```
Input: Click "Login with Google"
Expected: 
- Browser opens
- Login successful
- Redirect to app
- Navigate to Dashboard
- User data saved
```

### Scenario 2: User Cancels
```
Input: Click "Login with Google" → Close browser
Expected:
- Polling continues
- Timeout after 30s
- Show retry option
- Loading state stops
```

### Scenario 3: Network Error
```
Input: Click "Login with Google" (no internet)
Expected:
- Show network error
- Suggest checking connection
- Button re-enabled
```

### Scenario 4: Provider Not Configured
```
Input: Click "Login with Google" (no setup)
Expected:
- Error: "Google OAuth Provider tidak aktif"
- Guide to enable provider
```

---

## 🔧 Troubleshooting

### Problem 1: "Redirect URI Mismatch"
```
Error: redirect_uri_mismatch

Solution:
1. Check Google Console → Authorized Redirect URIs
2. Add: https://zbmfvmlnlzbuuxzipyfv.supabase.co/auth/v1/callback
3. Wait 5-10 minutes for propagation
4. Try again
```

### Problem 2: "OAuth Provider Not Enabled"
```
Error: Google OAuth Provider tidak aktif

Solution:
1. Go to Supabase → Authentication → Providers
2. Enable Google
3. Add Client ID & Secret
4. Save
```

### Problem 3: "Browser Not Redirecting"
```
Issue: Browser opens but doesn't redirect back

Solution:
1. Check app.json has: "scheme": "committeeapp"
2. Rebuild app: Stop Expo → npx expo start --clear
3. Test deep link: npx uri-scheme open committeeapp://auth/callback
```

### Problem 4: "Polling Timeout"
```
Error: OAuth polling timeout - 30 seconds

Solution:
1. Close browser manually
2. Return to app
3. Click "Try Again"
4. Or: Refresh app (shake → reload)
```

### Problem 5: "Session Not Created"
```
Issue: Login successful but no session

Solution:
1. Check Supabase logs (Dashboard → Logs)
2. Verify user created (Authentication → Users)
3. Check network tab for auth requests
4. Try logout and login again
```

---

## 📱 Deep Linking Test

### Test Deep Link Manually:

**iOS:**
```bash
npx uri-scheme open committeeapp://auth/callback --ios
```

**Android:**
```bash
npx uri-scheme open committeeapp://auth/callback --android
```

**Expected Result:**
```
App opens → Check logs for callback URL
```

---

## 🔍 Debug Mode

### Enable Debug Logs:

Kode sudah include console.log:
```typescript
console.log('Starting Google login...');
console.log('Redirect URI:', redirectUri);
console.log('OAuth URL generated:', data.url);
console.log('🔄 Starting OAuth polling...');
console.log('⏳ Polling check: no auth session yet...');
console.log('🎉 OAuth completed! User:', session.session.user.email);
```

**View Logs:**
```bash
# Terminal tempat npx expo start berjalan
# Atau shake device → Open React DevTools
```

---

## 📊 Implementation Details

### Code Flow:

```typescript
handleGoogleLogin() {
  ↓
  setGoogleLoading(true)
  ↓
  supabase.auth.signInWithOAuth({
    provider: 'google',
    redirectTo: 'committeeapp://auth/callback'
  })
  ↓
  startOAuthPolling() // Check session every 3s
  ↓
  WebBrowser.openBrowserAsync(oauthUrl)
  ↓
  [User logs in at Google]
  ↓
  Browser redirects: committeeapp://auth/callback
  ↓
  Polling detects session
  ↓
  Alert.alert('Login Berhasil!')
  ↓
  AppNavigator auto-navigates to Dashboard
  ↓
  setGoogleLoading(false)
}
```

### Polling Mechanism:

```typescript
- Check: Every 3 seconds
- Max Duration: 30 seconds (10 checks)
- On Success: Clear interval + show success
- On Timeout: Clear interval + prompt retry
- On Error: Continue polling (until timeout)
```

---

## ✨ User Experience

### Before OAuth Setup:
```
[Login Screen]
  Email: _____
  Password: _____
  [Login] [Register]
  
  or continue with
  
  [Login with Google] ← Shows error if clicked
```

### After OAuth Setup:
```
[Login Screen]
  Email: _____
  Password: _____
  [Login] [Register]
  
  or continue with
  
  [Login with Google] ← Fully functional!
  
Flow:
1. Click button → Loading spinner
2. Browser opens automatically
3. Login with Google
4. Browser closes automatically
5. Success alert
6. Dashboard appears
```

---

## 🎯 Next Steps

1. **Complete Setup:**
   - [ ] Follow Step 1 (Google Cloud Console)
   - [ ] Follow Step 2 (Supabase Dashboard)
   - [ ] Test flow (Step 3)

2. **Test Different Scenarios:**
   - [ ] Successful login
   - [ ] User cancellation
   - [ ] Network errors
   - [ ] Multiple accounts

3. **Production Readiness:**
   - [ ] Remove test users (if internal testing)
   - [ ] Verify consent screen
   - [ ] Add privacy policy URL
   - [ ] Add terms of service URL

4. **Optional Enhancements:**
   - [ ] Add Apple Sign In
   - [ ] Add Facebook Login
   - [ ] Add remember me option
   - [ ] Add biometric auth

---

## 📞 Support

**If you encounter issues:**

1. Check Supabase logs:
   - Dashboard → Logs → Auth logs

2. Check Google Cloud logs:
   - APIs & Services → Credentials → View logs

3. Check app console:
   - Terminal output dari `npx expo start`

4. Test deep linking:
   - `npx uri-scheme open committeeapp://auth/callback`

---

## ✅ Completion Checklist

Before marking as "Done":

- [ ] Google Cloud OAuth Client created
- [ ] Client ID & Secret copied to Supabase
- [ ] Redirect URIs configured
- [ ] OAuth consent screen configured
- [ ] Test login successful
- [ ] User created in Supabase
- [ ] Session persists after app restart
- [ ] Error handling works
- [ ] Polling mechanism works
- [ ] Deep linking works

---

**Setup time estimate: 15-30 minutes**

**Difficulty: Easy** (just configuration, no coding needed!)
