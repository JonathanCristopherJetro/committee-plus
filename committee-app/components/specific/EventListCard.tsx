import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { SectionService } from '../../services';
import { getEventDashboardPreference, setEventDashboardPreference } from '../../services/dashboardPreferencesService';
import { presenceService } from '../../services/presenceService';

interface EventListCardProps {
  eventId: string;
  eventName: string;
  category: string;
  progress: number;
  date: string;
  memberCount: number;
  taskCount: number;
  completedTaskCount?: number;
  imageUrl?: string;
  onPress?: () => void;
  isActiveTab?: boolean; // Flag to show/hide dashboard toggle
  eventStatus?: string; // Full event status (planning, in_progress, completed, cancelled)
  initialToggleState?: boolean; // Initial state to prevent toggle animation
  onPreferenceChange?: (eventId: string, showOnDashboard: boolean) => void; // Callback to update parent preferences
  currentUserId?: string; // Current logged-in user ID for presence tracking
}

export const EventListCard: React.FC<EventListCardProps> = ({
  eventId,
  eventName,
  category,
  progress,
  date,
  memberCount,
  taskCount,
  completedTaskCount = 0,
  imageUrl,
  onPress,
  isActiveTab = false,
  eventStatus,
  onPreferenceChange,
  initialToggleState = true,
  currentUserId,
}) => {
  const [milestoneData, setMilestoneData] = useState<{ total: number; completed: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showOnDashboard, setShowOnDashboard] = useState(initialToggleState);
  const [onlineCount, setOnlineCount] = useState(0);

  // Format progress percentage
  const progressPercentage = (progress || 0).toFixed(1);
  
  // Calculate task progress
  const taskProgress = taskCount > 0 
    ? ((completedTaskCount / taskCount) * 100).toFixed(1) 
    : '0.0';

  // Load dashboard preference when component mounts (for all events)
  useEffect(() => {
    const loadDashboardPreference = async () => {
      try {
        const preference = await getEventDashboardPreference(eventId);
        if (preference) {
          setShowOnDashboard(preference.show_on_dashboard);
        } else {
          // If no preference exists, default is true (show on dashboard)
          setShowOnDashboard(true);
        }
      } catch (err) {
        console.error('Error loading dashboard preference:', err);
        // Default to showing on dashboard on error
        setShowOnDashboard(true);
      }
    };

    loadDashboardPreference();
  }, [eventId]);

  // Load detailed event data including milestones
  useEffect(() => {
    const loadEventData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Get event sections to calculate milestone data
        const sectionsResponse = await SectionService.getEventSections(eventId);

        // Filter milestone sections
        const milestoneSections = sectionsResponse.sections.filter(
          section => section.type === 'milestone'
        );

        // Count total and completed milestones
        let totalMilestones = 0;
        let completedMilestones = 0;

        milestoneSections.forEach(section => {
          if ('items' in section && Array.isArray(section.items)) {
            totalMilestones += section.items.length;
            completedMilestones += section.items.filter(
              (item: any) => item.status === 'completed'
            ).length;
          }
        });

        setMilestoneData({
          total: totalMilestones,
          completed: completedMilestones
        });
      } catch (err) {
        console.error('Error loading event data:', err);
        setError('Failed to load event details');
      } finally {
        setLoading(false);
      }
    };

    loadEventData();
  }, [eventId]);

  // Handle toggle dashboard preference
  // Join presence channel when component mounts and userId is available
  useEffect(() => {
    if (currentUserId) {
      // Join presence for this event
      presenceService.joinEventPresence(eventId, currentUserId, (count) => {
        setOnlineCount(count);
      }).catch((error) => {
        console.error('Error joining presence:', error);
      });

      // Cleanup when component unmounts
      return () => {
        presenceService.leaveEventPresence(eventId).catch((error) => {
          console.error('Error leaving presence:', error);
        });
      };
    }
  }, [eventId, currentUserId]);

  const handleToggleDashboardPreference = async (value: boolean) => {
    // Immediate visual feedback - update UI first
    setShowOnDashboard(value);

    // Notify parent component of preference change for instant filtering
    onPreferenceChange?.(eventId, value);

    try {
      // Save preference to database in background
      await setEventDashboardPreference(eventId, value);
    } catch (err) {
      console.error('Error updating dashboard preference:', err);
      // Revert only if save failed
      setShowOnDashboard(!value);
      // Also revert parent state
      onPreferenceChange?.(eventId, !value);
    }
  };

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* Header with Event Image */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.eventImage}
              resizeMode="cover"
            />
          ) : (
            <Image
              source={require('../../assets/images/logo-committee+.png')}
              style={styles.placeholderImage}
              resizeMode="contain"
            />
          )}
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.eventName} numberOfLines={2}>{eventName}</Text>
          <Text style={styles.category}>{category}</Text>
        </View>
      </View>

      {/* Progress Overview */}
      <View style={styles.progressOverview}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Overall Progress</Text>
          <Text style={styles.progressValue}>{progressPercentage}%</Text>
        </View>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progress || 0}%` }]} />
        </View>
      </View>

      {/* Detailed Progress Sections */}
      <View style={styles.detailsContainer}>
        {/* Task Progress */}
        <View style={styles.detailSection}>
          <View style={styles.detailHeader}>
            <Ionicons name="checkbox-outline" size={18} color={COLORS.primary} />
            <Text style={styles.detailTitle}>Tasks</Text>
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.detailCount}>
              {completedTaskCount}/{taskCount}
            </Text>
            <View style={styles.detailProgressBarContainer}>
              <View 
                style={[styles.detailProgressBar, { width: `${parseFloat(taskProgress)}%` }]} 
              />
            </View>
            <Text style={styles.detailPercentage}>{taskProgress}%</Text>
          </View>
        </View>

        {/* Milestone Progress */}
        <View style={styles.detailSection}>
          <View style={styles.detailHeader}>
            <Ionicons name="flag-outline" size={18} color={COLORS.primary} />
            <Text style={styles.detailTitle}>Milestones</Text>
          </View>
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={styles.loader} />
          ) : error ? (
            <Text style={styles.errorText}>Failed to load</Text>
          ) : milestoneData ? (
            <View style={styles.detailContent}>
              <Text style={styles.detailCount}>
                {milestoneData.completed}/{milestoneData.total}
              </Text>
              <View style={styles.detailProgressBarContainer}>
                <View 
                  style={[
                    styles.detailProgressBar, 
                    { 
                      width: milestoneData.total > 0 
                        ? `${(milestoneData.completed / milestoneData.total) * 100}%` 
                        : '0%' 
                    }
                  ]} 
                />
              </View>
              <Text style={styles.detailPercentage}>
                {milestoneData.total > 0 
                  ? ((milestoneData.completed / milestoneData.total) * 100).toFixed(1) 
                  : '0.0'}%
              </Text>
            </View>
          ) : (
            <Text style={styles.noDataText}>No data</Text>
          )}
        </View>
      </View>

      {/* Stats Section */}
      <View style={styles.statsSection}>
        <View style={styles.stat}>
          <Ionicons name="calendar-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.statText}>{date}</Text>
        </View>
        <View style={styles.stat}>
          <Ionicons name="people-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.statText}>{memberCount} members</Text>
        </View>
        <View style={styles.stat}>
          <View style={[styles.onlineIndicator, { backgroundColor: onlineCount > 0 ? COLORS.success : COLORS.textSecondary }]}>
            <View style={[styles.onlineDot, { backgroundColor: onlineCount > 0 ? COLORS.success : COLORS.textSecondary }]} />
          </View>
          <Text style={styles.statText}>{onlineCount} online</Text>
        </View>
      </View>

      {/* Dashboard Toggle Section - Show for all tabs */}
      {true && (
        <View style={styles.dashboardToggleSection}>
          <View style={styles.dashboardToggleContent}>
            <View style={styles.dashboardToggleInfo}>
              <Ionicons name="home-outline" size={18} color={COLORS.primary} />
              <Text style={styles.dashboardToggleText}>Active .</Text>
            </View>
            <Switch
              value={showOnDashboard}
              onValueChange={handleToggleDashboardPreference}
              trackColor={{ false: COLORS.backgroundSecondary, true: COLORS.primary + '60' }}
              thumbColor={showOnDashboard ? COLORS.primary : COLORS.textSecondary}
              ios_backgroundColor={COLORS.backgroundSecondary}
            />
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30, // Fully rounded (half of 60)
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    overflow: 'hidden',
  },
  eventImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: 36,
    height: 36,
    tintColor: COLORS.primary,
  },
  headerInfo: {
    flex: 1,
  },
  eventName: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: 2,
  },
  category: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  progressOverview: {
    marginBottom: SPACING.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  progressLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  progressValue: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  detailsContainer: {
    marginBottom: SPACING.lg,
  },
  detailSection: {
    marginBottom: SPACING.md,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  detailTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginLeft: SPACING.xs,
  },
  detailContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailCount: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    minWidth: 50,
  },
  detailProgressBarContainer: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: SPACING.sm,
  },
  detailProgressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  detailPercentage: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    minWidth: 40,
    textAlign: 'right',
  },
  loader: {
    paddingVertical: SPACING.xs,
  },
  errorText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.danger,
    paddingVertical: SPACING.xs,
  },
  noDataText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    paddingVertical: SPACING.xs,
  },
  statsSection: {
    flexDirection: 'row',
    gap: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  statText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  dashboardToggleSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: SPACING.md,
    marginTop: SPACING.md,
  },
  dashboardToggleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dashboardToggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dashboardToggleText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginLeft: SPACING.sm,
  },
  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
