# Fix: Unread Message Indicator Not Clearing After Reading Messages

## 🐛 Problem Description

**Issue**: Setelah membaca pesan baru dari chat room, indikator pesan baru (unread count) masih muncul saat keluar dari chat room.

**Expected Behavior**: 
- Ketika user membuka chat room dan membaca pesan, unread count harus menjadi 0
- Indikator unread harus hilang dari chat list

**Actual Behavior**:
- Unread count tidak ter-update setelah membaca pesan
- Badge angka unread masih muncul di chat list

## 🔍 Root Cause Analysis

### Missing Implementation

**Location**: `screens/main/ChatRoomScreen.tsx`

**Problem**: 
Function `markRoomAsRead()` sudah ada di `chatService.ts` (line 715), tetapi **tidak pernah dipanggil** di ChatRoomScreen.

Database sudah memiliki:
1. ✅ Column `last_read_at` di table `chat_participants`
2. ✅ Function `mark_room_as_read()` di PostgreSQL
3. ✅ Function `get_unread_count()` untuk menghitung unread messages

Tetapi aplikasi tidak memanggil `markRoomAsRead()` ketika:
- User membuka chat room
- User membaca messages
- User kembali ke chat screen

## ✅ Solution Implemented

### 1. ChatRoomScreen - Mark as Read on Focus

**File**: `screens/main/ChatRoomScreen.tsx`

**Changes**:

1. **Import Required Functions** (Line 27):
```typescript
import {
  getMessages,
  sendMessage,
  deleteMessage,
  sendImageMessage,
  markRoomAsRead,  // ✅ ADDED
  type ChatMessage,
} from '../../services/chatService';
```

2. **Import useFocusEffect** (Line 21):
```typescript
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
```

3. **Add useFocusEffect Hook** (After line 76):
```typescript
// Mark room as read when screen is focused
useFocusEffect(
  React.useCallback(() => {
    if (roomId && userId) {
      // Mark as read when screen is focused
      markRoomAsRead(roomId).then((success) => {
        if (success) {
          console.log('✅ Room marked as read on focus:', roomId);
        }
      });
    }
  }, [roomId, userId])
);
```

**Why useFocusEffect?**
- Dipanggil setiap kali screen menjadi focused
- Berbeda dengan useEffect yang hanya run sekali saat mount
- Perfect untuk mark as read karena user mungkin buka-tutup chat room berkali-kali

4. **Update fetchMessages** (Line 130):
```typescript
const fetchMessages = async (silent = false) => {
  try {
    if (!silent && messages.length === 0) {
      setLoading(true);
    }

    const fetchedMessages = await getMessages(roomId);
    setMessages(fetchedMessages);

    // ✅ ADDED: Mark room as read after fetching messages
    if (fetchedMessages.length > 0) {
      await markRoomAsRead(roomId);
    }

    // Auto-scroll to bottom when new messages arrive
    if (fetchedMessages.length > messages.length) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  } catch (error) {
    console.error('Error fetching messages:', error);
  } finally {
    setLoading(false);
  }
};
```

### 2. ChatScreen - Refresh on Focus

**File**: `screens/main/ChatScreen.tsx`

**Changes**:

1. **Import useFocusEffect** (Line 18):
```typescript
import { useNavigation, useTheme, useFocusEffect } from '@react-navigation/native';
```

2. **Add useFocusEffect to Refresh Chat List** (After line 47):
```typescript
// Refresh chat rooms when screen is focused (e.g., returning from ChatRoomScreen)
useFocusEffect(
  useCallback(() => {
    if (userId) {
      // Refresh chat rooms to update unread counts
      fetchChatRooms();
    }
  }, [userId])
);
```

**Why This Is Important?**
- Ketika user kembali dari ChatRoomScreen ke ChatScreen
- Chat list akan di-refresh untuk update unread counts
- Badge unread akan hilang untuk rooms yang sudah dibaca

## 🔄 How It Works

### Flow Diagram:

```
1. User opens ChatRoomScreen
   ↓
2. useFocusEffect triggers → markRoomAsRead(roomId)
   ↓
3. Database updates chat_participants.last_read_at = NOW()
   ↓
4. User reads messages
   ↓
5. fetchMessages() → also calls markRoomAsRead(roomId)
   ↓
6. User navigates back to ChatScreen
   ↓
7. useFocusEffect triggers → fetchChatRooms()
   ↓
8. get_unread_count() calculates: 
   COUNT(messages WHERE created_at > last_read_at)
   ↓
9. Returns 0 because last_read_at was updated
   ↓
10. ✅ Unread badge disappears!
```

### Database Functions:

**mark_room_as_read** (PostgreSQL):
```sql
CREATE OR REPLACE FUNCTION mark_room_as_read(p_room_id UUID, p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE chat_participants
  SET last_read_at = NOW()
  WHERE room_id = p_room_id AND user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**get_unread_count** (PostgreSQL):
```sql
CREATE OR REPLACE FUNCTION get_unread_count(p_room_id UUID, p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  last_read TIMESTAMPTZ;
  unread_count INTEGER;
BEGIN
  -- Get last_read_at timestamp
  SELECT last_read_at INTO last_read
  FROM chat_participants
  WHERE room_id = p_room_id AND user_id = p_user_id;
  
  -- Count messages after last_read_at
  SELECT COUNT(*) INTO unread_count
  FROM chat_messages
  WHERE room_id = p_room_id 
  AND created_at > COALESCE(last_read, '1970-01-01'::TIMESTAMPTZ)
  AND sender_id != p_user_id; -- Don't count own messages
  
  RETURN COALESCE(unread_count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## 🧪 Testing Scenarios

### Test 1: Open Chat Room
1. ✅ User sees chat room with unread badge (e.g., "3")
2. ✅ User taps on chat room
3. ✅ ChatRoomScreen opens → useFocusEffect triggers
4. ✅ markRoomAsRead() is called
5. ✅ last_read_at is updated in database

### Test 2: Navigate Back to Chat List
1. ✅ User presses back button
2. ✅ ChatScreen becomes focused → useFocusEffect triggers
3. ✅ fetchChatRooms() refreshes the list
4. ✅ get_unread_count() returns 0
5. ✅ Unread badge disappears

### Test 3: New Message Arrives
1. ✅ User is in ChatRoomScreen
2. ✅ Someone sends a new message
3. ✅ fetchMessages() is called
4. ✅ Message appears in list
5. ✅ markRoomAsRead() is called again
6. ✅ Message is immediately marked as read

### Test 4: Multiple Opens
1. ✅ User opens chat room (marked as read)
2. ✅ User closes chat room
3. ✅ User opens same chat room again
4. ✅ useFocusEffect triggers again
5. ✅ markRoomAsRead() is called again (idempotent)
6. ✅ No errors, works perfectly

## 📊 Impact

### Before Fix:
- ❌ Unread count never cleared
- ❌ Badge stuck on chat rooms
- ❌ Confusing UX - user didn't know which chats had new messages
- ❌ last_read_at never updated

### After Fix:
- ✅ Unread count clears immediately when opening chat
- ✅ Badge disappears when user reads messages
- ✅ Accurate unread count always displayed
- ✅ last_read_at updated in real-time
- ✅ Better user experience

## 🔧 Technical Details

### Key Technologies Used:
- **useFocusEffect**: React Navigation hook that runs when screen is focused
- **Database Functions**: PostgreSQL functions for atomic operations
- **Supabase RPC**: Remote procedure call to execute database functions

### Performance Considerations:
- ✅ Minimal database calls (only when needed)
- ✅ Async operations don't block UI
- ✅ Silent background refresh on ChatScreen
- ✅ No unnecessary re-renders

## 📅 Date
December 5, 2025
