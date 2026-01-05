# Chat Feature - Supabase Integration Guide

**Date:** November 15, 2025  
**Branch:** feat/Chats  
**Status:** ✅ Implemented - Ready to Use  
**Update Method:** 🔄 Auto-Polling (No Realtime Required)

## Overview

Fitur chat telah diintegrasikan dengan Supabase database menggunakan **auto-polling** untuk live updates. Mock data telah dihapus dan diganti dengan data real dari database. 

**Important:** Implementasi ini **TIDAK memerlukan Realtime subscription** sehingga bisa bekerja di Supabase Free Tier.

## 📋 Prerequisites

Sebelum menggunakan fitur chat, pastikan:

### 1. ✅ Database Setup Sudah Dijalankan

Jalankan SQL setup di Supabase Dashboard:

```bash
1. Buka Supabase Dashboard
2. Klik "SQL Editor" di sidebar
3. Klik "New Query"
4. Copy paste semua isi file: committee-app/database/database_setup_approach2.sql
5. Klik "RUN" (F5)
6. Verifikasi tabel chat sudah dibuat:
   - chat_rooms
   - chat_participants
   - chat_messages
   - chat_message_reactions
   - chat_typing_indicators
```

### 2. ⏭️ SKIP Enable Realtime (Tidak Diperlukan!)

**GOOD NEWS:** Anda **TIDAK PERLU** enable realtime di Supabase!

```
❌ SKIP: Database → Replication → Enable Realtime
✅ WORKS: Auto-polling sudah cukup untuk live updates
```

**Why?**
- Realtime tidak tersedia di Free Tier
- Polling method sudah memberikan UX yang baik
- Update delay hanya 5 detik (acceptable)

### 3. ✅ Punya Event dengan Members

Chat rooms otomatis dibuat saat:
- Event baru dibuat (auto-create event chat)
- Event members ditambahkan (auto-join chat)

## 🏗️ Architecture

### File Structure

```
committee-app/
├── services/
│   └── chatService.ts          # ✅ NEW - Chat API & Real-time
├── screens/
│   └── main/
│       └── ChatScreen.tsx      # ✅ UPDATED - Real data integration
└── database/
    └── database_setup_approach2.sql  # ✅ UPDATED - Chat tables added
```

### Data Flow

```
User Opens ChatScreen
    ↓
Fetch User ID from Supabase Auth
    ↓
Call getChatRooms(userId) from chatService
    ↓
Query chat_rooms + join participants, messages, events
    ↓
Display chat rooms in FlatList
    ↓
Start Auto-Polling (setInterval every 5 seconds)
    ↓
Every 5 seconds:
    - Fetch latest chat rooms
    - Update UI automatically
    - Show new messages/unread count
    ↓
User pulls down to refresh?
    - Instant manual refresh
    ↓
User navigates away?
    - Clear interval (stop polling)
```

## 🔧 Implementation Details

### chatService.ts Functions

#### **Chat Rooms**
```typescript
// Get all chat rooms for user
const rooms = await getChatRooms(userId);

// Get single chat room
const room = await getChatRoom(roomId);

// Create new chat room
const room = await createChatRoom(name, type, eventId, divisionId);

// Update chat room
await updateChatRoom(roomId, { name: 'New Name' });

// Delete chat room
await deleteChatRoom(roomId);
```

#### **Chat Participants**
```typescript
// Get participants in room
const participants = await getParticipants(roomId);

// Add participant
await addParticipant(roomId, userId, 'member');

// Remove participant
await removeParticipant(roomId, userId);

// Update settings (mute, pin)
await updateParticipantSettings(roomId, userId, { is_muted: true });
```

#### **Chat Messages**
```typescript
// Get messages in room
const messages = await getMessages(roomId, limit, offset);

// Send message
const message = await sendMessage(roomId, 'Hello!', 'text');

// Send with reply
const reply = await sendMessage(roomId, 'Reply', 'text', replyToId);

// Edit message
await editMessage(messageId, 'Edited text');

// Delete message (soft delete)
await deleteMessage(messageId);

// Mark room as read
await markRoomAsRead(roomId);
```

#### **Real-time Subscriptions** (⚠️ Optional - Requires Supabase Pro)
```typescript
// OPTIONAL: Only if you upgrade to Supabase Pro
// and enable Realtime subscriptions

// Subscribe to new messages
const channel = subscribeToMessages(roomId, (newMessage) => {
  console.log('New message:', newMessage);
});

// Subscribe to typing indicators
const typingChannel = subscribeToTypingIndicators(roomId, (typingUsers) => {
  console.log('Users typing:', typingUsers);
});

// Subscribe to room updates (for chat list)
const roomChannel = subscribeToRoomUpdates(userId, () => {
  // Refresh chat rooms
});

// Unsubscribe
await unsubscribe(channel);
```

**Note:** Real-time subscriptions **tidak digunakan** dalam implementasi saat ini. Kami menggunakan **polling** sebagai gantinya.

## 📱 ChatScreen Features

### Current Features (Implemented)

| Feature | Status | Description |
|---------|--------|-------------|
| **Display Chat Rooms** | ✅ | Show all user's chat rooms |
| **Auto-Refresh (Polling)** | ✅ | Update every 5 seconds automatically |
| **Pull to Refresh** | ✅ | Manual instant refresh |
| **Unread Badge** | ✅ | Show unread message count |
| **Search** | ✅ | Search chat rooms by name |
| **Loading State** | ✅ | Show loading spinner |
| **Empty State** | ✅ | Show when no chats |
| **Time Ago** | ✅ | Display relative time |
| **Room Types** | ✅ | Event/Division/Group/Direct |
| **Avatar Generation** | ✅ | Auto-generate avatars |
| **~~Real-time Updates~~** | ⚠️ | Uses polling instead (Free Tier) |

### UI Components

#### **Header**
- Title: "Chats"
- Refresh button

#### **Search Bar**
- Search by room name
- Clear button when typing

#### **Chat Room Card**
- Avatar (auto-generated)
- Room name (event/division name)
- Room type icon (📅/👥/👨‍👩‍👧‍👦/💬)
- Last message preview
- Time ago
- Unread badge (if > 0)

#### **States**
- **Loading:** Spinner with "Loading chats..." (initial load only)
- **Refreshing:** Pull-to-refresh indicator
- **Polling:** Background refresh (no spinner, seamless)
- **Empty:** Icon with "No Chats Yet" message
- **Error:** (TODO: Add error state)

## 🎯 How Chat Rooms Are Created

### Auto-created Event Chat

Saat event dibuat, otomatis terbuat chat room:

```sql
-- Trigger: auto_create_event_chat
CREATE TABLE events (id: '123', name: 'INSPACE 2026')
    ↓
CREATE TABLE chat_rooms (
    event_id: '123',
    name: 'INSPACE 2026 - General Chat',
    type: 'event',
    created_by: creator_id
)
    ↓
INSERT INTO chat_participants (
    room_id: chat_room_id,
    user_id: creator_id,
    role: 'admin'
)
```

### Auto-join Event Members

Saat member ditambahkan ke event:

```sql
-- Trigger: auto_add_to_event_chat
INSERT INTO event_members (event_id, user_id)
    ↓
Find chat_room WHERE event_id = event_id
    ↓
INSERT INTO chat_participants (
    room_id: chat_room_id,
    user_id: new_member_id,
    role: based on event_role
)
```

## 📊 Data Structure Example

### ChatRoom Object
```typescript
{
  id: 'uuid-123',
  name: 'INSPACE 2026 - General Chat',
  type: 'event',
  event_id: 'event-uuid',
  event: {
    id: 'event-uuid',
    name: 'INSPACE 2026'
  },
  last_message: {
    id: 'msg-uuid',
    message: 'Hello everyone!',
    message_type: 'text',
    created_at: '2025-11-15T10:30:00Z',
    sender: {
      id: 'user-uuid',
      full_name: 'John Doe',
      avatar_url: null
    }
  },
  unread_count: 5,
  participants_count: 15,
  last_message_at: '2025-11-15T10:30:00Z',
  created_at: '2025-11-01T08:00:00Z'
}
```

## � Polling Configuration

### Current Setup

```typescript
// ChatScreen.tsx
useEffect(() => {
  if (userId) {
    fetchChatRooms(); // Initial fetch
    
    // Auto-refresh every 5 seconds
    const pollingInterval = setInterval(() => {
      fetchChatRooms();
    }, 5000); // ← Configure this value
    
    return () => clearInterval(pollingInterval);
  }
}, [userId]);
```

### Recommended Intervals

| Use Case | Interval | Pros | Cons |
|----------|----------|------|------|
| **Very Active Chat** | 3000ms (3s) | ⚡ Fast updates | 🔋 Battery drain |
| **Normal Use** ⭐ | 5000ms (5s) | ⚡ Good balance | - |
| **Battery Saver** | 10000ms (10s) | 🔋 Efficient | ⏱️ Slower updates |
| **Conservative** | 15000ms (15s) | 🔋 Best battery | ⏱️ Noticeable delay |

**Current:** 5000ms (5 seconds) - Recommended for most use cases

### How to Change

Edit `committee-app/screens/main/ChatScreen.tsx`:

```typescript
// Find line ~50
const pollingInterval = setInterval(() => {
  fetchChatRooms();
}, 5000); // ← Change this number

// Examples:
}, 3000);  // 3 seconds
}, 5000);  // 5 seconds (current)
}, 10000); // 10 seconds
}, 15000); // 15 seconds
```

### Advanced: Adaptive Polling

Adjust interval based on activity:

```typescript
const [pollingInterval, setPollingInterval] = useState(5000);

// Increase interval if no new messages for 5 minutes
useEffect(() => {
  const lastActivity = chatRooms[0]?.last_message_at;
  const timeSinceActivity = Date.now() - new Date(lastActivity).getTime();
  
  if (timeSinceActivity > 5 * 60 * 1000) {
    setPollingInterval(15000); // Slow down to 15s
  } else {
    setPollingInterval(5000); // Keep at 5s
  }
}, [chatRooms]);
```

See `CHAT_WITHOUT_REALTIME.md` for more strategies.

---

## �🔄 Real-time Workflow

### Message Sent Flow (With Polling)

```
User A sends message in Event Chat
    ↓
Insert into chat_messages table
    ↓
Trigger: update_chat_room_last_message
    ↓
Update chat_rooms.last_message_at
    ↓
Wait for next polling cycle (max 5 seconds)
    ↓
User B's ChatScreen polling interval fires
    ↓
Call getChatRooms(userId)
    ↓
Fetch updated data from database
    ↓
Update UI with new message
    ↓
New message appears with unread badge
```

**Update Delay:** Maximum 5 seconds (configurable)

### Polling vs Realtime Comparison

| Aspect | Polling (Current) | Realtime (Pro) |
|--------|------------------|----------------|
| **Update Delay** | 0-5 seconds | < 1 second |
| **Supabase Tier** | ✅ Free | ❌ Pro only |
| **Battery Usage** | Medium | Low |
| **Bandwidth** | Medium | Low |
| **Implementation** | ✅ Simple | Complex |
| **User Experience** | Good | Excellent |
| **Cost** | $0 | $25+/month |

## 🚀 Testing Guide

### 1. Test dengan Data yang Ada

Jika sudah punya event dengan members:

```bash
1. Open app → Login
2. Navigate to "Chats" tab
3. You should see event chat room(s)
4. Verify:
   ✓ Event name displayed
   ✓ "📅 Event Chat" label
   ✓ Last message preview (or "No messages yet")
   ✓ Time ago displayed
   ✓ Auto-refresh every 5 seconds (watch for changes)
```

### 2. Test Auto-Polling

```bash
Method 1: Via SQL Editor (Simulate message)
Terminal 1 (User A - Phone/Emulator):
1. Login as User A
2. Open Chats screen
3. Keep screen open
4. Watch for auto-update (within 5 seconds)

Terminal 2 (Supabase Dashboard):
1. Open Supabase → SQL Editor
2. Run query to send test message:

INSERT INTO chat_messages (room_id, sender_id, message)
VALUES (
  'your-room-id-here',
  'user-a-id-here',
  'Test message from SQL!'
);

Terminal 1:
→ Wait up to 5 seconds
→ Chat list should auto-update
→ New message appears in preview
→ Time updates to "Just now"

Method 2: Test Pull-to-Refresh
1. Open Chats screen
2. Swipe down to refresh
3. Verify instant update (no 5s delay)
```

### 3. Test Polling Interval

```bash
# Monitor polling in action
1. Open app with Chrome DevTools/Flipper
2. Watch Network tab
3. You should see:
   - Initial request on screen load
   - Subsequent requests every 5 seconds
   - Requests stop when you navigate away
```

### 3. Test Unread Count

```bash
1. User A opens chat room (TODO: implement ChatRoomScreen)
2. User A sends message
3. User B opens Chats screen
4. User B should see unread badge with count: 1
5. User B opens chat room (marks as read)
6. Badge should disappear
```

## 🐛 Troubleshooting

### Chat rooms tidak muncul

**Check:**
```sql
-- 1. Cek apakah ada chat_rooms
SELECT * FROM chat_rooms;

-- 2. Cek apakah user sudah jadi participant
SELECT * FROM chat_participants WHERE user_id = 'your-user-id';

-- 3. Cek RLS policies
SELECT * FROM chat_rooms WHERE id IN (
  SELECT room_id FROM chat_participants WHERE user_id = auth.uid()
);
```

**Solution:**
- Buat event baru (akan auto-create chat room)
- Atau manual insert chat room di SQL Editor

### Realtime tidak bekerja

**This is EXPECTED!** ✅

Kami **tidak menggunakan realtime** dalam implementasi ini.

**Current Method:** Auto-polling (refresh every 5 seconds)

**Check:**
```typescript
// ChatScreen.tsx - Should see this code:
const pollingInterval = setInterval(() => {
  fetchChatRooms();
}, 5000);
```

**Verify Polling:**
1. Open Chats screen
2. Insert test message via SQL
3. Wait up to 5 seconds
4. Screen should update automatically

### Polling tidak berjalan

**Check:**
```typescript
console.log('Polling started for userId:', userId);
```

**Common Issues:**
1. `userId` belum loaded → Wait for auth
2. Component unmounted → Navigate back to Chats
3. Interval cleared → Check cleanup code

**Solution:**
```typescript
// Verify polling interval exists
useEffect(() => {
  console.log('Setting up polling...');
  const interval = setInterval(() => {
    console.log('Polling now...');
    fetchChatRooms();
  }, 5000);
  
  return () => {
    console.log('Clearing polling...');
    clearInterval(interval);
  };
}, [userId]);
```

### Unread count tidak update

**Check:**
```sql
-- Verify function exists
SELECT get_unread_count('room-id', 'user-id');

-- Check last_read_at
SELECT last_read_at FROM chat_participants 
WHERE room_id = 'room-id' AND user_id = 'user-id';
```

**Solution:**
```sql
-- Manual mark as read
SELECT mark_room_as_read('room-id', 'user-id');
```

## 📝 Next Steps (TODO)

### 1. Create ChatRoomScreen
Halaman untuk conversation detail:
- Message list (with pagination)
- Chat input with send button
- Auto-refresh messages (polling)
- Typing indicators (optional)
- Message reactions
- Reply to message
- Edit/delete own messages

### 2. Optimize Polling (Optional)
Current: 5 second interval (works well)

Options to improve:
- **Focus-based polling:** Only poll when tab is active
- **Adaptive polling:** Increase interval when idle
- **Manual refresh only:** Remove auto-polling for max battery

See: `CHAT_WITHOUT_REALTIME.md` for alternatives

### 3. Push Notifications
- Setup Expo notifications
- Send notification on new message
- Handle notification tap → open chat room
- Background polling for new messages

### 4. File Sharing
- Upload images
- Upload files
- Preview images in chat
- Download files

### 5. Additional Features
- Voice messages
- Message search
- Pin important messages
- Mute conversations
- Archive chats
- Message forwarding

### 6. Upgrade to Realtime (Future)
If you upgrade to Supabase Pro:
- Enable Realtime in Supabase Dashboard
- Replace polling with subscribeToRoomUpdates()
- Get instant updates (< 1 second)
- Better battery efficiency

## 📚 Resources

- [Supabase Database Docs](https://supabase.com/docs/guides/database)
- [React Native FlatList](https://reactnative.dev/docs/flatlist)
- [React Native setInterval](https://reactnative.dev/docs/timers)
- [Polling Best Practices](https://javascript.info/long-polling)
- [CHAT_WITHOUT_REALTIME.md](./CHAT_WITHOUT_REALTIME.md) - Alternative polling strategies

## ✅ Summary

**What's Working:**
- ✅ Real database connection
- ✅ Mock data removed
- ✅ **Auto-polling (5 second interval)**
- ✅ Pull-to-refresh manual option
- ✅ Auto-create event chats
- ✅ Auto-add members to chats
- ✅ Unread count tracking
- ✅ Search functionality
- ✅ Loading & empty states
- ✅ **Works on Supabase Free Tier**

**What's Different (vs Realtime):**
- 🔄 Uses **polling** instead of realtime subscriptions
- ⏱️ Update delay: 0-5 seconds (vs instant)
- 💰 **Free** (no Supabase Pro needed)
- 🔋 Medium battery usage (vs low)
- 📡 Medium bandwidth (vs low)

**What's Next:**
- 🔜 ChatRoomScreen (conversation view)
- 🔜 Send messages UI
- 🔜 Optional: Optimize polling strategy
- 🔜 Optional: Upgrade to Realtime (if Pro)

**Performance:**
- ⚡ Update speed: Good (5s max delay)
- 🔋 Battery: Medium (acceptable)
- 📶 Bandwidth: ~2KB per 5s (low)
- 😊 UX: Good (feels near real-time)

---

**Ready to use!** 🎉

No Realtime subscription needed. Just run SQL setup and start chatting!
