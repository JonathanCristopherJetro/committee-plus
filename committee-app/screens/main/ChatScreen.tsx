import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS, FONT_SIZE, SPACING, FONTS } from '../../constants/theme';
import { useTheme } from '../../navigation/AppNavigator';
import { 
  getChatRooms, 
  type ChatRoom 
} from '../../services/chatService';
import { supabase } from '../../services/supabase';

type ChatFilterType = 'all' | 'event' | 'division' | 'group' | 'direct';

export const ChatScreen = () => {
  const navigation = useNavigation<any>();
  const { isDark, palette } = useTheme();
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userId, setUserId] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<ChatFilterType>('all');
  const [selectedChats, setSelectedChats] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  useEffect(() => {
    fetchUserId();
  }, []);

  useEffect(() => {
    if (userId) {
      fetchChatRooms();
    }
  }, [userId]);

  // Refresh chat rooms when screen is focused (e.g., returning from ChatRoomScreen)
  useFocusEffect(
    useCallback(() => {
      if (userId) {
        // Refresh chat rooms to update unread counts
        fetchChatRooms();
      }
    }, [userId])
  );

  const fetchUserId = async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error) {
        console.error('Auth error:', error.message);
        // Try to get session instead
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUserId(session.user.id);
          return;
        }
        return;
      }
      
      if (user) {
        setUserId(user.id);
      } else {
        console.log('No user found - user might need to login');
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    }
  };

  const fetchChatRooms = async () => {
    try {
      // Don't show loading on background refresh (polling)
      if (chatRooms.length === 0) {
        setLoading(true);
      }
      
      // Check if userId exists
      if (!userId) {
        console.log('No userId - skipping fetch');
        setLoading(false);
        return;
      }
      
      const rooms = await getChatRooms(userId);
      setChatRooms(rooms);
    } catch (error: any) {
      console.error('Error fetching chat rooms:', error);
      // Don't show auth errors to user, they're expected if not logged in
      if (!error?.message?.includes('Refresh Token')) {
        // Handle other errors
      }
    } finally {
      setLoading(false);
    }
  };

  // Remove unused setupRealtimeSubscription function
  // const setupRealtimeSubscription = () => { ... };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchChatRooms();
    setRefreshing(false);
  };

  const getAvatarUrl = (room: ChatRoom) => {
    console.log('getAvatarUrl - Room:', room.name, 'Type:', room.type, 'Participants:', room.participants);
    
    // For direct chats, use the other participant's avatar
    if (room.type === 'direct' && room.participants) {
      console.log('Direct chat detected, userId:', userId);
      // Find the participant that is NOT the current user
      const otherParticipant = room.participants.find(p => p.user_id !== userId);
      console.log('Other participant:', otherParticipant);
      
      if (otherParticipant?.user?.avatar_url) {
        console.log('Using avatar URL:', otherParticipant.user.avatar_url);
        return { uri: otherParticipant.user.avatar_url };
      }
    }

    // For group chats, could use first participant's avatar or group icon
    if (room.type === 'group' && room.participants && room.participants.length > 0) {
      const firstParticipant = room.participants[0];
      if (firstParticipant?.user?.avatar_url) {
        return { uri: firstParticipant.user.avatar_url };
      }
    }

    // For event/division chats or fallback, use generated avatar
    const displayName = room.event?.name || room.division?.name || room.name;
    console.log('Using fallback avatar for:', displayName);
    return { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=3BB9FF&color=fff` };
  };

  const getDisplayName = (room: ChatRoom) => {
    console.log('getDisplayName - Room:', room.name, 'Type:', room.type, 'Participants:', room.participants);
    
    // For direct chats, show the other participant's name
    if (room.type === 'direct' && room.participants && room.participants.length > 0) {
      const otherParticipant = room.participants.find(p => p.user?.id !== userId);
      console.log('Display name - Other participant:', otherParticipant);
      
      if (otherParticipant?.user?.full_name) {
        console.log('Using participant name:', otherParticipant.user.full_name);
        return otherParticipant.user.full_name;
      }
    }
    
    if (room.type === 'event' && room.event) {
      return room.event.name;
    }
    if (room.type === 'division' && room.division) {
      return room.division.name;
    }
    return room.name;
  };

  const getLastMessagePreview = (room: ChatRoom) => {
    if (!room.last_message) return 'No messages yet';
    
    const message = room.last_message;
    if (message.is_deleted) return '[Message deleted]';
    if (message.message_type === 'image') return '📷 Image';
    if (message.message_type === 'file') return '📎 File';
    
    return message.message;
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString();
  };

  // Handle long press to enter selection mode
  const handleLongPress = (roomId: string) => {
    setSelectionMode(true);
    setSelectedChats(new Set([roomId]));
  };

  // Handle tap in selection mode
  const handleSelectChat = (roomId: string) => {
    if (!selectionMode) return;
    
    const newSelected = new Set(selectedChats);
    if (newSelected.has(roomId)) {
      newSelected.delete(roomId);
    } else {
      newSelected.add(roomId);
    }
    setSelectedChats(newSelected);
    
    // Exit selection mode if no chats selected
    if (newSelected.size === 0) {
      setSelectionMode(false);
    }
  };

  // Cancel selection mode
  const cancelSelection = () => {
    setSelectionMode(false);
    setSelectedChats(new Set());
  };

  // Delete selected chats (only direct chats)
  const handleDeleteChats = async () => {
    const selectedRooms = chatRooms.filter(room => selectedChats.has(room.id));
    const directChats = selectedRooms.filter(room => room.type === 'direct');
    
    if (directChats.length === 0) {
      Alert.alert('Error', 'Only direct chats can be deleted');
      return;
    }

    Alert.alert(
      'Delete Chats',
      `Are you sure you want to delete ${directChats.length} chat(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Import deleteChatRoom function
              const { deleteChatRoom } = await import('../../services/chatService');
              
              for (const chat of directChats) {
                await deleteChatRoom(chat.id);
              }
              
              Alert.alert('Success', 'Chats deleted successfully');
              cancelSelection();
              fetchChatRooms();
            } catch (error) {
              console.error('Error deleting chats:', error);
              Alert.alert('Error', 'Failed to delete chats');
            }
          },
        },
      ]
    );
  };

  // Pin/Unpin selected chats
  const handleTogglePin = async () => {
    try {
      const { updateParticipantSettings } = await import('../../services/chatService');
      
      // Get first selected chat to determine pin state
      const firstRoomId = Array.from(selectedChats)[0];
      const firstRoom = chatRooms.find(r => r.id === firstRoomId);
      
      // TODO: Need to check current pin state from participants
      const isPinned = false; // Placeholder - need to implement
      
      for (const roomId of selectedChats) {
        await updateParticipantSettings(roomId, userId, { is_pinned: !isPinned });
      }
      
      Alert.alert('Success', `Chat${selectedChats.size > 1 ? 's' : ''} ${!isPinned ? 'pinned' : 'unpinned'}`);
      cancelSelection();
      fetchChatRooms();
    } catch (error) {
      console.error('Error toggling pin:', error);
      Alert.alert('Error', 'Failed to update pin status');
    }
  };

  // Navigate to chat room or edit
  const handleChatPress = (room: ChatRoom) => {
    if (selectionMode) {
      handleSelectChat(room.id);
    } else {
      navigation.navigate('ChatRoom', {
        roomId: room.id,
        roomName: getDisplayName(room),
      });
    }
  };

  // Navigate to chat room detail for editing (admin only)
  const handleEditChat = (room: ChatRoom) => {
    navigation.navigate('ChatRoomDetail', {
      roomId: room.id,
      roomType: room.type,
    });
  };

  // Filter rooms by type and search query
  const filteredRooms = useMemo(() => {
    let rooms = chatRooms;

    // Filter by type
    if (activeFilter !== 'all') {
      rooms = rooms.filter(room => room.type === activeFilter);
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      rooms = rooms.filter(room => {
        const displayName = getDisplayName(room).toLowerCase();
        return displayName.includes(query);
      });
    }

    return rooms;
  }, [chatRooms, activeFilter, searchQuery]);

  // Count rooms by type for filter badges
  const roomCounts = useMemo(() => {
    return {
      all: chatRooms.length,
      event: chatRooms.filter(r => r.type === 'event').length,
      division: chatRooms.filter(r => r.type === 'division').length,
      group: chatRooms.filter(r => r.type === 'group').length,
      direct: chatRooms.filter(r => r.type === 'direct').length,
    };
  }, [chatRooms]);

  // Memoized chat item renderer for performance
  const ChatItem = React.memo(({ item }: { item: ChatRoom }) => {
    const isSelected = selectedChats.has(item.id);
    const isAdmin = item.participants?.some(p => p.user_id === userId && p.role === 'admin');
    
    return (
      <TouchableOpacity 
        style={[
          styles.chatItem,
          isSelected && styles.chatItemSelected,
        ]}
        onPress={() => handleChatPress(item)}
        onLongPress={() => handleLongPress(item.id)}
        activeOpacity={0.7}
      >
        {/* Selection checkbox */}
        {selectionMode && (
          <View style={styles.selectionCheckbox}>
            <Ionicons 
              name={isSelected ? "checkbox" : "square-outline"} 
              size={24} 
              color={isSelected ? COLORS.primary : COLORS.textSecondary} 
            />
          </View>
        )}
        
        <View style={styles.avatarContainer}>
          <Image source={getAvatarUrl(item)} style={styles.avatar} />
          {/* Online status indicator - can be enhanced with real presence data */}
          {item.type === 'direct' && (
            <View style={[styles.onlineIndicator, { backgroundColor: COLORS.success }]} />
          )}
        </View>
        <View style={styles.chatContent}>
          <View style={styles.chatHeader}>
            <Text style={styles.name} numberOfLines={1}>
              {getDisplayName(item)}
            </Text>
            <Text style={styles.time}>
              {item.last_message_at ? getTimeAgo(item.last_message_at) : ''}
            </Text>
          </View>
          <Text style={styles.projectTitle} numberOfLines={1}>
            {item.type === 'event' ? '📅 Event Chat' : 
             item.type === 'division' ? '👥 Division Chat' : 
             item.type === 'group' ? '👨‍👩‍👧‍👦 Group' : '💬 Direct'}
          </Text>
          <View style={styles.messageRow}>
            <Text style={styles.message} numberOfLines={1}>
              {getLastMessagePreview(item)}
            </Text>
            {item.unread_count > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {item.unread_count > 99 ? '99+' : item.unread_count}
                </Text>
              </View>
            )}
          </View>
        </View>
        
        {/* Edit button for event/division admins (not in selection mode) */}
        {!selectionMode && isAdmin && (item.type === 'event' || item.type === 'division') && (
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => handleEditChat(item)}
          >
            <Ionicons name="settings-outline" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  });

  const renderFilterChip = (
    type: ChatFilterType, 
    label: string, 
    icon: string
  ) => {
    const isActive = activeFilter === type;
    const count = roomCounts[type];

    return (
      <TouchableOpacity
        key={type}
        style={[
          styles.filterChip,
          isActive && styles.filterChipActive,
        ]}
        onPress={() => setActiveFilter(type)}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={icon as any} 
          size={16} 
          color={isActive ? COLORS.textWhite : COLORS.textSecondary} 
          style={styles.filterIcon}
        />
        <Text style={[
          styles.filterChipText,
          isActive && styles.filterChipTextActive,
        ]}>
          {label}
        </Text>
        {count > 0 && (
          <View style={[
            styles.filterBadge,
            isActive && styles.filterBadgeActive,
          ]}>
            <Text style={[
              styles.filterBadgeText,
              isActive && styles.filterBadgeTextActive,
            ]}>
              {count}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderChatItem = ({ item }: { item: ChatRoom }) => (
    <ChatItem item={item} />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="chatbubbles-outline" size={64} color={COLORS.textLight} />
      <Text style={styles.emptyTitle}>No Chats Yet</Text>
      <Text style={styles.emptyText}>
        Join an event or start a conversation to see your chats here
      </Text>
    </View>
  );

  // Show login prompt if no user
  if (!userId && !loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Chats</Text>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="log-in-outline" size={64} color={COLORS.textLight} />
          <Text style={styles.emptyTitle}>Please Login</Text>
          <Text style={styles.emptyText}>
            You need to login first to access your chats
          </Text>
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login' as never)}
          >
            <Text style={styles.loginButtonText}>Go to Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: palette.backgroundSecondary }] }>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={isDark ? palette.bottomBar : COLORS.primary} />
        {/* Header consistent with loaded state */}
        <View style={[styles.header, { paddingBottom: SPACING.xs, zIndex: 10, elevation: 10, paddingTop:SPACING.md, backgroundColor: isDark ? palette.bottomBar : COLORS.primary }]}>
          <Text style={styles.headerTitle}>Chats</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerButton} onPress={handleRefresh}>
              <Ionicons name="refresh" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Loading content */}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading chats...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.backgroundSecondary }] }>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={isDark ? palette.bottomBar : COLORS.primary} />
      {/* Header or Selection Action Bar */}
      {selectionMode ? (
        <View style={styles.selectionBar}>
          <TouchableOpacity onPress={cancelSelection} style={styles.selectionAction}>
            <Ionicons name="close" size={24} color={COLORS.textWhite} />
          </TouchableOpacity>
          <Text style={styles.selectionTitle}>{selectedChats.size} selected</Text>
          <View style={styles.selectionActions}>
            <TouchableOpacity onPress={handleTogglePin} style={styles.selectionAction}>
              <Ionicons name="pin" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDeleteChats} style={styles.selectionAction}>
              <Ionicons name="trash" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.header, { paddingBottom: SPACING.xs, zIndex: 10, elevation: 10, paddingTop:SPACING.md, backgroundColor: isDark ? palette.bottomBar : COLORS.primary }]}>
          <Text style={styles.headerTitle}>Chats</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerButton} onPress={handleRefresh}>
              <Ionicons name="refresh" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
          </View>
        </View>
      )}
      
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search conversations..."
          placeholderTextColor={COLORS.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Chips */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filterScrollView}
        contentContainerStyle={styles.filterContainer}
      >
        {renderFilterChip('all', 'All', 'chatbubbles')}
        {renderFilterChip('event', 'Events', 'calendar')}
        {renderFilterChip('division', 'Divisions', 'people')}
        {renderFilterChip('group', 'Groups', 'people-circle')}
        {renderFilterChip('direct', 'Direct', 'person')}
      </ScrollView>

      <FlatList
        data={filteredRooms}
        renderItem={renderChatItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
      />


    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    borderBottomWidth: 0,
  },
  selectionBar: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    paddingTop: SPACING.md,
    alignItems: 'center',
  },
  selectionTitle: {
    flex: 1,
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    marginLeft: SPACING.md,
  },
  selectionActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  selectionAction: {
    padding: SPACING.xs,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: COLORS.textWhite + '20' },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchIcon: {
    marginRight: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    height: 45,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  listContainer: {
    padding: SPACING.lg,
    flexGrow: 1,
  },
  chatItem: {
    flexDirection: 'row',
    padding: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: 15,
    marginBottom: SPACING.md,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  chatItemSelected: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  selectionCheckbox: {
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  editButton: {
    padding: SPACING.sm,
    justifyContent: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  chatContent: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  name: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  time: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  projectTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  message: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  unreadBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: 2,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  unreadText: {
    fontSize: FONT_SIZE.xs - 1,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 3,
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  emptyText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  loadingText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  loginButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  loginButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  // Filter styles
  filterScrollView: {
    maxHeight: 50,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  filterContainer: {
    paddingVertical: SPACING.xs,
    gap: SPACING.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterIcon: {
    marginRight: SPACING.xs - 2,
  },
  filterChipText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.textWhite,
  },
  filterBadge: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 10,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 1,
    marginLeft: SPACING.xs,
    minWidth: 20,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterBadgeText: {
    fontSize: FONT_SIZE.xs - 1,
    fontFamily: FONTS.bold,
    color: COLORS.textSecondary,
  },
  filterBadgeTextActive: {
    color: COLORS.textWhite,
  },
  // Avatar with online indicator
  avatarContainer: {
    position: 'relative',
    marginRight: SPACING.md,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.card,
  },
  // Floating Action Button
  fab: {
    position: 'absolute',
    bottom: SPACING.xxxl,
    right: SPACING.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl + SPACING.md,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  modalSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  modalOptionText: {
    flex: 1,
  },
  modalOptionTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs - 2,
  },
  modalOptionDesc: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  modalCancelButton: {
    marginTop: SPACING.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textSecondary,
  },
});

export default ChatScreen;
