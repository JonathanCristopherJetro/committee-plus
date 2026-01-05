import { supabase } from './supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface ChatRoom {
  id: string;
  event_id?: string;
  division_id?: string;
  name: string;
  description?: string;
  type: 'event' | 'division' | 'direct' | 'group';
  created_by: string;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  // Joined data
  last_message?: ChatMessage;
  participants_count?: number;
  unread_count?: number;
  event?: { id: string; name: string };
  division?: { id: string; name: string };
  participants?: ChatParticipant[];  // Add participants array
}

export interface ChatParticipant {
  id: string;
  room_id: string;
  user_id: string;
  role: 'admin' | 'member';
  joined_at: string;
  last_read_at: string;
  is_muted: boolean;
  is_pinned: boolean;
  // Joined data
  user?: {
    id: string;
    full_name: string;
    avatar_url?: string;
  };
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  message: string;
  message_type: 'text' | 'image' | 'file' | 'system';
  reply_to_id?: string;
  metadata?: {
    file_url?: string;
    file_name?: string;
    file_size?: number;
    file_type?: string;
  };
  is_edited: boolean;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  // Joined data
  sender?: {
    id: string;
    full_name: string;
    avatar_url?: string;
  };
  reply_to?: ChatMessage;
  reactions?: ChatMessageReaction[];
}

export interface ChatMessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
  // Joined data
  user?: {
    id: string;
    full_name: string;
  };
}

export interface ChatTypingIndicator {
  room_id: string;
  user_id: string;
  user?: {
    full_name: string;
  };
}

// ============================================================================
// CHAT ROOMS
// ============================================================================

/**
 * Get all chat rooms for current user
 */
export const getChatRooms = async (userId: string): Promise<ChatRoom[]> => {
  try {
    // First, get rooms where user is a participant
    const { data: participantData, error: participantError } = await supabase
      .from('chat_participants')
      .select('room_id')
      .eq('user_id', userId);

    if (participantError) throw participantError;
    
    const roomIds = participantData?.map(p => p.room_id) || [];
    
    if (roomIds.length === 0) {
      return []; // No rooms for this user
    }

    // Then get room details
    const { data, error } = await supabase
      .from('chat_rooms')
      .select(`
        *,
        event:events(id, name),
        division:divisions(id, name)
      `)
      .in('id', roomIds)
      .order('last_message_at', { ascending: false });

    if (error) throw error;

    // Batch fetch participant counts to avoid multiple parallel requests
    const { data: participantsForRooms } = await supabase
      .from('chat_participants')
      .select('room_id')
      .in('room_id', roomIds);

    const participantCountMap: Record<string, number> = {};
    (participantsForRooms || []).forEach((p: { room_id: string }) => {
      participantCountMap[p.room_id] = (participantCountMap[p.room_id] || 0) + 1;
    });

    // Get additional data for each room (last message, unread count)
    const roomsWithData = await Promise.all(
      (data || []).map(async (room) => {
        const { data: lastMessageData } = await supabase
          .from('chat_messages')
          .select('id, message, message_type, created_at, sender_id')
          .eq('room_id', room.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        let unreadCount = 0;
        try {
          const { data: unreadData } = await supabase.rpc('get_unread_count', {
            p_room_id: room.id,
            p_user_id: userId,
          });
          unreadCount = unreadData || 0;
        } catch (rpcError) {
          // Fallback silently
        }

        // Get participants with profile data (for direct/group chats)
        let participants: ChatParticipant[] = [];
        if (room.type === 'direct' || room.type === 'group') {
          // First get participants
          const { data: participantsData, error: participantsError } = await supabase
            .from('chat_participants')
            .select('*')
            .eq('room_id', room.id);

          if (participantsError) {
            console.error('Error fetching participants for room', room.id, participantsError);
          }

          // Then get profile data for each participant
          if (participantsData && participantsData.length > 0) {
            const userIds = participantsData.map(p => p.user_id);
            const { data: profilesData } = await supabase
              .from('profiles')
              .select('id, full_name, avatar_url')
              .in('id', userIds);

            console.log('Participants data for room', room.id, ':', participantsData);
            console.log('Profiles data:', profilesData);

            // Map participants with their profiles
            participants = participantsData.map((p: any) => {
              const profile = profilesData?.find(prof => prof.id === p.user_id);
              return {
                ...p,
                user: profile ? {
                  id: profile.id,
                  full_name: profile.full_name,
                  avatar_url: profile.avatar_url
                } : undefined
              };
            });

            console.log('Mapped participants:', participants);
          }
        }

        return {
          ...room,
          unread_count: unreadCount,
          last_message: lastMessageData || null,
          participants_count: participantCountMap[room.id] || 0,
          participants: participants,
        };
      })
    );

    return roomsWithData;
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    throw error;
  }
};

/**
 * Get single chat room by ID
 */
export const getChatRoom = async (roomId: string): Promise<ChatRoom | null> => {
  try {
    const { data, error } = await supabase
      .from('chat_rooms')
      .select(`
        *,
        event:events(id, name),
        division:divisions(id, name)
      `)
      .eq('id', roomId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching chat room:', error);
    return null;
  }
};

/**
 * Create new chat room
 */
export const createChatRoom = async (
  name: string,
  type: 'event' | 'division' | 'direct' | 'group',
  eventId?: string,
  divisionId?: string,
  description?: string
): Promise<ChatRoom | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('chat_rooms')
      .insert({
        name,
        type,
        event_id: eventId,
        division_id: divisionId,
        description,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) throw error;

    // Add creator as admin participant
    await addParticipant(data.id, user.id, 'admin');

    return data;
  } catch (error) {
    console.error('Error creating chat room:', error);
    return null;
  }
};

/**
 * Get or create a direct message room between two users
 * If a DM room already exists between these users, return it
 * Otherwise, create a new DM room
 */
export const getOrCreateDirectMessage = async (
  otherUserId: string,
  otherUserName: string
): Promise<{ roomId: string; roomName: string } | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    console.log('🔍 [DM] Looking for existing DM room between:', user.id, 'and', otherUserId);

    // Check if a direct message room already exists between these two users
    const { data: existingRooms, error: searchError } = await supabase
      .from('chat_rooms')
      .select(`
        id,
        name,
        chat_participants!inner(user_id)
      `)
      .eq('type', 'direct');

    if (searchError) throw searchError;

    // Find room where both users are participants
    const existingRoom = existingRooms?.find(room => {
      const participants = room.chat_participants as any[];
      const participantIds = participants.map(p => p.user_id);
      return participantIds.includes(user.id) && participantIds.includes(otherUserId) && participantIds.length === 2;
    });

    if (existingRoom) {
      console.log('✅ [DM] Found existing DM room:', existingRoom.id);
      return {
        roomId: existingRoom.id,
        roomName: otherUserName
      };
    }

    console.log('📝 [DM] Creating new DM room');

    // Create new direct message room
    const roomName = `DM: ${otherUserName}`;
    const { data: newRoom, error: createError } = await supabase
      .from('chat_rooms')
      .insert({
        name: roomName,
        type: 'direct',
        created_by: user.id,
      })
      .select()
      .single();

    if (createError) throw createError;

    console.log('✅ [DM] Created new room:', newRoom.id);

    // Add both users as participants
    await addParticipant(newRoom.id, user.id, 'admin');
    await addParticipant(newRoom.id, otherUserId, 'member');

    console.log('✅ [DM] Added participants to room');

    return {
      roomId: newRoom.id,
      roomName: otherUserName
    };
  } catch (error) {
    console.error('❌ [DM] Error getting/creating direct message:', error);
    return null;
  }
};

/**
 * Update chat room
 */
export const updateChatRoom = async (
  roomId: string,
  updates: { name?: string; description?: string }
): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('chat_rooms')
      .update(updates)
      .eq('id', roomId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error updating chat room:', error);
    return false;
  }
};

/**
 * Delete chat room
 */
export const deleteChatRoom = async (roomId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('chat_rooms')
      .delete()
      .eq('id', roomId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting chat room:', error);
    return false;
  }
};

// ============================================================================
// CHAT PARTICIPANTS
// ============================================================================

/**
 * Get participants in a room
 */
export const getParticipants = async (roomId: string): Promise<ChatParticipant[]> => {
  try {
    // First get participants
    const { data: participantsData, error } = await supabase
      .from('chat_participants')
      .select('*')
      .eq('room_id', roomId);

    if (error) throw error;
    
    // Then get profile data for each participant
    if (participantsData && participantsData.length > 0) {
      const userIds = participantsData.map(p => p.user_id);
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      // Map participants with their profiles
      const participantsWithProfiles = participantsData.map((p: any) => {
        const profile = profilesData?.find(prof => prof.id === p.user_id);
        return {
          ...p,
          user: profile ? {
            id: profile.id,
            full_name: profile.full_name,
            avatar_url: profile.avatar_url
          } : undefined
        };
      });

      return participantsWithProfiles;
    }
    
    return [];
  } catch (error) {
    console.error('Error fetching participants:', error);
    return [];
  }
};

/**
 * Add participant to room
 */
export const addParticipant = async (
  roomId: string,
  userId: string,
  role: 'admin' | 'member' = 'member'
): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('chat_participants')
      .insert({
        room_id: roomId,
        user_id: userId,
        role,
      });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error adding participant:', error);
    return false;
  }
};

/**
 * Remove participant from room
 */
export const removeParticipant = async (
  roomId: string,
  userId: string
): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('chat_participants')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error removing participant:', error);
    return false;
  }
};

/**
 * Update participant settings
 */
export const updateParticipantSettings = async (
  roomId: string,
  userId: string,
  settings: { is_muted?: boolean; is_pinned?: boolean }
): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('chat_participants')
      .update(settings)
      .eq('room_id', roomId)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error updating participant settings:', error);
    return false;
  }
};

// ============================================================================
// CHAT MESSAGES
// ============================================================================

/**
 * Get messages in a room
 */
export const getMessages = async (
  roomId: string,
  limit: number = 50,
  offset: number = 0
): Promise<ChatMessage[]> => {
  try {
    // First, fetch all messages
    const { data: messages, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('room_id', roomId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    if (!messages || messages.length === 0) return [];

    // Get all unique sender IDs and reply_to IDs
    const senderIds = [...new Set(messages.map(m => m.sender_id))];
    const replyToIds = messages
      .filter(m => m.reply_to_id)
      .map(m => m.reply_to_id)
      .filter((id): id is string => id !== null && id !== undefined);

    // Fetch sender profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', senderIds);

    const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

    // Fetch replied messages if any
    let repliedMessagesMap = new Map();
    if (replyToIds.length > 0) {
      const { data: repliedMessages } = await supabase
        .from('chat_messages')
        .select('*')
        .in('id', replyToIds);

      if (repliedMessages) {
        // Get sender IDs from replied messages
        const repliedSenderIds = [...new Set(repliedMessages.map(m => m.sender_id))];
        const { data: repliedProfiles } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', repliedSenderIds);

        const repliedProfileMap = new Map(repliedProfiles?.map(p => [p.id, p]) || []);

        // Build replied messages map with sender info
        repliedMessagesMap = new Map(
          repliedMessages.map(m => [
            m.id,
            {
              ...m,
              sender: repliedProfileMap.get(m.sender_id)
            }
          ])
        );
      }
    }

    // Combine all data
    const messagesWithData = messages.map(message => ({
      ...message,
      sender: profileMap.get(message.sender_id),
      reply_to: message.reply_to_id ? repliedMessagesMap.get(message.reply_to_id) : undefined
    }));

    return messagesWithData;
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
};

/**
 * Send a message
 */
export const sendMessage = async (
  roomId: string,
  message: string,
  messageType: 'text' | 'image' | 'file' = 'text',
  replyToId?: string,
  metadata?: any
): Promise<ChatMessage | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        room_id: roomId,
        sender_id: user.id,
        message,
        message_type: messageType,
        reply_to_id: replyToId,
        metadata,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error sending message:', error);
    return null;
  }
};

/**
 * Edit a message
 */
export const editMessage = async (
  messageId: string,
  newMessage: string
): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('chat_messages')
      .update({
        message: newMessage,
        is_edited: true,
      })
      .eq('id', messageId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error editing message:', error);
    return false;
  }
};

/**
 * Delete a message (soft delete)
 */
export const deleteMessage = async (messageId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('chat_messages')
      .update({
        message: '[Message deleted]',
        is_deleted: true,
      })
      .eq('id', messageId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting message:', error);
    return false;
  }
};

/**
 * Upload image to Supabase Storage
 */
export const uploadChatImage = async (
  roomId: string,
  imageUri: string,
  fileName: string
): Promise<{ url: string; fileName: string; fileSize: number } | null> => {
  try {
    console.log('uploadChatImage called with:', { roomId, imageUri, fileName });
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.error('User not authenticated');
      throw new Error('User not authenticated');
    }

    console.log('User authenticated:', user.id);

    // Convert image URI to ArrayBuffer (React Native compatible)
    console.log('Fetching image from URI...');
    const response = await fetch(imageUri);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    }

    // Use arrayBuffer instead of blob for React Native compatibility
    const arrayBuffer = await response.arrayBuffer();
    const fileSize = arrayBuffer.byteLength;

    console.log('Image ArrayBuffer created, size:', fileSize);

    if (fileSize === 0) {
      throw new Error('Image file size is 0');
    }

    // Convert to Uint8Array for upload
    const uint8Array = new Uint8Array(arrayBuffer);

    // Generate unique filename
    const timestamp = Date.now();
    const fileExt = fileName.split('.').pop() || 'jpg';
    const uniqueFileName = `${timestamp}_${user.id.substring(0, 8)}.${fileExt}`;
    const filePath = `${roomId}/${uniqueFileName}`;

    console.log('Uploading to Supabase Storage with path:', filePath);

    // Determine content type from file extension
    const contentTypeMap: { [key: string]: string } = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
    };
    const contentType = contentTypeMap[fileExt.toLowerCase()] || 'image/jpeg';

    // Upload to Supabase Storage using Uint8Array
    const { data, error } = await supabase.storage
      .from('chat-images')
      .upload(filePath, uint8Array, {
        contentType: contentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Supabase upload error:', JSON.stringify(error));
      throw error;
    }

    console.log('Upload successful, data:', data);

    // Get public URL
    const publicUrlData = supabase.storage
      .from('chat-images')
      .getPublicUrl(filePath);

    console.log('Public URL generated:', publicUrlData.data.publicUrl);

    return {
      url: publicUrlData.data.publicUrl,
      fileName: fileName,
      fileSize: fileSize,
    };
  } catch (error: any) {
    console.error('Error uploading image:', error);
    console.error('Error details:', JSON.stringify(error));
    return null;
  }
};

/**
 * Send image message
 */
export const sendImageMessage = async (
  roomId: string,
  imageUri: string,
  fileName: string,
  caption?: string
): Promise<boolean> => {
  try {
    console.log('Starting image upload for room:', roomId);
    
    // Upload image first
    const uploadResult = await uploadChatImage(roomId, imageUri, fileName);
    if (!uploadResult) {
      console.error('Upload result is null');
      throw new Error('Failed to upload image');
    }

    console.log('Image uploaded successfully, URL:', uploadResult.url);

    // Send message with image metadata
    const message = await sendMessage(
      roomId,
      caption || '📷 Image',
      'image',
      undefined,
      {
        file_url: uploadResult.url,
        file_name: uploadResult.fileName,
        file_size: uploadResult.fileSize,
        file_type: 'image/jpeg',
      }
    );

    if (!message) {
      console.error('Failed to create message in database');
      throw new Error('Failed to create message');
    }

    console.log('Image message sent successfully');
    return true;
  } catch (error) {
    console.error('Error sending image message:', error);
    return false;
  }
};

/**
 * Mark room as read
 */
export const markRoomAsRead = async (roomId: string): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase.rpc('mark_room_as_read', {
      p_room_id: roomId,
      p_user_id: user.id,
    });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error marking room as read:', error);
    return false;
  }
};

// ============================================================================
// MESSAGE REACTIONS
// ============================================================================

/**
 * Add reaction to message
 */
export const addReaction = async (
  messageId: string,
  emoji: string
): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('chat_message_reactions')
      .insert({
        message_id: messageId,
        user_id: user.id,
        emoji,
      });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error adding reaction:', error);
    return false;
  }
};

/**
 * Remove reaction from message
 */
export const removeReaction = async (
  messageId: string,
  emoji: string
): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('chat_message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('user_id', user.id)
      .eq('emoji', emoji);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error removing reaction:', error);
    return false;
  }
};

// ============================================================================
// TYPING INDICATORS
// ============================================================================

/**
 * Set typing indicator
 */
export const setTypingIndicator = async (roomId: string): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('chat_typing_indicators')
      .upsert({
        room_id: roomId,
        user_id: user.id,
        started_at: new Date().toISOString(),
      });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error setting typing indicator:', error);
    return false;
  }
};

/**
 * Remove typing indicator
 */
export const removeTypingIndicator = async (roomId: string): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('chat_typing_indicators')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', user.id);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error removing typing indicator:', error);
    return false;
  }
};

// ============================================================================
// REAL-TIME SUBSCRIPTIONS
// ============================================================================

/**
 * Subscribe to new messages in a room
 */
export const subscribeToMessages = (
  roomId: string,
  callback: (message: ChatMessage) => void
): RealtimeChannel => {
  const channel = supabase
    .channel(`chat-room-${roomId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `room_id=eq.${roomId}`,
      },
      async (payload) => {
        // Fetch complete message (without profiles join)
        const { data } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('id', payload.new.id)
          .single();

        if (data) {
          callback(data as ChatMessage);
        }
      }
    )
    .subscribe();

  return channel;
};

/**
 * Subscribe to typing indicators in a room
 */
export const subscribeToTypingIndicators = (
  roomId: string,
  callback: (indicators: ChatTypingIndicator[]) => void
): RealtimeChannel => {
  const channel = supabase
    .channel(`typing-${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'chat_typing_indicators',
        filter: `room_id=eq.${roomId}`,
      },
      async () => {
        // Fetch current typing users
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
          .from('chat_typing_indicators')
          .select('room_id, user_id')
          .eq('room_id', roomId)
          .neq('user_id', user.id); // Exclude current user

        if (data) {
          const typingIndicators = data.map((item: any) => ({
            room_id: item.room_id,
            user_id: item.user_id,
          }));
          callback(typingIndicators as ChatTypingIndicator[]);
        }
      }
    )
    .subscribe();

  return channel;
};

/**
 * Subscribe to room updates (for chat list)
 */
export const subscribeToRoomUpdates = (
  userId: string,
  callback: () => void
): RealtimeChannel => {
  const channel = supabase
    .channel('chat-rooms-updates')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'chat_rooms',
      },
      () => {
        callback();
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
      },
      () => {
        callback();
      }
    )
    .subscribe();

  return channel;
};

/**
 * Unsubscribe from a channel
 */
export const unsubscribe = async (channel: RealtimeChannel): Promise<void> => {
  await supabase.removeChannel(channel);
};

// ============================================================================
// DIVISION CHAT ROOM AUTO-CREATION
// ============================================================================

/**
 * Create or get division chat room
 * Auto-creates chat room for division when it has a division head
 */
export const createDivisionChatRoom = async (
  divisionId: string,
  divisionName: string,
  eventId: string,
  divisionHeadId: string
): Promise<ChatRoom | null> => {
  try {
    // Check if chat room already exists for this division
    const { data: existingRoom } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('division_id', divisionId)
      .eq('type', 'division')
      .single();

    if (existingRoom) {
      return existingRoom;
    }

    // Create new division chat room
    const { data: newRoom, error: roomError } = await supabase
      .from('chat_rooms')
      .insert({
        name: `${divisionName} Division`,
        type: 'division',
        event_id: eventId,
        division_id: divisionId,
        description: `Chat room for ${divisionName} division members`,
        created_by: divisionHeadId,
      })
      .select()
      .single();

    if (roomError) throw roomError;

    // Get all chairmen (owners and chairs) from the event
    // FIXED: Use OR logic to include both invited and code-joined members
    const { data: chairmen } = await supabase
      .from('event_members')
      .select('user_id')
      .eq('event_id', eventId)
      .or('invite_status.eq.accepted,status.eq.active')
      .in('role', ['owner', 'chair']);

    // Add division head as admin
    await addParticipant(newRoom.id, divisionHeadId, 'admin');

    // Add all chairmen as admin (so they can monitor all division chats)
    if (chairmen && chairmen.length > 0) {
      const chairmenInserts = chairmen
        .filter(chair => chair.user_id !== divisionHeadId) // Don't duplicate if division head is also chair
        .map(chair => ({
          room_id: newRoom.id,
          user_id: chair.user_id,
          role: 'admin' as const,
        }));

      if (chairmenInserts.length > 0) {
        await supabase.from('chat_participants').insert(chairmenInserts);
      }
    }

    // Get all staff members in this division
    // FIXED: Use OR logic to include both invited and code-joined members
    const { data: divisionMembers } = await supabase
      .from('event_members')
      .select('user_id')
      .eq('division_id', divisionId)
      .or('invite_status.eq.accepted,status.eq.active')
      .neq('user_id', divisionHeadId) // Exclude division head (already added)
      .not('role', 'in', '(owner,chair)'); // Exclude chairmen (already added)

    // Add all division members as participants
    if (divisionMembers && divisionMembers.length > 0) {
      const participantInserts = divisionMembers.map(member => ({
        room_id: newRoom.id,
        user_id: member.user_id,
        role: 'member' as const,
      }));

      await supabase.from('chat_participants').insert(participantInserts);
    }

    // Send welcome system message
    await sendMessage(
      newRoom.id,
      `Welcome to ${divisionName} division chat room! 🎉`,
      'text'
    );

    return newRoom;
  } catch (error) {
    console.error('Error creating division chat room:', error);
    return null;
  }
};

/**
 * Add member to division chat room
 * Called when a member is assigned to a division
 */
export const addMemberToDivisionChatRoom = async (
  divisionId: string,
  userId: string
): Promise<boolean> => {
  try {
    // Find division chat room
    const { data: room } = await supabase
      .from('chat_rooms')
      .select('id')
      .eq('division_id', divisionId)
      .eq('type', 'division')
      .single();

    if (!room) {
      console.log('No chat room found for division:', divisionId);
      return false;
    }

    // Add user as participant
    await addParticipant(room.id, userId, 'member');
    
    return true;
  } catch (error) {
    console.error('Error adding member to division chat room:', error);
    return false;
  }
};

/**
 * Remove member from division chat room
 * Called when a member is removed from a division
 */
export const removeMemberFromDivisionChatRoom = async (
  divisionId: string,
  userId: string
): Promise<boolean> => {
  try {
    // Find division chat room
    const { data: room } = await supabase
      .from('chat_rooms')
      .select('id')
      .eq('division_id', divisionId)
      .eq('type', 'division')
      .single();

    if (!room) {
      console.log('No chat room found for division:', divisionId);
      return false;
    }

    // Remove user from participants
    await removeParticipant(room.id, userId);
    
    return true;
  } catch (error) {
    console.error('Error removing member from division chat room:', error);
    return false;
  }
};

/**
 * Update division chat room when division head changes
 */
export const updateDivisionChatRoomHead = async (
  divisionId: string,
  newHeadId: string,
  oldHeadId?: string
): Promise<boolean> => {
  try {
    // Find division chat room
    const { data: room } = await supabase
      .from('chat_rooms')
      .select('id')
      .eq('division_id', divisionId)
      .eq('type', 'division')
      .single();

    if (!room) {
      console.log('No chat room found for division:', divisionId);
      return false;
    }

    // Demote old head to member if exists
    if (oldHeadId) {
      await supabase
        .from('chat_participants')
        .update({ role: 'member' })
        .eq('room_id', room.id)
        .eq('user_id', oldHeadId);
    }

    // Promote new head to admin
    const { data: existingParticipant } = await supabase
      .from('chat_participants')
      .select('id')
      .eq('room_id', room.id)
      .eq('user_id', newHeadId)
      .single();

    if (existingParticipant) {
      // Update existing participant to admin
      await supabase
        .from('chat_participants')
        .update({ role: 'admin' })
        .eq('room_id', room.id)
        .eq('user_id', newHeadId);
    } else {
      // Add new head as admin
      await addParticipant(room.id, newHeadId, 'admin');
    }

    return true;
  } catch (error) {
    console.error('Error updating division chat room head:', error);
    return false;
  }
};

/**
 * Add chairman to all division chat rooms in an event
 * Called when someone is promoted to chairman
 */
export const addChairmanToAllDivisionChatRooms = async (
  eventId: string,
  chairmanId: string
): Promise<boolean> => {
  try {
    // Get all division chat rooms for this event
    const { data: divisionRooms } = await supabase
      .from('chat_rooms')
      .select('id')
      .eq('event_id', eventId)
      .eq('type', 'division');

    if (!divisionRooms || divisionRooms.length === 0) {
      console.log('No division chat rooms found for event:', eventId);
      return true; // Not an error, just no rooms to add to
    }

    // Add chairman to each division chat room as admin
    const participantInserts = divisionRooms.map(room => ({
      room_id: room.id,
      user_id: chairmanId,
      role: 'admin' as const,
    }));

    const { error } = await supabase
      .from('chat_participants')
      .insert(participantInserts);

    if (error) {
      // Handle duplicate key error gracefully (chairman might already be in some rooms)
      if (error.code !== '23505') {
        throw error;
      }
    }

    return true;
  } catch (error) {
    console.error('Error adding chairman to division chat rooms:', error);
    return false;
  }
};

/**
 * Remove chairman from all division chat rooms in an event
 * Called when someone is demoted from chairman
 */
export const removeChairmanFromAllDivisionChatRooms = async (
  eventId: string,
  chairmanId: string
): Promise<boolean> => {
  try {
    // Get all division chat rooms for this event
    const { data: divisionRooms } = await supabase
      .from('chat_rooms')
      .select('id')
      .eq('event_id', eventId)
      .eq('type', 'division');

    if (!divisionRooms || divisionRooms.length === 0) {
      return true;
    }

    // Remove chairman from each division chat room
    const roomIds = divisionRooms.map(room => room.id);
    
    const { error } = await supabase
      .from('chat_participants')
      .delete()
      .in('room_id', roomIds)
      .eq('user_id', chairmanId);

    if (error) throw error;

    return true;
  } catch (error) {
    console.error('Error removing chairman from division chat rooms:', error);
    return false;
  }
};

