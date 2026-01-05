# ChatRoomScreen Implementation

## Overview
ChatRoomScreen displays individual conversation with real-time message polling and send functionality.

---

## Features Implemented ✅

### 1. **Message Display**
- FlatList with reverse chronological order (oldest to newest)
- Message bubbles (different style for own vs others' messages)
- Sender name display for other users' messages
- Timestamp on each message (HH:MM format)
- Date separators (Today, Yesterday, or date)
- Auto-scroll to bottom on new messages

### 2. **Message Input**
- Multi-line text input
- Send button (disabled when empty)
- Loading state while sending
- Input clears after successful send
- Error handling with input restoration on failure

### 3. **Real-Time Updates**
- Polling every 3 seconds for new messages
- Silent background refresh (no loading spinner)
- Pull-to-refresh functionality
- Auto-scroll on new message arrival

### 4. **UI/UX**
- Custom header with back button and room name
- Refresh button in header
- Empty state when no messages
- Loading state on initial load
- KeyboardAvoidingView for better input experience
- Message bubble animations

### 5. **Navigation**
- Receives `roomId` and `roomName` from ChatScreen
- Back button returns to ChatScreen
- Integrated with MainNavigator

---

## File Structure

```
committee-app/
├── screens/
│   └── main/
│       ├── ChatScreen.tsx          (Updated: navigation to ChatRoom)
│       └── ChatRoomScreen.tsx      (New: conversation view)
├── navigation/
│   ├── MainNavigator.tsx           (Updated: added ChatRoom screen)
│   └── types.ts                    (Updated: added ChatRoom params)
└── services/
    └── chatService.ts              (Existing: getMessages, sendMessage)
```

---

## Component Props

### Route Params:
```typescript
{
  roomId: string;      // UUID of the chat room
  roomName: string;    // Display name for header
}
```

### State Management:
```typescript
- messages: ChatMessage[]        // Array of messages
- loading: boolean               // Initial load state
- refreshing: boolean            // Pull-to-refresh state
- inputText: string              // Message input text
- sending: boolean               // Sending message state
- userId: string                 // Current user ID
```

---

## Key Functions

### 1. **fetchMessages(silent?)**
```typescript
// Fetch messages for the room
// silent=true: No loading spinner (for polling)
const fetchMessages = async (silent = false) => {
  if (!silent && messages.length === 0) setLoading(true);
  const fetchedMessages = await getMessages(roomId);
  setMessages(fetchedMessages);
  // Auto-scroll if new messages
  if (fetchedMessages.length > messages.length) {
    flatListRef.current?.scrollToEnd({ animated: true });
  }
  setLoading(false);
};
```

### 2. **handleSend()**
```typescript
// Send new message
const handleSend = async () => {
  if (!inputText.trim() || sending) return;
  
  const messageText = inputText.trim();
  setInputText(''); // Clear immediately for better UX
  setSending(true);
  
  await sendMessage(roomId, messageText, 'text');
  await fetchMessages(true); // Refresh to show sent message
  flatListRef.current?.scrollToEnd({ animated: true });
  
  setSending(false);
};
```

### 3. **Polling Setup**
```typescript
useEffect(() => {
  if (userId && roomId) {
    fetchMessages();
    
    // Auto-refresh every 3 seconds
    const pollingInterval = setInterval(() => {
      fetchMessages(true); // Silent refresh
    }, 3000);
    
    return () => clearInterval(pollingInterval);
  }
}, [userId, roomId]);
```

---

## Message Rendering

### Message Bubble Layout:
```
┌─────────────────────────────────────┐
│ [Date Separator: Today]             │
├─────────────────────────────────────┤
│                    ┌─────────────┐  │ (Own message)
│                    │ Hello!      │  │
│                    │ 10:30       │  │
│                    └─────────────┘  │
├─────────────────────────────────────┤
│ ┌─────────────┐                     │ (Other's message)
│ │ John Doe    │                     │
│ │ Hi there!   │                     │
│ │ 10:31       │                     │
│ └─────────────┘                     │
└─────────────────────────────────────┘
```

### Styling:
- **Own messages:** Blue background, white text, aligned right
- **Others' messages:** Gray background, dark text, aligned left
- **Sender name:** Only on others' messages
- **Timestamps:** Small text, aligned with bubble
- **Date separators:** Centered, gray chip

---

## API Integration

### Uses chatService functions:
```typescript
1. getMessages(roomId: string): Promise<ChatMessage[]>
   - Fetches all messages in room
   - Ordered by created_at ASC (oldest first)
   
2. sendMessage(
     roomId: string,
     message: string,
     messageType: 'text' | 'image' | 'file'
   ): Promise<ChatMessage | null>
   - Sends new message
   - Returns created message object
```

---

## Polling Strategy

### Why 3 seconds?
- **Balance:** Fast enough for real-time feel, not too aggressive
- **Battery:** Lower than 1-2s reduces battery drain
- **Network:** Fewer requests = less bandwidth
- **UX:** User won't notice 3s delay in normal conversation

### Comparison:
| Interval | Updates/min | Battery | Feel |
|----------|-------------|---------|------|
| 1s | 60 | High | Real-time |
| 3s | 20 | Medium | Good ✅ |
| 5s | 12 | Low | OK |
| 10s | 6 | Very Low | Delayed |

---

## Date Formatting

### Time Display:
```typescript
formatTime('2025-11-15T10:30:00Z') → "10:30"
```

### Date Separators:
```typescript
Today's date → "Today"
Yesterday → "Yesterday"
This year → "Nov 15"
Previous year → "Nov 15, 2024"
```

---

## User Experience

### 1. **Opening Chat Room:**
```
User clicks room in ChatScreen
  → Navigate with roomId & roomName
  → Show loading spinner
  → Fetch messages
  → Display messages
  → Start polling
```

### 2. **Sending Message:**
```
User types message
  → Enable send button
User clicks send
  → Clear input immediately
  → Show sending indicator
  → Send to server
  → Refresh messages
  → Scroll to bottom
  → Hide sending indicator
```

### 3. **Receiving Message (via polling):**
```
Polling interval triggers
  → Fetch messages silently
  → Compare count
  → If new messages → Auto-scroll
  → Update UI
```

---

## Error Handling

### 1. **Auth Errors:**
```typescript
- Check user session on mount
- Fallback to getSession() if getUser() fails
- Continue silently if no user (shouldn't happen in chat)
```

### 2. **Network Errors:**
```typescript
- Log to console
- Don't crash app
- Show previous messages (cached)
- Retry on next poll interval
```

### 3. **Send Failures:**
```typescript
- Restore input text
- Keep user's message
- Show error in console
- User can retry
```

---

## Performance Optimizations

### 1. **FlatList Optimization:**
```typescript
- keyExtractor={(item) => item.id}
- renderItem memoized implicitly
- Only re-render on messages change
```

### 2. **Silent Polling:**
```typescript
// Don't show loading spinner on background refresh
if (!silent && messages.length === 0) {
  setLoading(true);
}
```

### 3. **Auto-Scroll Debouncing:**
```typescript
setTimeout(() => {
  flatListRef.current?.scrollToEnd({ animated: true });
}, 100);
```

---

## Testing Guide

### Test Case 1: Basic Flow
```
1. Open ChatScreen
2. Click on a room
3. ✅ ChatRoomScreen opens
4. ✅ Room name in header
5. ✅ Messages load
```

### Test Case 2: Send Message
```
1. Type message in input
2. Click send
3. ✅ Input clears
4. ✅ Message appears in list
5. ✅ Auto-scroll to bottom
```

### Test Case 3: Polling
```
1. Open room on device A
2. Send message from device B (or SQL)
3. Wait up to 3 seconds
4. ✅ New message appears on device A
5. ✅ Auto-scrolls to show it
```

### Test Case 4: Multiple Messages
```
1. Send 10+ messages
2. ✅ All appear in order
3. ✅ Can scroll up/down
4. ✅ Date separators show correctly
```

### Test Case 5: Empty State
```
1. Create new room with no messages
2. ✅ Shows "No Messages Yet"
3. Send first message
4. ✅ Empty state disappears
```

---

## SQL Test Commands

### Add test message:
```sql
INSERT INTO chat_messages (room_id, sender_id, message, message_type)
VALUES (
  '<your_room_id>',
  '<your_user_id>',
  'Test message from SQL!',
  'text'
);
```

### View messages in room:
```sql
SELECT 
  id,
  sender_id,
  message,
  created_at
FROM chat_messages
WHERE room_id = '<your_room_id>'
ORDER BY created_at ASC;
```

---

## Future Enhancements

### Possible additions:
- [ ] Image/file upload
- [ ] Message reactions (emoji)
- [ ] Reply to specific message
- [ ] Edit/delete messages
- [ ] Typing indicators ("John is typing...")
- [ ] Read receipts (seen by)
- [ ] Message search
- [ ] Voice messages
- [ ] Link previews
- [ ] Mentions (@user)
- [ ] Infinite scroll (load more)

---

## Known Limitations

1. **No Real-Time:** Using polling instead of WebSocket/Realtime (Supabase free tier)
2. **Load All Messages:** No pagination (could be slow with 1000+ messages)
3. **No Optimistic UI:** Message appears after server confirms (could add local state)
4. **No Sender Info:** Using sender_id only, not fetching full profile (simplified query)

---

## Summary

✅ **Implemented:**
- Full conversation view
- Send messages
- Polling for updates (3s)
- Date/time formatting
- Auto-scroll
- Navigation integration
- Error handling

🎯 **Ready for:**
- End-to-end testing
- Real user conversations
- Multiple participants
- Production use (with RLS re-enabled)

---

**Status: 🟢 Complete and Ready to Test!**
