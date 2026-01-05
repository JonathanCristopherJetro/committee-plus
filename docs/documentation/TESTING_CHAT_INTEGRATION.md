# 🧪 Testing Chat Integration dengan Supabase

## Prerequisites
1. ✅ Database setup sudah di-run (Phases 6-11)
2. ✅ Supabase connected
3. ✅ User sudah login

---

## Method 1: Test dengan Console Logs

### Step 1: Check Console saat buka ChatScreen
```bash
# Buka terminal/console
npx expo start

# Buka ChatScreen di app
# Lihat console logs:
```

**Expected Output:**
```
✅ Good (Integrated):
- Fetching chat rooms for user: abc123...
- Chat rooms loaded: 0 rooms
- atau: Chat rooms loaded: [array of rooms]

❌ Bad (Not Integrated):
- No console logs
- atau: Loading mock data
```

### Step 2: Check Error Messages
```
✅ Good:
- No errors
- atau: PostgrestError (artinya connect ke Supabase tapi query ada masalah)

❌ Bad:
- "Mock data loaded"
- "Using test data"
```

---

## Method 2: Test dengan Supabase Dashboard

### Step 1: Buka Supabase Dashboard
1. Go to: https://supabase.com/dashboard
2. Pilih project Anda
3. Klik "Table Editor"
4. Pilih tabel `chat_rooms`

### Step 2: Insert Test Data
```sql
-- Di SQL Editor, run:
INSERT INTO chat_rooms (name, type, created_by, description)
VALUES ('Test Room from SQL', 'group', (SELECT id FROM users LIMIT 1), 'Testing integration');
```

### Step 3: Check App
1. Buka ChatScreen di app
2. **Tunggu maksimal 5 detik** (polling interval)
3. Lihat apakah "Test Room from SQL" muncul

**Result:**
- ✅ **Muncul dalam 5 detik** → Integrated dengan Supabase!
- ❌ **Tidak muncul** → Check connection/RLS policies

### Step 4: Pull to Refresh
1. Swipe down pada ChatScreen
2. **Instant refresh** (tidak perlu tunggu 5 detik)
3. Lihat data terbaru

---

## Method 3: Test dengan Network Monitor

### Step 1: Install React Native Debugger
```bash
# Windows
choco install react-native-debugger

# atau download dari:
# https://github.com/jhen0409/react-native-debugger/releases
```

### Step 2: Enable Network Inspector
1. Buka React Native Debugger
2. Klik "Network" tab
3. Buka ChatScreen di app

### Step 3: Check Network Requests
**Look for:**
```
✅ Good (Integrated):
Request URL: https://your-project.supabase.co/rest/v1/chat_rooms
Method: GET
Headers: 
  - apikey: your-anon-key
  - Authorization: Bearer ...

Response:
  - Status: 200 OK
  - Body: [array of chat rooms]
  - atau: [] (empty array tapi tetap dari Supabase)

Frequency: Every 5 seconds (polling)
```

```
❌ Bad (Not Integrated):
- No network requests to Supabase
- atau: Only auth requests, no chat_rooms query
```

---

## Method 4: Test dengan Database Triggers

### Step 1: Check Auto-Refresh (Polling)
```sql
-- Insert data via SQL
INSERT INTO chat_rooms (name, type, created_by)
VALUES ('Auto Refresh Test', 'group', (SELECT id FROM users LIMIT 1));
```

### Step 2: Watch ChatScreen
- Buka ChatScreen
- **JANGAN pull-to-refresh**
- Tunggu maksimal 5 detik
- Data baru harus muncul otomatis

**Result:**
- ✅ Muncul dalam 5 detik → Polling working!
- ❌ Tidak muncul → Check useEffect/interval

---

## Method 5: Test dengan Breakpoints

### Step 1: Add Breakpoint di chatService.ts
```typescript
// Line ~90 di getChatRooms function
export const getChatRooms = async (userId: string): Promise<ChatRoom[]> => {
  console.log('🔍 getChatRooms called for user:', userId); // Add this
  
  const { data, error } = await supabase
    .from('chat_rooms')
    .select(/* ... */);
  
  console.log('📦 Supabase response:', { data, error }); // Add this
  
  return data || [];
};
```

### Step 2: Check Console
```
✅ Good Output:
🔍 getChatRooms called for user: abc123...
📦 Supabase response: { data: [...], error: null }

❌ Bad Output:
- Function never called
- error: { message: "..." }
```

---

## Method 6: Visual Indicators

### Check UI Elements:

**1. Loading State:**
```
First time load:
✅ Shows ActivityIndicator
✅ "Loading..." text
```

**2. Empty State:**
```
No chat rooms:
✅ Shows "Belum ada chat room"
✅ Shows illustration/icon
```

**3. Data State:**
```
Has chat rooms:
✅ Shows list of rooms
✅ Each room has name, last message, time
✅ Shows unread count badge (if any)
```

**4. Polling Indicator:**
```
Every 5 seconds:
✅ No loading spinner (silent background refresh)
✅ Data updates automatically if changed in DB
```

---

## Quick Verification Checklist

### Code Level:
- [ ] `import { getChatRooms } from '../../services/chatService'` exists
- [ ] `import { supabase } from '../../services/supabase'` exists
- [ ] No mock data arrays in ChatScreen.tsx
- [ ] `useEffect` calls `fetchChatRooms()`
- [ ] `setInterval` for polling exists
- [ ] `clearInterval` in cleanup

### Runtime Level:
- [ ] Console shows Supabase queries
- [ ] Network tab shows requests to supabase.co
- [ ] Pull-to-refresh works
- [ ] Auto-refresh every 5 seconds
- [ ] Insert SQL → appears in app within 5s
- [ ] No "mock" or "test data" logs

### Database Level:
- [ ] Tables exist in Supabase
- [ ] RLS policies enabled
- [ ] Can query manually via SQL Editor
- [ ] Data matches what's in app

---

## Troubleshooting

### ❌ "No data appears"
**Possible causes:**
1. RLS policies blocking queries
2. User not logged in (userId empty)
3. Tables empty (no data yet)

**Solution:**
```sql
-- Check if user can read:
SELECT * FROM chat_rooms;

-- Check RLS policies:
SELECT * FROM pg_policies WHERE tablename = 'chat_rooms';

-- Temporarily disable RLS (testing only):
ALTER TABLE chat_rooms DISABLE ROW LEVEL SECURITY;
```

### ❌ "Data doesn't auto-refresh"
**Check:**
1. Polling interval running? (Check console logs every 5s)
2. userId available? (Check state)
3. Component mounted? (Check navigation)

### ❌ "Network error"
**Check:**
1. Supabase URL correct in `.env`
2. Anon key correct
3. Internet connection
4. Supabase project not paused

---

## Success Criteria ✅

**Your integration is SUCCESSFUL if:**

1. ✅ Insert data via SQL → Appears in app within 5 seconds
2. ✅ Pull-to-refresh works instantly
3. ✅ Network tab shows requests to Supabase every 5s
4. ✅ Console shows no "mock" or "test" data logs
5. ✅ Empty state shows when no data (not crash)
6. ✅ Data changes in Supabase → Reflects in app

**Your integration is NOT WORKING if:**

1. ❌ App shows hardcoded data that doesn't change
2. ❌ Insert SQL → Never appears in app
3. ❌ No network requests to Supabase
4. ❌ Polling doesn't work (manual refresh only)
5. ❌ App crashes when database empty
6. ❌ Console shows "using mock data"

---

## Next Steps After Verification

Once integrated:
1. **Create real chat rooms** (via app or SQL)
2. **Test with multiple users**
3. **Implement ChatRoomScreen** (message list)
4. **Add send message functionality**
5. **Test polling with new messages**

---

**Happy Testing! 🚀**
