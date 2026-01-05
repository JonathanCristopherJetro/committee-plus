import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { ActivityLogCard } from '../../components/specific';
import { getActivityLogsWithFilter, getUserEvents } from '../../services/dashboardService';
import { supabase } from '../../services/supabase';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

interface ActivityItem {
  id: string;
  timestamp: string;
  userName: string;
  userAvatar?: string;
  activity: string;
  eventName?: string;
}

interface EventFilter {
  id: string;
  name: string;
}

export const ActivityLogsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [allActivities, setAllActivities] = useState<any[]>([]);
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);
  const [selectedDivisionIds, setSelectedDivisionIds] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [userEvents, setUserEvents] = useState<EventFilter[]>([]);
  const [userDivisions, setUserDivisions] = useState<{ id: string; name: string; event_id: string }[]>([]);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showEventFilter, setShowEventFilter] = useState(false);
  const [showDivisionFilter, setShowDivisionFilter] = useState(false);
  const [showRoleFilter, setShowRoleFilter] = useState(false);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const ITEMS_PER_PAGE = 25;

  useEffect(() => {
    loadUserEvents();
    loadUserData();
  }, []);

  // Auto-reload when screen is focused or filters change
  useEffect(() => {
    loadActivities(true);
  }, [selectedDateFilter, selectedEventIds, selectedDivisionIds, selectedRoles]);

  const loadUserData = async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load divisions and roles for filters
      const { data: memberData } = await supabase
        .from('event_members')
        .select('role, division_id')
        .eq('user_id', user.id);

      const uniqueRoles = [...new Set((memberData || []).map((m: any) => m.role))];
      setUserRoles(uniqueRoles.filter(Boolean));

      // Load divisions
      const eventIds = userEvents.map(e => e.id);
      if (eventIds.length > 0) {
        const { data: divisions } = await supabase
          .from('event_divisions')
          .select('id, name, event_id')
          .in('event_id', eventIds);
        setUserDivisions(divisions || []);
      }

      loadActivities(true);
    } catch (error) {
      console.error('Failed to load user data:', error);
      loadActivities(true);
    }
  };

  const loadUserEvents = async () => {
    try {
      const events = await getUserEvents();
      setUserEvents(events);
    } catch (error) {
      console.error('Failed to load user events:', error);
    }
  };

  const loadActivities = async (refresh = false, loadMore = false) => {
    try {
      if (refresh) {
        setLoading(true);
        setPage(1);
      } else if (loadMore) {
        setLoadingMore(true);
      }

      const limit = refresh ? ITEMS_PER_PAGE : page * ITEMS_PER_PAGE;

      // Map selectedDateFilter to backend filter format
      let dateFilter: 'today' | 'yesterday' | 'week' | 'month' | undefined;
      if (selectedDateFilter === 'Today') dateFilter = 'today';
      else if (selectedDateFilter === 'Yesterday') dateFilter = 'yesterday';
      else if (selectedDateFilter === 'This Week') dateFilter = 'week';
      else if (selectedDateFilter === 'This Month') dateFilter = 'month';

      console.log('🔍 FILTERING - Requesting activities with filters:', {
        limit,
        selectedEventIds: selectedEventIds.length > 0 ? selectedEventIds : 'ALL_EVENTS',
        dateFilter: dateFilter || 'NO_DATE_FILTER',
        selectedDivisionIds: selectedDivisionIds.length > 0 ? selectedDivisionIds : 'NO_DIVISIONS',
        selectedRoles: selectedRoles.length > 0 ? selectedRoles : 'NO_ROLES'
      });

      const activitiesData = await getActivityLogsWithFilter(
        limit,
        selectedEventIds.length > 0 ? selectedEventIds : undefined,
        dateFilter,
        selectedDivisionIds.length > 0 ? selectedDivisionIds : undefined,
        selectedRoles.length > 0 ? selectedRoles : undefined
      );

      console.log('📊 FILTERING - Received activities:', activitiesData?.length || 0, 'results');

      if (activitiesData) {
        const formattedActivities = activitiesData.map((l: any) => {
          const userName = l.profiles?.full_name || l.user_id;
          const eventName = l.event?.name || '';
          const timestamp = l.created_at ? new Date(l.created_at).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
          }) : '';

          let activityDescription = '';

          // Format activity description based on action type
          switch (l.action) {
            case 'task_completed':
              activityDescription = 'telah menyelesaikan tugas';
              break;
            case 'task_created':
              activityDescription = 'telah membuat tugas baru';
              break;
            case 'task_updated':
              activityDescription = 'telah mengupdate tugas';
              break;
            case 'milestone_completed':
              activityDescription = 'telah menyelesaikan milestone';
              break;
            case 'milestone_created':
              activityDescription = 'telah membuat milestone baru';
              break;
            case 'comment_added':
              activityDescription = 'telah berkomentar';
              break;
            case 'meeting_created':
              activityDescription = 'telah menjadwalkan rapat';
              break;
            case 'event_updated':
              activityDescription = 'telah mengupdate event';
              break;
            case 'member_joined':
              activityDescription = 'telah bergabung ke event';
              break;
            default:
              activityDescription = l.action.replace('_', ' ');
          }

          // Add details if available
          if (l.details?.task_title) {
            activityDescription += ` "${l.details.task_title}"`;
          } else if (l.details?.milestone_title) {
            activityDescription += ` "${l.details.milestone_title}"`;
          } else if (l.details?.comment_text && l.details.comment_text.length > 20) {
            activityDescription += ` "${l.details.comment_text.substring(0, 20)}..."`;
          } else if (l.details?.comment_text) {
            activityDescription += ` "${l.details.comment_text}"`;
          } else if (l.details?.event_name) {
            activityDescription += ` pada event "${l.details.event_name}"`;
          }

          return {
            id: l.id,
            timestamp: timestamp,
            userName: userName,
            userAvatar: l.profiles?.avatar_url,
            activity: activityDescription,
            eventName: eventName,
          };
        });

        if (refresh || loadMore && page === 1) {
          setAllActivities(activitiesData);
          setActivities(formattedActivities);
        } else if (loadMore) {
          setAllActivities(prev => [...prev, ...activitiesData]);
          setActivities(prev => [...prev, ...formattedActivities]);
        }

        // Check if there's more data
        setHasMore(activitiesData.length === limit);
      }
    } catch (err) {
      console.error('loadActivities error:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setLoadingMore(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadActivities(true);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      setPage(prev => prev + 1);
      loadActivities(false, true);
    }
  };

  const toggleDateFilter = (filter: string) => {
    setSelectedDateFilter(prev => prev === filter ? '' : filter);
  };

  const toggleEventFilter = (eventId: string) => {
    setSelectedEventIds(prev => {
      const newIds = prev.includes(eventId)
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId];

      return newIds;
    });
  };

  const clearEventFilter = () => {
    setSelectedEventIds([]);
    setTimeout(() => loadActivities(true), 100);
  };

  const renderActivityItem = ({ item }: { item: ActivityItem }) => (
    <View style={styles.activityItem}>
      <View style={styles.activityContent}>
        <View style={styles.activityHeader}>
          <Text style={styles.timestamp}>{item.timestamp}</Text>
        </View>
        <View style={styles.activityBody}>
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
          <View style={styles.activityText}>
            <Text style={styles.activityDescription}>
              <Text style={styles.userName}>{item.userName}</Text>
              {' '}
              <Text style={styles.activityAction}>{item.activity}</Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={COLORS.primary} />
        <Text style={styles.footerLoaderText}>Loading more activities...</Text>
      </View>
    );
  };

  const clearDateFilter = () => {
    setSelectedDateFilter('');
  };

  const toggleDivisionFilter = (divisionId: string) => {
    setSelectedDivisionIds(prev => {
      const newIds = prev.includes(divisionId)
        ? prev.filter(id => id !== divisionId)
        : [...prev, divisionId];
      return newIds;
    });
  };

  const toggleRoleFilter = (role: string) => {
    setSelectedRoles(prev => {
      const newRoles = prev.includes(role)
        ? prev.filter(r => r !== role)
        : [...prev, role];
      return newRoles;
    });
  };

  const clearDivisionFilter = () => {
    setSelectedDivisionIds([]);
  };

  const clearRoleFilter = () => {
    setSelectedRoles([]);
  };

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
          <Text style={styles.headerTitle}>Activity Logs</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading activities...</Text>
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
        <Text style={styles.headerTitle}>Activity Logs</Text>
      </View>

      {/* Standard Filter Layout */}
      <View style={styles.filterSection}>
        {/* Date Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Date</Text>
          <TouchableOpacity
            style={styles.filterSelect}
            onPress={() => setShowDateFilter(!showDateFilter)}
          >
            <Text style={styles.filterSelectText}>
              {selectedDateFilter || 'Select date...'}
            </Text>
            <Ionicons
              name={showDateFilter ? "chevron-up" : "chevron-down"}
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>

          {showDateFilter && (
            <View style={styles.filterOptions}>
              {['', 'Today', 'Yesterday', 'Week', 'Month'].map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.filterOption,
                    selectedDateFilter === option && styles.filterOptionActive
                  ]}
                  onPress={() => {
                    setSelectedDateFilter(option);
                    setShowDateFilter(false);
                  }}
                >
                  <Text style={[
                    styles.filterOptionText,
                    selectedDateFilter === option && styles.filterOptionTextActive
                  ]}>
                    {option || 'All dates'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Event Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Event</Text>
          <TouchableOpacity
            style={styles.filterSelect}
            onPress={() => setShowEventFilter(!showEventFilter)}
          >
            <Text style={styles.filterSelectText}>
              {selectedEventIds.length > 0 ? `${selectedEventIds.length} selected` : 'Select events...'}
            </Text>
            <Ionicons
              name={showEventFilter ? "chevron-up" : "chevron-down"}
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>

          {showEventFilter && (
            <View style={styles.filterOptions}>
              {userEvents.map((event) => (
                <TouchableOpacity
                  key={event.id}
                  style={[
                    styles.filterOption,
                    selectedEventIds.includes(event.id) && styles.filterOptionActive
                  ]}
                  onPress={() => toggleEventFilter(event.id)}
                >
                  <Text style={styles.filterOptionText}>
                    {selectedEventIds.includes(event.id) && '✓ '}{event.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Division Filter */}
        {userDivisions.length > 0 && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Division</Text>
            <TouchableOpacity
              style={styles.filterSelect}
              onPress={() => setShowDivisionFilter(!showDivisionFilter)}
            >
              <Text style={styles.filterSelectText}>
                {selectedDivisionIds.length > 0 ? `${selectedDivisionIds.length} selected` : 'Select divisions...'}
              </Text>
              <Ionicons
                name={showDivisionFilter ? "chevron-up" : "chevron-down"}
                size={20}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>

            {showDivisionFilter && (
              <View style={styles.filterOptions}>
                {userDivisions.map((division) => (
                  <TouchableOpacity
                    key={division.id}
                    style={[
                      styles.filterOption,
                      selectedDivisionIds.includes(division.id) && styles.filterOptionActive
                    ]}
                    onPress={() => toggleDivisionFilter(division.id)}
                  >
                    <Text style={styles.filterOptionText}>
                      {selectedDivisionIds.includes(division.id) && '✓ '}{division.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Clear All Button */}
        {(selectedDateFilter || selectedEventIds.length > 0 || selectedDivisionIds.length > 0) && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => {
              setSelectedDateFilter('');
              setSelectedEventIds([]);
              setSelectedDivisionIds([]);
              setSelectedRoles([]);
            }}
          >
            <Ionicons name="close-circle" size={18} color={COLORS.danger} />
            <Text style={styles.clearButtonText}>Clear all</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Activity List */}
      <FlatList
        data={activities}
        keyExtractor={(item) => item.id}
        renderItem={renderActivityItem}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="time-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>No Activities Found</Text>
            <Text style={styles.emptySubtitle}>
              {(selectedDateFilter || selectedEventIds.length > 0 || selectedDivisionIds.length > 0 || selectedRoles.length > 0)
                ? 'Try adjusting your filters or check back later'
                : 'No activity logs available at the moment'}
            </Text>
          </View>
        }
        contentContainerStyle={activities.length === 0 ? styles.emptyList : styles.activityList}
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
  },
  filterScrollContent: {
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
  minimalFilterContainer: {
    backgroundColor: COLORS.background,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  filterRow: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.xs,
  },
  miniChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  miniChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  miniChipText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  miniChipTextActive: {
    color: COLORS.textWhite,
  },
  clearMiniButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.xs,
  },
  filterSection: {
    backgroundColor: COLORS.card,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  filterGroup: {
    marginBottom: SPACING.md,
  },
  filterLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  filterSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  filterSelectText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    flex: 1,
  },
  filterOptions: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginTop: SPACING.xs,
    maxHeight: 200,
  },
  filterOption: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  filterOptionActive: {
    backgroundColor: COLORS.primary + '20',
  },
  filterOptionText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  filterOptionTextActive: {
    color: COLORS.primary,
    fontFamily: FONTS.medium,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: SPACING.xs,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    backgroundColor: COLORS.danger + '15',
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  clearButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.danger,
  },
  activityList: {
    paddingVertical: SPACING.md,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  activityItem: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  activityContent: {
    flex: 1,
  },
  activityHeader: {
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
  activityBody: {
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
  activityText: {
    flex: 1,
    paddingTop: 8,
  },
  activityDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    lineHeight: 20,
  },
  userName: {
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  activityAction: {
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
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
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
  },
  footerLoaderText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  eventFilterContainer: {
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  eventFilterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventFilterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  eventFilterToggleText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    flex: 1,
  },
  clearEventFilter: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  clearEventFilterText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  eventFilterScrollContent: {
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  eventChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
    maxWidth: 200,
  },
  eventChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  eventChipText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  eventChipTextActive: {
    color: COLORS.textWhite,
  },
});

export default ActivityLogsScreen;
