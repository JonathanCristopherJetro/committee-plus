import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';

interface TeamMemberCardProps {
  member: {
    id: string;
    role: 'chair' | 'division_head' | 'staff';
    division_id?: string;
    user?: {
      id: string;
      email: string;
      raw_user_meta_data?: any;
    };
    event_divisions?: { name: string; description: string } | { name: string; description: string };
  };
  isChair: boolean;
}

export const TeamMemberCard: React.FC<TeamMemberCardProps> = ({ member, isChair }) => {
  const getRoleColor = (role: 'chair' | 'division_head' | 'staff') => {
    switch (role) {
      case 'chair': return COLORS.primary;
      case 'division_head': return COLORS.warning;
      case 'staff': return COLORS.success;
      default: return COLORS.textSecondary;
    }
  };

  const getRoleDisplay = (role: 'chair' | 'division_head' | 'staff') => {
    switch (role) {
      case 'chair': return 'Chairman';
      case 'division_head': return 'Division Head';
      case 'staff': return 'Staff';
      default: return role;
    }
  };

  const getDisplayName = () => {
    // Try to get display name from user metadata, fallback to email prefix
    if (member.user?.raw_user_meta_data?.full_name) {
      return member.user.raw_user_meta_data.full_name;
    }
    if (member.user?.email) {
      return member.user.email.split('@')[0];
    }
    return 'Unknown User';
  };

  const getDivisionName = () => {
    if (member.event_divisions) {
      return (member.event_divisions as any).name || 'No Division';
    }
    return 'No Division';
  };

  return (
    <View style={styles.container}>
      {/* Member Avatar and Basic Info */}
      <View style={styles.memberHeader}>
        <View style={styles.avatarContainer}>
          {member.user?.raw_user_meta_data?.avatar_url ? (
            <Image source={{ uri: member.user.raw_user_meta_data.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatar}>
              <Ionicons name="person-circle" size={32} color={getRoleColor(member.role)} />
            </View>
          )}
        </View>

        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>{getDisplayName()}</Text>
          <View style={styles.badgeContainer}>
            <View style={[styles.roleBadge, { backgroundColor: getRoleColor(member.role) }]}>
              <Text style={styles.roleBadgeText}>{getRoleDisplay(member.role)}</Text>
            </View>
            <View style={styles.divisionBadge}>
              <Ionicons name="business" size={12} color={COLORS.primary} />
              <Text style={styles.divisionBadgeText}>{getDivisionName()}</Text>
            </View>
          </View>
        </View>

        {/* Only show actions for chair - future use for member management */}
        {isChair && member.role !== 'chair' && (
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="ellipsis-vertical" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatarContainer: {
    marginRight: SPACING.md,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  memberInfo: {
    flex: 1,
  },

  memberName: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },

  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },

  roleBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs / 2,
    borderRadius: BORDER_RADIUS.sm,
  },

  roleBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },

  divisionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs / 2,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
  },

  divisionBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },

  actionButton: {
    padding: SPACING.xs,
  },
});

export default TeamMemberCard;
