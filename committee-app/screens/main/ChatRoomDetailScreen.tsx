import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { COLORS, FONT_SIZE, SPACING, FONTS } from '../../constants/theme';
import { 
  getChatRoom, 
  getParticipants, 
  updateChatRoom,
  type ChatRoom,
  type ChatParticipant 
} from '../../services/chatService';
import { supabase } from '../../services/supabase';
import * as ImagePicker from 'expo-image-picker';

export const ChatRoomDetailScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { roomId, roomType } = route.params;

  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [participants, setParticipants] = useState<ChatParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchCurrentUser();
    fetchRoomDetails();
  }, [roomId]);

  // Refetch room details when screen comes back into focus (to get updated event name)
  useFocusEffect(
    React.useCallback(() => {
      if (roomId) {
        fetchRoomDetails();
      }
    }, [roomId])
  );

  const fetchCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
      }
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  const fetchRoomDetails = async () => {
    try {
      setLoading(true);
      const roomData = await getChatRoom(roomId);
      if (roomData) {
        setRoom(roomData);
        setEditedName(roomData.name);
        setEditedDescription(roomData.description || '');
      }

      const participantsData = await getParticipants(roomId);
      
      // Sort participants: Admin first, then members
      const sortedParticipants = participantsData.sort((a, b) => {
        if (a.role === 'admin' && b.role !== 'admin') return -1;
        if (a.role !== 'admin' && b.role === 'admin') return 1;
        // If both are same role, sort alphabetically by name
        const nameA = a.user?.full_name || '';
        const nameB = b.user?.full_name || '';
        return nameA.localeCompare(nameB);
      });
      
      setParticipants(sortedParticipants);

      // Find current user's role in this chat
      const currentParticipant = participantsData.find(p => p.user_id === currentUserId);
      if (currentParticipant) {
        setCurrentUserRole(currentParticipant.role);
      }
    } catch (error) {
      console.error('Error fetching room details:', error);
    } finally {
      setLoading(false);
    }
  };

  const canEdit = () => {
    if (!room) return false;

    // Direct chats cannot be edited
    if (room.type === 'direct') return false;

    // For event chats: only chairman can edit
    if (room.type === 'event') {
      return currentUserRole === 'chairman';
    }

    // For division chats: chairman and division head can edit
    if (room.type === 'division') {
      return currentUserRole === 'chairman' || currentUserRole === 'division_head';
    }

    // For group chats: admins can edit
    if (room.type === 'group') {
      return currentUserRole === 'admin';
    }

    return false;
  };

  const handleSave = async () => {
    if (!room) return;

    try {
      const success = await updateChatRoom(room.id, {
        name: editedName,
        description: editedDescription,
      });

      if (success) {
        Alert.alert('Success', 'Chat room updated successfully');
        setIsEditing(false);
        fetchRoomDetails();
      } else {
        Alert.alert('Error', 'Failed to update chat room');
      }
    } catch (error) {
      console.error('Error updating chat room:', error);
      Alert.alert('Error', 'Failed to update chat room');
    }
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadChatRoomImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const uploadChatRoomImage = async (uri: string) => {
    if (!room) return;

    try {
      setUploading(true);

      // Convert image to blob
      const response = await fetch(uri);
      const blob = await response.blob();
      
      const fileExt = uri.split('.').pop() || 'jpg';
      const fileName = `${room.id}-${Date.now()}.${fileExt}`;
      const filePath = `chat-rooms/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('event-files')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('event-files')
        .getPublicUrl(filePath);

      // Update chat room with new image URL
      const success = await updateChatRoom(room.id, {
        name: room.name,
        description: room.description,
      });

      if (success) {
        Alert.alert('Success', 'Profile picture updated successfully');
        fetchRoomDetails();
      } else {
        Alert.alert('Error', 'Failed to update profile picture');
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const renderDirectChatDetails = () => {
    // For direct chats, show the other user's details
    const otherParticipant = participants.find(p => p.user_id !== currentUserId);
    
    if (!otherParticipant?.user) {
      return <Text style={styles.errorText}>User not found</Text>;
    }

    return (
      <View style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* User Avatar */}
          <View style={styles.avatarSection}>
            <Image
              source={
                otherParticipant.user.avatar_url
                  ? { uri: otherParticipant.user.avatar_url }
                  : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(otherParticipant.user.full_name || 'User')}&background=3BB9FF&color=fff&size=200` }
              }
              style={styles.avatar}
            />
          </View>

          {/* User Info */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.infoLabel}>Full Name</Text>
            </View>
            <Text style={styles.infoValue}>{otherParticipant.user.full_name}</Text>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderGroupChatDetails = () => {
    if (!room) return null;

    return (
      <View style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Chat Room Avatar */}
          <View style={styles.avatarSection}>
            <Image
              source={{ uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(room.name)}&background=3BB9FF&color=fff&size=200` }}
              style={styles.avatar}
            />
            {canEdit() && room.type === 'group' && (
              <TouchableOpacity
                style={styles.editAvatarButton}
                onPress={handlePickImage}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="camera" size={20} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Chat Room Name */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="chatbubble-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.infoLabel}>Chat Name</Text>
              {canEdit() && !isEditing && (
                <TouchableOpacity onPress={() => setIsEditing(true)}>
                  <Ionicons name="pencil" size={18} color={COLORS.primary} />
                </TouchableOpacity>
              )}
            </View>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={editedName}
                onChangeText={setEditedName}
                placeholder="Chat name"
              />
            ) : (
              <Text style={styles.infoValue}>{room.name}</Text>
            )}
          </View>

          {/* Description */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="information-circle-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.infoLabel}>Description</Text>
            </View>
            {isEditing ? (
              <TextInput
                style={[styles.input, styles.textArea]}
                value={editedDescription}
                onChangeText={setEditedDescription}
                placeholder="Chat description"
                multiline
                numberOfLines={3}
              />
            ) : (
              <Text style={styles.infoValue}>{room.description || 'No description'}</Text>
            )}
          </View>

          {/* Event Name (if event chat) */}
          {room.type === 'event' && room.event && (
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={20} color={COLORS.textSecondary} />
                <Text style={styles.infoLabel}>Event</Text>
              </View>
              <Text style={styles.infoValue}>{room.event.name}</Text>
            </View>
          )}

          {/* Division Name (if division chat) */}
          {room.type === 'division' && room.division && (
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Ionicons name="people-outline" size={20} color={COLORS.textSecondary} />
                <Text style={styles.infoLabel}>Division</Text>
              </View>
              <Text style={styles.infoValue}>{room.division.name}</Text>
            </View>
          )}

          {/* Members List */}
          <View style={styles.membersSection}>
            <Text style={styles.sectionTitle}>Members ({participants.length})</Text>
            {participants.map((participant) => (
              <View key={participant.id} style={styles.memberItem}>
                <Image
                  source={
                    participant.user?.avatar_url
                      ? { uri: participant.user.avatar_url }
                      : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(participant.user?.full_name || 'User')}&background=3BB9FF&color=fff&size=96` }
                  }
                  style={styles.memberAvatar}
                />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{participant.user?.full_name || 'Unknown'}</Text>
                  <View style={styles.roleContainer}>
                    {participant.role === 'admin' && (
                      <Ionicons name="shield-checkmark" size={14} color={COLORS.primary} style={styles.roleIcon} />
                    )}
                    <Text style={[
                      styles.memberRole,
                      participant.role === 'admin' && styles.adminRole
                    ]}>
                      {participant.role === 'admin' ? 'Admin' : 'Member'}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Save Button */}
          {isEditing && (
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => {
                  setIsEditing(false);
                  setEditedName(room.name);
                  setEditedDescription(room.description || '');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleSave}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {roomType === 'direct' ? 'User Details' : 'Chat Room Details'}
        </Text>
        <View style={styles.headerRight} />
      </View>

      {roomType === 'direct' ? renderDirectChatDetails() : renderGroupChatDetails()}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  headerRight: {
    width: 40,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    position: 'relative',
    backgroundColor: '#FFFFFF',
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: SPACING.xl,
    right: '50%',
    marginRight: -75,
    backgroundColor: COLORS.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  infoSection: {
    backgroundColor: '#FFFFFF',
    padding: SPACING.md,
    marginBottom: 1,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    gap: SPACING.xs,
  },
  infoLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    flex: 1,
  },
  infoValue: {
    fontSize: FONT_SIZE.md,
    color: COLORS.text,
    fontFamily: FONTS.regular,
    marginTop: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.sm,
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.regular,
    marginTop: SPACING.xs,
    backgroundColor: COLORS.inputBg,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  membersSection: {
    backgroundColor: '#FFFFFF',
    padding: SPACING.md,
    paddingTop: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: 2,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  roleIcon: {
    marginRight: 2,
  },
  memberRole: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  adminRole: {
    color: COLORS.primary,
    fontFamily: FONTS.medium,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: SPACING.md,
  },
  button: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelButtonText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
  },
  saveButtonText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.medium,
    color: '#FFFFFF',
  },
  errorText: {
    fontSize: FONT_SIZE.md,
    color: COLORS.danger,
    textAlign: 'center',
    marginTop: SPACING.xl,
  },
});
