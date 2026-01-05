import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { DateFilterModal } from './DateFilterModal';

interface ActivityItem {
  id: string;
  timestamp: string;
  userName: string;
  userAvatar?: string;
  activity: string;
}

interface EventOption {
  id: string;
  name: string;
}

interface ActivityLogCardProps {
  activities: ActivityItem[];
  userEvents?: EventOption[];
}

export const ActivityLogCard: React.FC<ActivityLogCardProps> = ({ activities, userEvents = [] }) => {
  const [selectedFilters, setSelectedFilters] = useState<string[]>(['Today']);
  const [showFilterModal, setShowFilterModal] = useState(false);

  const toggleFilter = (filter: string) => {
    setSelectedFilters(prev => 
      prev.includes(filter) 
        ? prev.filter(f => f !== filter)
        : [...prev, filter]
    );
  };

  const removeFilter = (filter: string) => {
    setSelectedFilters(prev => prev.filter(f => f !== filter));
  };

  const handleApplyFilter = (filters: string[]) => {
    setSelectedFilters(filters);
  };

  const openFilterModal = () => {
    setShowFilterModal(true);
  };

  const closeFilterModal = () => {
    setShowFilterModal(false);
  };

  return (
    <View style={styles.card}>
      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          {selectedFilters.map((filter, index) => (
            <View key={index} style={styles.filterChip}>
              <Text style={styles.filterChipText}>{filter}</Text>
              <TouchableOpacity onPress={() => removeFilter(filter)} style={styles.filterRemove}>
                <Ionicons name="close" size={14} color={COLORS.text} />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.filterButton} onPress={openFilterModal}>
            <Ionicons name="options-outline" size={18} color={COLORS.text} />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Activity Timeline */}
      <View style={styles.timeline}>
        {activities.map((activity, index) => (
          <View key={activity.id} style={styles.activityItem}>
            {/* Timeline Line */}
            <View style={styles.timelineColumn}>
              <View style={styles.timelineDot} />
              {index < activities.length - 1 && <View style={styles.timelineLine} />}
            </View>

            {/* Activity Content */}
            <View style={styles.activityContent}>
              <View style={styles.activityHeader}>
                <Text style={styles.timestamp}>{activity.timestamp}</Text>
              </View>
              <View style={styles.activityBody}>
                <View style={styles.avatarContainer}>
                  {activity.userAvatar ? (
                    <Image source={{ uri: activity.userAvatar }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>
                        {activity.userName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.activityText}>
                  <Text style={styles.activityDescription}>
                    <Text style={styles.userName}>{activity.userName}</Text>
                    {' '}
                    <Text style={styles.activityAction}>{activity.activity}</Text>
                  </Text>
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Date Filter Modal */}
      <DateFilterModal
        visible={showFilterModal}
        onClose={closeFilterModal}
        selectedFilters={selectedFilters}
        onApplyFilter={handleApplyFilter}
        userEvents={userEvents}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 30,
    padding: SPACING.md,
    width: '100%',
    alignSelf: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  filterContainer: {
    marginBottom: SPACING.md,
  },
  filterScrollContent: {
    flexDirection: 'row',
    gap: SPACING.xs,
    paddingRight: SPACING.md,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    gap: SPACING.xs,
  },
  filterChipText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  filterRemove: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.full,
  },
  timeline: {
    paddingLeft: SPACING.xs,
  },
  activityItem: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  timelineColumn: {
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginTop: 6,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.border,
    marginTop: 4,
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
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: FONT_SIZE.sm,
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
});
