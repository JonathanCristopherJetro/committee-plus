import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { presenceService } from '../../services/presenceService';

interface EventCardProps {
  eventId?: string; // Add for presence tracking
  eventName: string;
  category: string;
  progress: number;
  date: string;
  memberCount: number;
  taskCount: number;
  imageUrl?: string;
  onPress?: () => void;
  onRefresh?: () => void;
  onMore?: () => void;
  currentUserId?: string; // Add for presence tracking
}

export const EventCard: React.FC<EventCardProps> = ({
  eventId,
  eventName,
  category,
  progress,
  date,
  memberCount,
  taskCount,
  imageUrl,
  onPress,
  onRefresh,
  onMore,
  currentUserId,
}) => {
  const [onlineCount, setOnlineCount] = useState(0);

  // Join presence channel when component mounts and userId/eventId available
  useEffect(() => {
    if (eventId && currentUserId) {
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
  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* Header */}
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
          <Text style={styles.eventName} numberOfLines={1}>{eventName}</Text>
          <Text style={styles.category}>{category}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={onPress} style={styles.iconButton}>
            <Ionicons name="swap-horizontal-outline" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Section */}
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Progress</Text>
          <Text style={styles.progressValue}>{(progress || 0).toFixed(1)}%</Text>
        </View>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progress || 0}%` }]} />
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
          <Text style={styles.statText}>{memberCount}</Text>
        </View>
        <View style={styles.stat}>
          <View style={[styles.onlineIndicator, { backgroundColor: onlineCount > 0 ? COLORS.success : COLORS.textSecondary }]}>
            <View style={[styles.onlineDot, { backgroundColor: onlineCount > 0 ? COLORS.success : COLORS.textSecondary }]} />
          </View>
          <Text style={styles.statText}>{onlineCount} online</Text>
        </View>
        <View style={styles.stat}>
          <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.statText}>{taskCount} tasks</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 30,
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
    width: 48,
    height: 48,
    borderRadius: 24, // Fully rounded
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    overflow: 'hidden', // Ensure content doesn't spill out
  },
  eventImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: 32,
    height: 32,
    tintColor: COLORS.primary,
  },
  headerInfo: {
    flex: 1,
  },
  eventName: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: 2,
  },
  category: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  iconButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressSection: {
    marginBottom: SPACING.md,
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
    height: 6,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  statsSection: {
    flexDirection: 'row',
    gap: SPACING.lg,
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
