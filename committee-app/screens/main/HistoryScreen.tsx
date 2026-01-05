import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../services/supabase';

interface HistoryItem {
  id: string;
  timestamp: string;
  userName: string;
  userAvatar?: string;
  activity: string;
  eventName?: string;
  eventRole?: string;
  eventStatus?: string;
  tasksCompleted?: number;
  tasksTotal?: number;
}

export const HistoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [histories, setHistories] = useState<HistoryItem[]>([]);
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);

  useEffect(() => {
    loadHistories(true);
  }, []);

  // Auto-reload when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      loadHistories(true);
    }, [])
  );

  const loadHistories = async (refresh = false) => {
    try {
      if (refresh) {
        setLoading(true);
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setHistories([]);
        setLoading(false);
        return;
      }

      // Get user's event memberships first
      const { data: memberships, error: membershipError } = await supabase
        .from('event_members')
        .select(`
          joined_at,
          role,
          status,
          invite_status,
          event_id
        `)
        .eq('user_id', user.id)
        .eq('invite_status', 'accepted')
        .eq('status', 'active');

      if (membershipError) {
        console.error('Error fetching memberships:', membershipError);
        setHistories([]);
        setLoading(false);
        return;
      }

      if (!memberships || memberships.length === 0) {
        setHistories([]);
        setLoading(false);
        return;
      }

      // Get event details for all memberships
      const eventIds = memberships.map(m => m.event_id);
      const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('id, name, status, start_date, end_date, description')
        .in('id', eventIds);

      if (eventsError) {
        console.error('Error fetching events:', eventsError);
        setHistories([]);
        setLoading(false);
        return;
      }

      // Get user profile info
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', user.id)
        .single();

      const userName = profile?.full_name || user.email?.split('@')[0] || 'User';

      // Get task counts for this user (simplified approach)
      const { data: userTasks } = await supabase
        .from('task_items')
        .select('id, status')
        .eq('assigned_user_id', user.id);

      const tasksCompleted = userTasks?.filter((task: any) => task.status === 'completed').length || 0;
      const tasksTotal = userTasks?.length || 0;

      // Process memberships into history items
      const formattedHistories: HistoryItem[] = memberships.map((membership: any) => {
        const event = events?.find((e: any) => e.id === membership.event_id);
        const timestamp = membership.joined_at ? new Date(membership.joined_at).toLocaleString('id-ID', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        }) : '';

        return {
          id: `membership-${membership.event_id}-${membership.joined_at}`,
          timestamp: timestamp,
          userName: userName,
          userAvatar: profile?.avatar_url,
          activity: `bergabung ke event "${event?.name || 'Unknown Event'}" sebagai ${membership.role}`,
          eventName: event?.name,
          eventRole: membership.role,
          eventStatus: event?.status,
          tasksCompleted: tasksCompleted,
          tasksTotal: tasksTotal,
        };
      });

      // Sort by most recent first
      formattedHistories.sort((a, b) => {
        const dateA = new Date(a.timestamp);
        const dateB = new Date(b.timestamp);
        return dateB.getTime() - dateA.getTime();
      });

      setHistories(formattedHistories);
    } catch (err) {
      console.error('loadHistories error:', err);
      setHistories([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadHistories(true);
  };

  const getFilteredHistories = () => {
    if (selectedFilters.length === 0) {
      return histories;
    }

    return histories.filter(history => {
      const historyDate = new Date(history.timestamp);
      const today = new Date();

      return selectedFilters.some(filter => {
        switch (filter) {
          case 'Today':
            return historyDate.toDateString() === today.toDateString();
          case 'Yesterday':
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            return historyDate.toDateString() === yesterday.toDateString();
          case 'This Week':
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            return historyDate >= weekAgo;
          case 'This Month':
            const monthAgo = new Date(today);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            return historyDate >= monthAgo;
          default:
            return true;
        }
      });
    });
  };

  const toggleFilter = (filter: string) => {
    setSelectedFilters(prev =>
      prev.includes(filter)
        ? prev.filter(f => f !== filter)
        : [...prev, filter]
    );
  };

  const renderHistoryItem = ({ item }: { item: HistoryItem }) => (
    <View style={styles.historyItem}>
      <View style={styles.historyContent}>
        <View style={styles.historyHeader}>
          <Text style={styles.timestamp}>{item.timestamp}</Text>
        </View>
        <View style={styles.historyBody}>
          <View style={styles.avatarContainer}>
            {item.userAvatar ? (
              <Image source={{ uri: item.userAvatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {item.userName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.historyText}>
            <Text style={styles.historyDescription}>
              <Text style={styles.userName}>{item.userName}</Text>
              {' '}
              <Text style={styles.historyAction}>{item.activity}</Text>
            </Text>
            {item.eventRole && (
              <View style={styles.eventDetailContainer}>
                <Text style={styles.eventRole}>
                  Role: <Text style={styles.roleText}>{item.eventRole}</Text>
                </Text>
                {item.tasksTotal !== undefined && (
                  <Text style={styles.taskProgress}>
                    Tasks: <Text style={styles.taskCount}>{item.tasksCompleted}/{item.tasksTotal} completed</Text>
                  </Text>
                )}
                {item.eventStatus && (
                  <Text style={[
                    styles.eventStatus,
                    item.eventStatus === 'completed' ? styles.statusCompleted : styles.statusOngoing
                  ]}>
                    Event: {item.eventStatus === 'completed' ? 'Completed' : 'Ongoing'}
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );

  const filteredHistories = getFilteredHistories();

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="chevron-back" size={24} color={COLORS.textWhite} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My History</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.textWhite} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My History</Text>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        {['Today', 'Yesterday', 'This Week', 'This Month'].map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterChip,
              selectedFilters.includes(filter) && styles.filterChipActive
            ]}
            onPress={() => toggleFilter(filter)}
          >
            <Text style={[
              styles.filterChipText,
              selectedFilters.includes(filter) && styles.filterChipTextActive
            ]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
        {selectedFilters.length > 0 && (
          <TouchableOpacity
            style={styles.clearFilters}
            onPress={() => setSelectedFilters([])}
          >
            <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* History List */}
      <FlatList
        data={filteredHistories}
        keyExtractor={(item) => item.id}
        renderItem={renderHistoryItem}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="time-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>No History Found</Text>
            <Text style={styles.emptySubtitle}>
              {selectedFilters.length > 0
                ? 'Try adjusting your filters or check back later'
                : 'You haven\'t joined any events yet. Start by joining an event to build your history!'}
            </Text>
          </View>
        }
        contentContainerStyle={filteredHistories.length === 0 ? styles.emptyList : styles.historyList}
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
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    flex: 1,
  },
  filterContainer: {
    backgroundColor: COLORS.card,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  filterChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  filterChipTextActive: {
    color: COLORS.textWhite,
  },
  clearFilters: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  historyList: {
    paddingVertical: SPACING.md,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  historyItem: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  historyContent: {
    flex: 1,
  },
  historyHeader: {
    marginBottom: SPACING.xs,
  },
  timestamp: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: 'flex-start',
  },
  historyBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    marginRight: SPACING.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  historyText: {
    flex: 1,
    paddingTop: 8,
  },
  historyDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    lineHeight: 20,
  },
  userName: {
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  historyAction: {
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  eventDetailContainer: {
    marginTop: SPACING.xs,
    gap: SPACING.xs / 2,
  },
  eventRole: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  roleText: {
    color: COLORS.primary,
    fontFamily: FONTS.bold,
  },
  taskProgress: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  taskCount: {
    color: COLORS.primary,
    fontFamily: FONTS.bold,
  },
  eventStatus: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
  },
  statusCompleted: {
    color: '#10B981', // Green
    fontFamily: FONTS.bold,
  },
  statusOngoing: {
    color: '#F59E0B', // Amber
    fontFamily: FONTS.bold,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  loadingText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
});

export default HistoryScreen;
