# Feature: Direct Message Button in Member Details

## Overview
Mengganti tampilan email di Member Details screen dengan button "Send Message" untuk memulai direct message dengan member tersebut.

## Changes Made

### 1. Added Direct Message Function to chatService.ts
File: `committee-app/services/chatService.ts`

**New Function:** `getOrCreateDirectMessage()`

```typescript
/**
 * Get or create a direct message room between two users
 * If a DM room already exists between these users, return it
 * Otherwise, create a new DM room
 */
export const getOrCreateDirectMessage = async (
  otherUserId: string,
  otherUserName: string
): Promise<{ roomId: string; roomName: string } | null>
```

**Features:**
- ✅ Checks if DM room already exists between two users
- ✅ Returns existing room if found
- ✅ Creates new DM room if not exists
- ✅ Adds both users as participants
- ✅ Comprehensive logging for debugging

**Logic Flow:**
1. Get current authenticated user
2. Search for existing direct message rooms
3. Filter rooms where both users are participants (exactly 2 participants)
4. If found → return existing room
5. If not found → create new room with type='direct'
6. Add both users as participants (creator=admin, other=member)
7. Return room info

### 2. Updated TeamMemberDetailScreen.tsx

#### Import Changes
```typescript
// Added ActivityIndicator to imports
import { ..., ActivityIndicator } from 'react-native';

// Added getOrCreateDirectMessage
import { 
  createDivisionChatRoom, 
  updateDivisionChatRoomHead,
  addChairmanToAllDivisionChatRooms,
  getOrCreateDirectMessage  // ← NEW
} from '../../services/chatService';
```

#### New State
```typescript
const [sendingMessage, setSendingMessage] = useState(false);
```

#### New Function: handleSendMessage()
```typescript
const handleSendMessage = async () => {
  if (!member.user?.id) {
    Alert.alert('Error', 'Cannot send message to this user');
    return;
  }

  try {
    setSendingMessage(true);
    console.log('💬 [Send Message] Starting DM with user:', member.user.id);

    const userName = member.user.raw_user_meta_data?.full_name || 'User';
    const result = await getOrCreateDirectMessage(member.user.id, userName);

    if (result) {
      console.log('✅ [Send Message] Navigating to chat room:', result.roomId);
      navigation.navigate('ChatRoom' as never, {
        roomId: result.roomId,
        roomName: result.roomName,
      } as never);
    } else {
      Alert.alert('Error', 'Failed to create or open chat');
    }
  } catch (error) {
    console.error('❌ [Send Message] Error:', error);
    Alert.alert('Error', 'Failed to open direct message');
  } finally {
    setSendingMessage(false);
  }
};
```

#### UI Changes
**Before:**
```tsx
<View style={styles.detailRow}>
  <Ionicons name="mail" size={20} color={COLORS.textSecondary} />
  <Text style={styles.detailText}>{member.user?.email || 'No email'}</Text>
</View>
```

**After:**
```tsx
<TouchableOpacity 
  style={styles.sendMessageButton}
  onPress={handleSendMessage}
  disabled={sendingMessage}
  activeOpacity={0.7}
>
  <LinearGradient
    colors={[COLORS.primary, '#6366F1']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 0 }}
    style={styles.sendMessageGradient}
  >
    {sendingMessage ? (
      <>
        <ActivityIndicator size="small" color={COLORS.textWhite} style={{ marginRight: 8 }} />
        <Text style={styles.sendMessageText}>Opening chat...</Text>
      </>
    ) : (
      <>
        <Ionicons name="chatbubble-ellipses" size={20} color={COLORS.textWhite} />
        <Text style={styles.sendMessageText}>Send Message</Text>
      </>
    )}
  </LinearGradient>
</TouchableOpacity>
```

#### New Styles
```typescript
sendMessageButton: {
  width: '100%',
  marginBottom: SPACING.md,
  borderRadius: BORDER_RADIUS.md,
  overflow: 'hidden',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.15,
  shadowRadius: 4,
  elevation: 4,
},
sendMessageGradient: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: SPACING.md + 2,
  paddingHorizontal: SPACING.lg,
  gap: SPACING.sm,
},
sendMessageText: {
  fontSize: FONT_SIZE.base,
  fontFamily: FONTS.bold,
  color: COLORS.textWhite,
},
```

## Features

### Smart DM Room Management
1. **Prevents Duplicate Rooms**
   - Checks if DM room already exists
   - Returns existing room instead of creating duplicate
   - Works with type='direct' and exactly 2 participants

2. **Automatic Room Creation**
   - Creates room if it doesn't exist
   - Sets room type to 'direct'
   - Names room as "DM: [User Name]"

3. **Proper Participant Management**
   - Current user added as 'admin'
   - Other user added as 'member'
   - Both can send messages

### User Experience
1. **Visual Feedback**
   - Loading state with spinner
   - "Opening chat..." text during load
   - Gradient button design
   - Chat bubble icon

2. **Error Handling**
   - Validates user ID exists
   - Shows alert if creation fails
   - Logs errors for debugging

3. **Seamless Navigation**
   - Automatically navigates to ChatRoom
   - Passes roomId and roomName
   - User can immediately start chatting

## UI Changes

### Before
```
Member Details
--------------
Money Gas
Division Head | Perlengkapan Dokumen

📧 5dea5bd3-5092-48a6-9161-e119fb140294  ← Email/User ID
🕐 Joined Nov 23, 2025
```

### After
```
Member Details
--------------
Money Gas
Division Head | Perlengkapan Dokumen

┌──────────────────────────────────────┐
│   💬  Send Message                   │  ← Gradient Button
└──────────────────────────────────────┘

🕐 Joined Nov 23, 2025
```

### While Loading
```
┌──────────────────────────────────────┐
│   ⏳  Opening chat...                │  ← Loading State
└──────────────────────────────────────┘
```

## Database Structure

### chat_rooms table
```sql
id UUID PRIMARY KEY
name TEXT
type TEXT  -- 'direct' for DM rooms
created_by UUID
created_at TIMESTAMPTZ
```

### chat_participants table
```sql
id UUID PRIMARY KEY
room_id UUID REFERENCES chat_rooms
user_id UUID REFERENCES auth.users
role TEXT  -- 'admin' or 'member'
```

## Flow Diagram

```
User clicks "Send Message"
         ↓
handleSendMessage() called
         ↓
getOrCreateDirectMessage(userId, userName)
         ↓
    ┌────────────────────┐
    │ Check existing DM  │
    └────────────────────┘
         ↙           ↘
    Found          Not Found
      ↓                ↓
Return room      Create new room
      ↓                ↓
      └────────┬───────┘
               ↓
    Navigate to ChatRoom
               ↓
      User can chat immediately
```

## Testing Instructions

### Test 1: First DM with a Member
1. Go to Members tab
2. Click on any member
3. Click "Send Message" button
4. **Expected:** 
   - Shows "Opening chat..." briefly
   - Creates new DM room
   - Navigates to chat screen
   - Can send messages immediately

### Test 2: Existing DM with a Member
1. Click "Send Message" with same member
2. **Expected:**
   - Finds existing DM room
   - Opens same chat room
   - Previous messages visible
   - No duplicate room created

### Test 3: Loading State
1. Click "Send Message"
2. **Expected:**
   - Button shows spinner
   - Text changes to "Opening chat..."
   - Button disabled during load

### Test 4: Error Handling
1. Try with invalid member
2. **Expected:**
   - Shows error alert
   - Button returns to normal state
   - No navigation

## Console Logs

When testing, check console for these logs:

### Success Flow
```
💬 [Send Message] Starting DM with user: <user_id>
🔍 [DM] Looking for existing DM room between: <user1> and <user2>
✅ [DM] Found existing DM room: <room_id>
✅ [Send Message] Navigating to chat room: <room_id>
```

### New Room Creation
```
💬 [Send Message] Starting DM with user: <user_id>
🔍 [DM] Looking for existing DM room between: <user1> and <user2>
📝 [DM] Creating new DM room
✅ [DM] Created new room: <room_id>
✅ [DM] Added participants to room
✅ [Send Message] Navigating to chat room: <room_id>
```

### Error Flow
```
💬 [Send Message] Starting DM with user: <user_id>
❌ [DM] Error getting/creating direct message: <error>
❌ [Send Message] Error: <error>
```

## Files Modified

1. **chatService.ts**
   - Added `getOrCreateDirectMessage()` function
   - Line ~238-313

2. **TeamMemberDetailScreen.tsx**
   - Import: Added `ActivityIndicator`, `getOrCreateDirectMessage`
   - State: Added `sendingMessage`
   - Function: Added `handleSendMessage()`
   - UI: Replaced email row with Send Message button
   - Styles: Added `sendMessageButton`, `sendMessageGradient`, `sendMessageText`

## Benefits

1. **Better User Experience**
   - Direct action to message members
   - No need to go to Chat tab first
   - One-click communication

2. **Cleaner UI**
   - Removed confusing user ID display
   - More actionable button instead of static text
   - Modern gradient design

3. **Smart Room Management**
   - Prevents duplicate DM rooms
   - Reuses existing conversations
   - Maintains chat history

4. **Consistent Navigation**
   - Same ChatRoom screen used
   - Familiar chat interface
   - Seamless integration

## Notes

- Icon changed from `mail` to `chatbubble-ellipses`
- Email field completely removed from display
- Button has gradient effect (primary to purple)
- Loading state prevents double-clicks
- Works with existing chat infrastructure
- Compatible with group/division chats

## Future Enhancements

Potential improvements:
- [ ] Show unread message count on button
- [ ] Add "last message" preview
- [ ] Quick message templates
- [ ] Message notification badge
