import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getUserTasks, getTodayTasks } from '../../services/dashboardService';

type SortOption = 'nearest' | 'farthest';

export const TasksScreen = () => {
  const navigation: any = useNavigation();
  const [allTasks, setAllTasks] = useState<any[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<any[]>([]);
  const [todayTasks, setTodayTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sortOption, setSortOption] = useState<SortOption>('nearest');
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [userEvents, setUserEvents] = useState<any[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadTasks();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTasks(); // Reload tasks when screen is focused
    }, [])
  );

  const loadTasks = async () => {
    try {
      setLoading(true);
      const [userTasks, todayTasksData] = await Promise.all([
        getUserTasks(),
        getTodayTasks()
      ]);

      setAllTasks(userTasks || []);
      setTodayTasks(todayTasksData || []);
      
      // Extract unique events
      const events = userTasks?.reduce((acc: any[], task: any) => {
        const eventId = task.event_id;
        const eventName = task.event_name;
        if (eventId && !acc.find((e: any) => e.id === eventId)) {
          acc.push({ id: eventId, name: eventName });
        }
        return acc;
      }, []) || [];
      setUserEvents(events);
      
      // Apply initial filter
      applySortAndFilter(userTasks || [], sortOption, selectedEvent);
    } catch (error) {
      console.error('Error loading tasks:', error);
      Alert.alert('Error', 'Failed to load tasks');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applySortAndFilter = (tasks: any[], sort: SortOption, eventFilter: string | null) => {
    let result = [...tasks];
    
    // Filter by event
    if (eventFilter) {
      result = result.filter(task => task.event_id === eventFilter);
    }
    
    // Sort by due date
    result.sort((a, b) => {
      if (!a.due_date && !b.due_date) return 0;
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      
      const dateA = new Date(a.due_date).getTime();
      const dateB = new Date(b.due_date).getTime();
      
      return sort === 'nearest' ? dateA - dateB : dateB - dateA;
    });
    
    setFilteredTasks(result);
  };

  const handleSortChange = (newSort: SortOption) => {
    setSortOption(newSort);
    applySortAndFilter(allTasks, newSort, selectedEvent);
  };

  const handleEventFilter = (eventId: string | null) => {
    setSelectedEvent(eventId);
    applySortAndFilter(allTasks, sortOption, eventId);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTasks();
  };

  const getStatusConfig = (status: string, priority?: string) => {
    const statusConfigs: Record<string, any> = {
      todo: { label: 'To Do', color: '#EF6C00', bgColor: '#FFF3E0' },
      in_progress: { label: 'Progress', color: '#1565C0', bgColor: '#E3F2FD' },
      review: { label: 'Review', color: '#6A1B9A', bgColor: '#F3E5F5' },
      done: { label: 'Done', color: '#2E7D32', bgColor: '#E8F5E9' },
      completed: { label: 'Done', color: '#2E7D32', bgColor: '#E8F5E9' },
      cancelled: { label: 'Cancelled', color: '#D32F2F', bgColor: '#FFEBEE' },
      pending: { label: 'Pending', color: '#EF6C00', bgColor: '#FFF3E0' },
    };

    const priorityConfigs: Record<string, any> = {
      low: { label: 'Low', color: '#2E7D32' },
      medium: { label: 'Medium', color: '#EF6C00' },
      high: { label: 'High', color: '#C62828' },
    };

    return {
      status: statusConfigs[status] || statusConfigs.pending,
      priority: priorityConfigs[priority || 'medium'] || priorityConfigs.medium,
    };
  };

  const renderTask = ({ item }: { item: any }) => {
    const config = getStatusConfig(item.status, item.priority);

    const isToday = item.due_date && (() => {
      const today = new Date();
      const taskDate = new Date(item.due_date);
      return today.toDateString() === taskDate.toDateString();
    })();

    return (
      <TouchableOpacity
        style={[styles.taskItem, isToday && styles.taskItemToday]}
        onPress={() => handleTaskPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.taskContent}>
          <View style={styles.taskHeader}>
            <Text style={styles.taskTitle}>{item.title}</Text>
            {item.task_type === 'milestone' && (
              <View style={styles.milestoneBadge}>
                <Ionicons name="flag" size={12} color={COLORS.primary} />
                <Text style={styles.milestoneBadgeText}>Milestone</Text>
              </View>
            )}
          </View>

          {item.description && (
            <Text style={styles.taskDescription} numberOfLines={2}>
              {item.description}
            </Text>
          )}

          <View style={styles.taskMeta}>
            <View style={styles.badgesRow}>
              <View style={[styles.statusBadge, { backgroundColor: config.status.bgColor }]}>
                <Ionicons name="ellipse" size={8} color={config.status.color} />
                <Text style={[styles.statusText, { color: config.status.color }]}>
                  {config.status.label}
                </Text>
              </View>

              <View style={[styles.priorityBadge, { backgroundColor: config.priority.color + '20' }]}>
                <Text style={[styles.priorityText, { color: config.priority.color }]}>
                  {config.priority.label}
                </Text>
              </View>
            </View>

            <View style={styles.taskInfo}>
              {item.due_date && (
                <View style={styles.dateContainer}>
                  <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.dateText}>
                    {new Date(item.due_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric'
                    })}
                  </Text>
                </View>
              )}
              <Text style={styles.eventName}>
                {item.event_name || item.milestone_title || 'Unknown Milestone'}
              </Text>
            </View>
          </View>
        </View>

        {isToday && (
          <View style={styles.todayIndicator}>
            <Text style={styles.todayText}>Today</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const handleTaskPress = (task: any) => {
    // Navigate to EventDetail or TaskDetail based on task type
    if (task.task_type === 'milestone') {
      // For milestone tasks, we might need to navigate to EventDetail with specific params
      // For now, just show an alert
      Alert.alert('Task Details', `${task.title}\n\n${task.description || 'No description'}`);
    } else if (task.event_id) {
      // Navigate to EventDetail to see the task
      navigation.navigate('EventDetail', {
        eventId: task.event_id,
        highlightTask: task.id
      });
    }
  };

  const renderTodayTasksSection = () => {
    if (todayTasks.length === 0) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Due Today ({todayTasks.length})</Text>
        {todayTasks.map((item) => (
          <View key={`today-${item.id}`}>
            {renderTask({ item })}
          </View>
        ))}
      </View>
    );
  };

  const renderAllTasksSection = () => {
    const tasksToShow = filteredTasks;
    
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All My Tasks ({tasksToShow.length})</Text>
          <TouchableOpacity
            onPress={() => setShowFilters(!showFilters)}
            style={styles.filterButton}
          >
            <Ionicons name="options-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Filters Panel */}
        {showFilters && (
          <View style={styles.filtersPanel}>
            {/* Sort Options */}
            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>Sort by Due Date</Text>
              <View style={styles.filterOptions}>
                <TouchableOpacity
                  style={[styles.filterChip, sortOption === 'nearest' && styles.filterChipActive]}
                  onPress={() => handleSortChange('nearest')}
                >
                  <Ionicons 
                    name="arrow-up" 
                    size={14} 
                    color={sortOption === 'nearest' ? COLORS.textWhite : COLORS.primary} 
                  />
                  <Text style={[
                    styles.filterChipText,
                    sortOption === 'nearest' && styles.filterChipTextActive
                  ]}>Nearest</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.filterChip, sortOption === 'farthest' && styles.filterChipActive]}
                  onPress={() => handleSortChange('farthest')}
                >
                  <Ionicons 
                    name="arrow-down" 
                    size={14} 
                    color={sortOption === 'farthest' ? COLORS.textWhite : COLORS.primary} 
                  />
                  <Text style={[
                    styles.filterChipText,
                    sortOption === 'farthest' && styles.filterChipTextActive
                  ]}>Farthest</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Event Filter */}
            {userEvents.length > 0 && (
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Filter by Event</Text>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterOptions}
                >
                  <TouchableOpacity
                    style={[styles.filterChip, selectedEvent === null && styles.filterChipActive]}
                    onPress={() => handleEventFilter(null)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedEvent === null && styles.filterChipTextActive
                    ]}>All Events</Text>
                  </TouchableOpacity>
                  
                  {userEvents.map((event) => (
                    <TouchableOpacity
                      key={event.id}
                      style={[styles.filterChip, selectedEvent === event.id && styles.filterChipActive]}
                      onPress={() => handleEventFilter(event.id)}
                    >
                      <Text 
                        style={[
                          styles.filterChipText,
                          selectedEvent === event.id && styles.filterChipTextActive
                        ]}
                        numberOfLines={1}
                      >
                        {event.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        )}

        {loading ? (
          <View style={styles.emptyState}>
            <Ionicons name="hourglass-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>Loading your tasks...</Text>
          </View>
        ) : tasksToShow.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>
              {selectedEvent ? 'No tasks in this event' : 'No tasks assigned to you'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {selectedEvent 
                ? 'Try selecting a different event or clear the filter'
                : 'Tasks that are assigned to you will appear here'}
            </Text>
          </View>
        ) : (
          tasksToShow.map((item) => (
            <View key={item.id}>
              {renderTask({ item })}
            </View>
          ))
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Tasks</Text>
        <TouchableOpacity
          onPress={onRefresh}
          style={styles.refreshButton}
          disabled={loading || refreshing}
        >
          <Ionicons
            name="refresh"
            size={24}
            color={refreshing ? COLORS.textSecondary : COLORS.primary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {renderTodayTasksSection()}
        {renderAllTasksSection()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',  // White background
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: '#FFFFFF',  // White background
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  refreshButton: {
    padding: SPACING.xs,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8F9FA',  // Light gray for content area
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 100,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  filterButton: {
    padding: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.primary + '10',
  },
  filtersPanel: {
    backgroundColor: COLORS.card,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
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
  filterOptions: {
    flexDirection: 'row',
    gap: SPACING.xs,
    flexWrap: 'wrap',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: '#F0F0F0',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  filterChipTextActive: {
    color: COLORS.textWhite,
  },
  taskList: {
    marginTop: SPACING.sm,
  },
  taskItem: {
    backgroundColor: COLORS.card,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
  },
  taskItemToday: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  taskContent: {
    flex: 1,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs,
  },
  taskTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    flex: 1,
    marginRight: SPACING.sm,
  },
  milestoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    gap: 4,
  },
  milestoneBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  taskDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: SPACING.sm,
  },
  taskMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
  },
  priorityBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  priorityText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
  },
  taskInfo: {
    alignItems: 'flex-end',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  dateText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  eventName: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    maxWidth: 120,
    textAlign: 'right',
  },
  todayIndicator: {
    position: 'absolute',
    top: -8,
    right: SPACING.sm,
    backgroundColor: COLORS.warning,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  todayText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 250,
    lineHeight: 18,
  },
  emptyText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  list: {
    flex: 1,
  },
});
