import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { EventCard, TodayTaskCard, ActivityLogCard, NotificationDrawer } from '../../components/specific';
import { supabase } from '../../services/supabase';
import { getEventsForDashboard } from '../../services/eventService';
import { getCurrentUserProfile } from '../../services/profileService';
import { getTodayTasks, getRecentActivityLogs, getPendingInvitationNotifications, getUserEvents, getActivityLogsWithFilter } from '../../services/dashboardService';
import * as notificationService from '../../services/notificationService';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../navigation/AppNavigator';
import { Alert } from 'react-native';


type NotificationType = 'task' | 'warning' | 'success' | 'info';

interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: NotificationType;
  read: boolean;
}

// Mock Data
const mockEvent: any = {
  id: 'mock-1',
  name: 'INSPACE 2026',
  description: 'Annual talkshow event for computer science students',
  status: 'in_progress',
  start_date: '2026-06-16T00:00:00.000Z',
  end_date: '2026-06-16T23:59:59.000Z',
  task_count: 50,
  completed_task_count: 3,
  member_count: 136,
  event_members: [],
  tasks: [],
  divisions: [],
};

const mockTodayTasks = {
  date: 31,
  month: 'Aug',
  taskCount: 2,
  agendaCount: 1,
  tasks: [
    { time: '10:00 AM', title: 'Rapat Divisi Humas' },
    { time: '14:00 AM', title: 'Koordinasi Sponsorship' },
  ],
};

const mockActivities = [
  { id: '1', timestamp: '10:34 AM', userName: 'Kelvin', activity: 'menyelesaikan tugas 2' },
  { id: '2', timestamp: '14:26 AM', userName: 'Ilham', activity: 'menyelesaikan tugas 3' },
  { id: '3', timestamp: '20:41 AM', userName: 'Anindya', activity: 'berkomentar "Color pall..' },
  { id: '4', timestamp: '21:32 AM', userName: 'Santoso', activity: 'menyelesaikan tugas 3' },
];

export const DashboardScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation: any = useNavigation();
  const [userName, setUserName] = useState<string>('User');
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notificationDrawerVisible, setNotificationDrawerVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [events, setEvents] = useState<any[]>([]);
  const [currentEventIndex, setCurrentEventIndex] = useState<number>(0);
  const [todayTasks, setTodayTasks] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>();
  const [userEvents, setUserEvents] = useState<any[]>([]);

  useEffect(() => {
    fetchUserProfile();
    loadDashboard();
    setupRealtimeSubscription();
    getCurrentUser();
  }, []);

  const getCurrentUser = async () => {
    try {
      const { data: session } = await supabase.auth.getSession();
      setCurrentUserId(session.session?.user?.id);
    } catch (error) {
      console.error('Error getting current user:', error);
    }
  };

  // Auto-reload dashboard when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      fetchUserProfile();
      loadDashboard();
    }, [])
  );

  // Setup real-time subscription for invitation updates
  const setupRealtimeSubscription = async () => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;

    // Subscribe to changes in event_editors table where user is the invitee
    const channel = supabase
      .channel('invitations-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_editors',
          filter: `user_id=eq.${user.user.id}`,
        },
        (payload) => {
          console.log('Invitation status changed:', payload);
          // Refresh notifications when invitations are updated
          loadDashboard();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const fetchUserProfile = async () => {
    try {
      setError(null);
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error(userError?.message || 'Failed to fetch user data');

      const profile = await getCurrentUserProfile();
      if (profile) {
        setUserName(profile.full_name || user.email?.split('@')[0] || 'User');
        setProfileImageUrl(profile.avatar_url || null);
      } else {
        const fallbackName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
        const fallbackPhoto = user.user_metadata?.photo_url || null;
        setUserName(fallbackName);
        setProfileImageUrl(fallbackPhoto);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const loadDashboard = async () => {
    try {
      // Get current user for fetching notifications
      const { data: { user } } = await supabase.auth.getUser();
      
      const [evs, tasks, activity, invitationNotifications, usrEvents, taskNotifications] = await Promise.all([
        getEventsForDashboard(),
        getTodayTasks(),
        getActivityLogsWithFilter(8, undefined, 'week'), // Get recent activities from past week
        getPendingInvitationNotifications(),
        getUserEvents(),
        user ? notificationService.getUserNotifications(user.id, 50) : Promise.resolve([]),
      ]);
      
      setEvents(evs || []);
      // Reset current event index if we have fewer events than current index
      if (currentEventIndex >= evs.length && evs.length > 0) {
        setCurrentEventIndex(0);
      }
      setTodayTasks(tasks || []);
      setLogs(activity || []);
      
      // Merge invitation notifications with task notifications
      const allNotifications = [
        ...(invitationNotifications || []),
        ...(taskNotifications || []).map((notif: any) => ({
          id: notif.id,
          title: notif.title,
          message: notif.message,
          timestamp: notif.created_at,
          type: (notif.type === 'task_assigned' ? 'task' : 'info') as NotificationType,
          read: notif.is_read,
          eventId: notif.event_id,
          taskId: notif.task_id,
          actionUrl: notif.action_url,
        })),
      ];
      
      // Sort by timestamp descending
      allNotifications.sort((a: any, b: any) => {
        const dateA = new Date(a.timestamp).getTime();
        const dateB = new Date(b.timestamp).getTime();
        return dateB - dateA;
      });
      
      setNotifications(allNotifications as any);
      setUserEvents(usrEvents || []);
    } catch (err) {
      console.error('loadDashboard error', err);
      // If notification loading fails, keep empty array
      setNotifications([]);
    }
  };

  // Handle changing to the next event in dashboard rotation
  const handleChangeEvent = () => {
    if (events.length > 1) {
      const nextIndex = (currentEventIndex + 1) % events.length;
      setCurrentEventIndex(nextIndex);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchUserProfile();
    await loadDashboard();
  };

  const handleSearch = () => {
    // Implement search logic here, for now just log the query
    console.log('Search query:', searchQuery);
  };

  const handleMarkAsRead = async (id: string) => {
    // Update local state immediately
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
    
    // Update in database (for non-invitation notifications)
    const notification = notifications.find(n => n.id === id) as any;
    if (notification && !notification.id.startsWith('invitation-')) {
      await notificationService.markAsRead(id);
    }
  };

  const handleNotificationPress = async (notificationId: string) => {
    const notification = notifications.find(n => n.id === notificationId) as any;
    
    if (!notification) return;
    
    // Mark as read first
    await handleMarkAsRead(notificationId);
    
    // Handle navigation based on notification type
    if (notification.id.startsWith('invitation-')) {
      // Invitation notification
      setNotificationDrawerVisible(false);
      navigation.navigate('InvitationDetail', {
        invitationId: notification.invitationId,
        eventId: notification.eventId,
      });
    } else if (notification.taskId && notification.eventId) {
      // Task notification - navigate to EventDetail with task focus
      setNotificationDrawerVisible(false);
      navigation.navigate('EventDetail', {
        eventId: notification.eventId,
        highlightTaskId: notification.taskId, // Pass task ID to highlight
      });
    } else {
      // Generic notification - just mark as read
      setNotificationDrawerVisible(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    // Update local state
    setNotifications(prev =>
      prev.map(notif => ({ ...notif, read: true }))
    );
    
    // Update in database
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await notificationService.markAllAsRead(user.id);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const renderProfileImage = () => {
    if (loading) {
      return <ActivityIndicator size="small" color={COLORS.textWhite} style={{ width: 50, height: 50 }} />;
    }
    if (profileImageUrl) {
      return <Image source={{ uri: profileImageUrl }} style={styles.profileImage} />;
    }
    // Placeholder with initials
    const initials = userName
      .split(' ')
      .map(namePart => namePart.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
    return (
      <View style={styles.profileImagePlaceholder}>
        <Text style={styles.profileImagePlaceholderText}>{initials}</Text>
      </View>
    );
  };

  const { isDark, palette } = useTheme();
  // Skeleton loading component that matches the exact spacing of loaded cards
  const SkeletonCard = ({ style }: { style?: any }) => (
    <View style={[styles.cardContainer, { backgroundColor: palette.bottomBar }, style]}>
      {/* Skeleton header */}
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.skeletonTitle} />
          <View style={styles.skeletonSubtitle} />
        </View>
        <View style={styles.skeletonButton} />
      </View>

      {/* Skeleton content */}
      <View style={styles.cardContent}>
        <View style={styles.skeletonTaskItem}>
          <View style={styles.skeletonTaskIndicator} />
          <View style={styles.skeletonTaskInfo}>
            <View style={styles.skeletonTaskTitle} />
            <View style={styles.skeletonTaskEvent} />
          </View>
          <View style={styles.skeletonTaskDate} />
        </View>

        <View style={styles.skeletonTaskItem}>
          <View style={styles.skeletonTaskIndicator} />
          <View style={styles.skeletonTaskInfo}>
            <View style={styles.skeletonTaskTitle} />
            <View style={styles.skeletonTaskEvent} />
          </View>
          <View style={styles.skeletonTaskDate} />
        </View>

        <View style={styles.skeletonTaskItem}>
          <View style={styles.skeletonTaskIndicator} />
          <View style={styles.skeletonTaskInfo}>
            <View style={styles.skeletonTaskTitle} />
            <View style={styles.skeletonTaskEvent} />
          </View>
          <View style={styles.skeletonTaskDate} />
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.backgroundSecondary }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={isDark ? palette.bottomBar : COLORS.primary} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: SPACING.md, backgroundColor: isDark ? palette.bottomBar : COLORS.primary }]}>
        {/* Profile Placeholder or Image */}
        {renderProfileImage()}

        {/* Greeting */}
        {error ? (
          <Text style={styles.errorText}>Error fetching name</Text>
        ) : (
          <View style={styles.greetingContainer}>
            <Text style={styles.userName}>
              {userName}
            </Text>
            <Text style={styles.greetingText}>
              Hi {userName.split(' ')[0]} welcome!
            </Text>
          </View>
        )}

        {/* Notification */}
        <TouchableOpacity
          style={styles.notificationButton}
          onPress={() => setNotificationDrawerVisible(true)}
        >
          <Ionicons name="notifications-outline" size={24} color={COLORS.textWhite} />
          {unreadCount > 0 && (
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Extra Blue Background below header */}
      <View style={[styles.extraBlueBackground, { backgroundColor: isDark ? palette.bottomBar : COLORS.primary }]} />

      {/* Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Scrollable Search */}
        <View style={styles.searchContainer}>
          <TextInput
            placeholder="Search Event"
            placeholderTextColor={COLORS.placeholder}
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity onPress={handleSearch} style={styles.searchButton}>
            <Ionicons name="search" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Event Cards area - consistent height whether loading or not */}
        {loading ? (
          /* During loading, show skeleton event card to maintain spacing */
          <View style={styles.eventCardWrapper}>
            <View style={styles.skeletonEventCard}>
              <View style={styles.skeletonEventImage} />
              <View style={styles.skeletonEventContent}>
                <View style={styles.skeletonEventTitle} />
                <View style={styles.skeletonEventSubtitle} />
                <View style={styles.skeletonEventFooter}>
                  <View style={styles.skeletonEventStats} />
                  <View style={styles.skeletonEventDate} />
                </View>
              </View>
            </View>
          </View>
        ) : (
          /* After loading, show actual event cards or empty state */
          <View style={styles.eventCardWrapper}>
            {events && events.length > 0 ? (
              [events[currentEventIndex]].map((event, index) => (
                <EventCard
                  key={event.id || index}
                  eventId={event.id}
                  eventName={event.name || 'Unnamed Event'}
                  category={event.status || 'planning'}
                  progress={event.task_count > 0
                    ? (event.completed_task_count / event.task_count) * 100
                    : 0}
                  date={event.end_date
                    ? new Date(event.end_date).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })
                    : 'No date'}
                  memberCount={event.member_count || 0}
                  taskCount={event.task_count || 0}
                  imageUrl={event.logo_image_url}
                  onPress={handleChangeEvent}
                  onRefresh={loadDashboard}
                  currentUserId={currentUserId}
                />
              ))
            ) : (
              <View style={styles.emptyEventSection}>
                <Ionicons name="calendar-outline" size={48} color={COLORS.textSecondary} />
                <Text style={styles.emptyEventTitle}>No Events Added Yet</Text>
                <Text style={styles.emptyEventSubtitle}>Create your first event to get started</Text>
              </View>
            )}
          </View>
        )}

        {/* Spacer untuk memberikan jarak yang konsisten */}
        <View style={{ height: SPACING.md }} />

        {/* Background Card */}
        <View style={[styles.backgroundCard, { marginTop: -120 }]}>
          {loading ? (
            // Loading skeleton that matches exact spacing of loaded cards
            <>
              {/* Skeleton My Task Card - exact same marginTop: 55 */}
              <SkeletonCard style={{ marginTop: 55 }} />

              {/* Skeleton Activity Log Card - no extra margin */}
              <SkeletonCard />

              <View style={{ height: 100 }} />
            </>
          ) : (
            <>
              {/* My Task Card */}
              <View style={[styles.cardContainer, { marginTop: 55, backgroundColor: palette.bottomBar }]}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.cardTitle}>My Task</Text>
                    <Text style={styles.cardSubtitle}>Kelola tugas Anda</Text>
                  </View>
                  <TouchableOpacity onPress={() => navigation.navigate('Tasks')}>
                    <Text style={styles.viewAllInCard}>View all</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.cardContent}>
                  {todayTasks && todayTasks.length > 0 ? (
                    <View style={styles.minimalTaskList}>
                      {todayTasks.slice(0, 3).map((task: any, index: number) => (
                        <TouchableOpacity
                          key={task.id}
                          style={styles.minimalTaskItem}
                          onPress={() => navigation.navigate('Tasks', { screen: 'TaskDetail', params: { taskId: task.id } })}
                        >
                          <View style={styles.taskIndicator}></View>
                          <View style={styles.taskInfo}>
                            <Text style={styles.taskTitle} numberOfLines={1}>
                              {task.title}
                            </Text>
                            {task.events?.name && (
                              <Text style={styles.taskEvent} numberOfLines={1}>
                                {task.events.name}
                              </Text>
                            )}
                          </View>
                          {task.due_date && (
                            <View style={[styles.priorityBadge, {
                              backgroundColor: new Date(task.due_date) < new Date() ? COLORS.danger + '20' : COLORS.primary + '20'
                            }]}>
                              <Text style={[styles.priorityText, {
                                color: new Date(task.due_date) < new Date() ? COLORS.danger : COLORS.primary
                              }]}>
                                {new Date(task.due_date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' })}
                              </Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      ))}
                      {todayTasks.length > 3 && (
                        <View style={styles.moreTasksIndicator}>
                          <Text style={styles.moreTasksText}>+{todayTasks.length - 3} tugas lainnya</Text>
                        </View>
                      )}
                    </View>
                  ) : (
                    <View style={styles.emptyState}>
                      <Ionicons name="checkmark-circle-outline" size={48} color={COLORS.textSecondary} />
                      <Text style={styles.emptyStateText}>Tidak ada tugas aktif</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Activity Log Card */}
              <View style={[styles.cardContainer, { backgroundColor: palette.bottomBar }]}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.cardTitle}>Log Activity</Text>
                    <Text style={styles.cardSubtitle}>Aktivitas terbaru tim</Text>
                  </View>
                  <TouchableOpacity onPress={() => navigation.navigate('ActivityLogs')}>
                    <Text style={styles.viewAllInCard}>View all</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.cardContent}>
                  {logs && logs.length > 0 ? (
                    <ActivityLogCard
                      userEvents={userEvents}
                      activities={logs.map((l: any) => {
                        const userName = l.profiles?.full_name || l.user_id;
                        const timestamp = l.created_at ? new Date(l.created_at).toLocaleTimeString('id-ID', {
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
                          case 'task_deleted':
                            activityDescription = 'telah menghapus tugas';
                            break;
                          case 'section_created':
                            activityDescription = 'telah menambahkan section baru';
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
                        } else if (l.details?.section_title) {
                          activityDescription += ` "${l.details.section_title}"`;
                        } else if (l.details?.milestone_title) {
                          activityDescription += ` "${l.details.milestone_title}"`;
                        } else if (l.details?.comment_text && l.details.comment_text.length > 20) {
                          activityDescription += ` "${l.details.comment_text.substring(0, 20)}..."`;
                        } else if (l.details?.comment_text) {
                          activityDescription += ` "${l.details.comment_text}"`;
                        }

                        return {
                          id: l.id,
                          timestamp: timestamp,
                          userName: userName,
                          userAvatar: l.profiles?.avatar_url,
                          activity: activityDescription,
                        };
                      })}
                    />
                  ) : (
                    <View style={styles.emptyState}>
                      <Ionicons name="time-outline" size={48} color={COLORS.textSecondary} />
                      <Text style={styles.emptyStateText}>Belum ada aktivitas</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={{ height: 100 }} />
            </>
          )}
        </View>
      </ScrollView>

      {/* Notification Drawer */}
      <NotificationDrawer
        visible={notificationDrawerVisible}
        onClose={() => setNotificationDrawerVisible(false)}
        notifications={notifications}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllAsRead}
        onPress={handleNotificationPress}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundSecondary, borderWidth: 0, borderColor: 'transparent' },
  notificationButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: COLORS.danger,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  notificationBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    lineHeight: 14,
  },
  header: {
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    borderBottomWidth: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    zIndex: 5
  },
  extraBlueBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 300,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    backgroundColor: COLORS.primary,
    zIndex: 0,
    
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.backgroundSecondary,
  },
  profileImagePlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImagePlaceholderText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
  },
  userName: { color: COLORS.textWhite, fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold },
  greetingContainer: { flex: 1, marginHorizontal: SPACING.md, alignItems: 'flex-start' },
  greetingText: { color: COLORS.textWhite, fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, marginTop: 2 },
  scroll: { flex: 1 },
  scrollContent: { paddingTop: 0, paddingBottom: 40 },
  backgroundCard: {
    backgroundColor: COLORS.cardbg,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    marginTop: 0,
    paddingTop: SPACING.xl + 24,
    paddingHorizontal: SPACING.md,
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 1,
  },
  eventCardWrapper: {
    marginHorizontal: SPACING.md,
    marginTop: 0,
    marginBottom: 0,
    zIndex: 10,
    elevation: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    marginVertical: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    zIndex: 10,
    marginTop: SPACING.md,
    width: '90%',
    alignSelf: 'center',
    paddingHorizontal: SPACING.md,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.backgroundSecondary,
  },
  searchButton: {
    paddingHorizontal: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: { color: COLORS.textWhite },
  emptyEventSection: {
    backgroundColor: COLORS.card,
    borderRadius: 30,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyEventTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  emptyEventSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  cardContainer: {
    backgroundColor: COLORS.card,
    borderRadius: 30,
    padding: SPACING.lg,
    marginTop: SPACING.lg,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  cardTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  cardSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  viewAllInCard: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  cardContent: {
    marginTop: SPACING.sm,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyStateText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  // Minimal task list styles
  minimalTaskList: {
    gap: SPACING.sm,
  },
  minimalTaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  taskIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: 2,
  },
  taskEvent: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  priorityBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  priorityText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
  },
  moreTasksIndicator: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  moreTasksText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  // Skeleton loading styles
  skeletonTitle: {
    height: FONT_SIZE.lg,
    width: 120,
    backgroundColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.xs,
  },
  skeletonSubtitle: {
    height: FONT_SIZE.sm,
    width: 100,
    backgroundColor: COLORS.borderLight,
    borderRadius: BORDER_RADIUS.sm,
  },
  skeletonButton: {
    height: FONT_SIZE.sm + 4,
    width: 60,
    backgroundColor: COLORS.borderLight,
    borderRadius: BORDER_RADIUS.sm,
  },
  skeletonTaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  skeletonTaskIndicator: {
    width: 8,
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
  },
  skeletonTaskInfo: {
    flex: 1,
  },
  skeletonTaskTitle: {
    height: FONT_SIZE.sm,
    width: '70%',
    backgroundColor: COLORS.border,
    borderRadius: BORDER_RADIUS.xs,
    marginBottom: 4,
  },
  skeletonTaskEvent: {
    height: FONT_SIZE.xs,
    width: '50%',
    backgroundColor: COLORS.borderLight,
    borderRadius: BORDER_RADIUS.xs,
  },
  skeletonTaskDate: {
    width: 60,
    height: FONT_SIZE.xs + 6,
    backgroundColor: COLORS.borderLight,
    borderRadius: BORDER_RADIUS.sm,
  },
  // Skeleton event card styles
  skeletonEventCard: {
    backgroundColor: COLORS.card,
    borderRadius: 30,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  skeletonEventImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  skeletonEventContent: {
    alignItems: 'center',
    flex: 1,
  },
  skeletonEventTitle: {
    height: FONT_SIZE.lg,
    width: 150,
    backgroundColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.sm,
  },
  skeletonEventSubtitle: {
    height: FONT_SIZE.sm,
    width: 120,
    backgroundColor: COLORS.borderLight,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.lg,
  },
  skeletonEventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  skeletonEventStats: {
    height: FONT_SIZE.sm,
    width: 80,
    backgroundColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
  },
  skeletonEventDate: {
    height: FONT_SIZE.sm,
    width: 70,
    backgroundColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
  },
});

export default DashboardScreen;
