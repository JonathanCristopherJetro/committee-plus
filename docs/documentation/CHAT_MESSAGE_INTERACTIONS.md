# Chat Message Interactions

## Overview
This document describes the implementation of core chat message interactions in `ChatRoomScreen`: **Delete**, **Reply**, and **Image Upload**.

## Features Implemented

### 1. **Delete Message** 🗑️
- **Trigger**: Long-press message → Select "Delete" from menu
- **Behavior**: 
  - Shows confirmation dialog
  - Only available for own messages
  - Not available for already deleted messages
  - Implements soft delete (message preserved in DB but marked as deleted)
- **UI Changes**:
  - Deleted messages show "[Message deleted]" text
  - Gray background with reduced opacity
  - Italic text style
  - Cannot be copied or replied to after deletion
- **Database**: Sets `is_deleted = true` and `message = '[Message deleted]'`

### 2. **Reply to Message** ↩️
- **Trigger**: Long-press message → Select "Reply" from menu
- **Behavior**:
  - Shows reply preview above input area
  - Displays original message author and content
  - Can reply to any message (own or others)
  - Can reply to deleted messages (shows "[Message deleted]")
  - Cancel reply by clicking X button
- **UI Components**:
  - **Reply Preview in Input**: Shows at top of input container with author name, message preview, and close button
  - **Reply Preview in Message**: Shows inside message bubble with blue vertical bar, author name, and original message
- **Database**: Stores `reply_to_id` foreign key to original message

### 3. **Upload Image** 📸
- **Trigger**: Click image icon button in input area
- **Behavior**:
  - Opens device image picker (camera roll)
  - Uploads image to Supabase Storage (`chat-images` bucket)
  - Sends message with image URL and metadata
  - Can add optional caption (currently auto-generated as filename)
- **UI Display**:
  - Images shown as 200x200 rounded thumbnails in message bubble
  - Preserves aspect ratio with `cover` mode
  - Shows below any text/caption content
- **Database**: 
  - `message_type = 'image'`
  - `message` contains caption or filename
  - `metadata` JSON contains `{ file_name, file_size, mime_type, url }`

### 4. **Copy Message** 📋
- **Trigger**: Long-press message → Select "Copy" from menu
- **Behavior**:
  - Copies message text to clipboard
  - Not available for deleted messages
  - Shows confirmation toast (native feedback)

### 5. **Long Press Menu** 📱
- **Trigger**: Long press any message bubble
- **UI**: Bottom sheet modal with available actions
- **Actions**:
  - **Reply** (always available)
  - **Delete** (only for own messages, not already deleted)
  - **Copy** (not for deleted messages)
  - **Cancel** (dismiss modal)

## Technical Implementation

### New State Variables
```typescript
const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
const [showMessageMenu, setShowMessageMenu] = useState(false);
```

### New Handler Functions

#### `handlePickImage()`
```typescript
// Uses expo-image-picker to select image
// Uploads to Supabase Storage
// Sends message with image metadata
```

#### `handleLongPress(message)`
```typescript
// Stores selected message
// Shows bottom sheet menu modal
```

#### `handleReply()`
```typescript
// Sets replyTo state
// Closes menu
// Focuses input (user can type reply)
```

#### `handleDelete()`
```typescript
// Shows confirmation Alert
// Calls chatService.deleteMessage()
// Soft deletes message (preserves in DB)
```

#### `handleCopy()`
```typescript
// Uses Clipboard.setStringAsync()
// Copies message text to clipboard
```

### Modified Functions

#### `handleSend()`
- Now accepts `replyToId` parameter
- Passes to `chatService.sendMessage()`
- Clears `replyTo` state after sending

#### `renderMessage()`
- Wrapped in `TouchableOpacity` with `onLongPress`
- Conditionally renders reply preview
- Conditionally renders image
- Applies deleted message styling
- Shows edited indicator if `updated_at !== created_at`

### New Service Functions (`chatService.ts`)

#### `uploadChatImage(roomId, imageUri, fileName)`
```typescript
// Converts URI to blob
// Uploads to Supabase Storage bucket 'chat-images'
// Path: {roomId}/{timestamp}_{fileName}
// Returns public URL
```

#### `sendImageMessage(roomId, imageUri, fileName, caption?)`
```typescript
// Uploads image using uploadChatImage()
// Sends message with type='image' and metadata
// Metadata includes: file_name, file_size, mime_type, url
```

### Database Schema Support
```sql
-- chat_messages table
message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file'))
is_deleted BOOLEAN DEFAULT FALSE
reply_to_id UUID REFERENCES chat_messages(id)
metadata JSONB  -- For image/file info
```

## UI/UX Design Patterns

### Reply Preview Design
- **In Message Bubble**:
  - Light gray background
  - Blue vertical accent bar (3px)
  - Author name in primary color
  - Original message in gray
  - Rounded corners

- **In Input Area**:
  - Shows above text input
  - Gray background
  - Return arrow icon
  - Author + message preview
  - Close button to cancel

### Message Menu Modal
- Bottom sheet design
- Semi-transparent dark overlay
- Rounded top corners
- Clear action icons
- Color-coded actions (Delete in red)
- Cancel option at bottom

### Image Display
- 200x200 fixed size
- Rounded corners (12px)
- Cover aspect ratio
- Margin spacing
- Shown above message footer

### Deleted Message Style
- Gray background
- Reduced opacity (0.7)
- Italic "[Message deleted]" text
- No interaction available

## Dependencies
- `expo-image-picker`: Image selection from device
- `expo-clipboard`: Copy to clipboard
- Supabase Storage: Image hosting

## Storage Setup Required
```sql
-- Create storage bucket (run in Supabase dashboard or SQL editor)
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-images', 'chat-images', true);

-- Create storage policy for uploads (authenticated users)
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'chat-images');

-- Create storage policy for public reads
CREATE POLICY "Allow public reads"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'chat-images');
```

## User Flows

### Delete Flow
1. User long-presses their own message
2. Modal appears with Delete option
3. User taps Delete
4. Confirmation alert appears
5. User confirms
6. Message updates to "[Message deleted]" with gray styling
7. Modal closes

### Reply Flow
1. User long-presses any message
2. Modal appears with Reply option
3. User taps Reply
4. Reply preview appears above input
5. User types response
6. User taps send
7. New message shows with reply preview
8. Reply preview in input clears

### Image Upload Flow
1. User taps image icon in input area
2. Image picker opens (camera roll)
3. User selects image
4. Image uploads to Supabase Storage
5. Message sent with image URL
6. Image appears in chat bubble (200x200)
7. Input clears

## Performance Considerations
- Images loaded on-demand (not preloaded)
- Image size limited by picker (can add compression later)
- Soft delete preserves data integrity
- Reply queries include joined data for original message

## Future Enhancements
- [ ] Image compression before upload
- [ ] Image full-screen preview on tap
- [ ] Edit message functionality
- [ ] Multiple image selection
- [ ] Video/file upload support
- [ ] Message reactions (using chat_reactions table)
- [ ] Forward message to other chats
- [ ] Pin important messages
- [ ] Search messages
- [ ] Message read receipts

## Testing Checklist
- [ ] Delete own message → shows "[Message deleted]"
- [ ] Cannot delete other's messages (option not shown)
- [ ] Cannot delete already deleted message
- [ ] Reply to message → preview shows in new message
- [ ] Reply to deleted message → shows "[Message deleted]"
- [ ] Cancel reply → preview clears
- [ ] Upload image → appears in chat
- [ ] Copy message → text copied to clipboard
- [ ] Long press deleted message → limited options
- [ ] Message footer shows time and (edited) if edited

## Files Modified
1. `services/chatService.ts` - Added `uploadChatImage()` and `sendImageMessage()`
2. `screens/main/ChatRoomScreen.tsx` - Complete interaction implementation
   - Added handler functions
   - Updated renderMessage() with all features
   - Added reply preview UI
   - Added message menu modal
   - Added image picker button
   - Added 26 new style definitions

## Related Documentation
- `CHATSCREEN_IMPROVEMENTS.md` - Chat list enhancements
- `REMOVED_AUTO_REFRESH_POLLING.md` - Polling removal rationale
- Database schema: `database/database_setup_approach2.sql`
