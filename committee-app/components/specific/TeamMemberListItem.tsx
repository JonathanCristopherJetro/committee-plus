import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';

interface TeamMemberListItemProps {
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
  onPress: () => void;
}

export const TeamMemberListItem: React.FC<TeamMemberListItemProps> = ({ member, onPress }) => {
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

  // Check if member has admin role but no division assignment
  const isAdminWithoutDivision = (member as any).actual_role === 'admin' && !member.division_id;
  
  // Determine subtitle text - show role and division clearly
  const getSubtitleText = () => {
    if (isAdminWithoutDivision) {
      return 'Chairman • Not assigned to division';
    }

    if (member.event_divisions && typeof member.event_divisions === 'object') {
      return `${getRoleDisplay(member.role)} • ${member.event_divisions.name}`;
    }

    // Show role even if no division assigned
    return getRoleDisplay(member.role);
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      {/* Member Avatar and Basic Info */}
      <View style={styles.avatarContainer}>
        {member.user?.raw_user_meta_data?.avatar_url ? (
          <Image
            source={{ uri: member.user.raw_user_meta_data.avatar_url }}
            style={styles.avatar}
          />
        ) : (
          <View style={styles.avatar}>
            <Ionicons name="person-circle" size={32} color={getRoleColor(member.role)} />
          </View>
        )}
      </View>

      <View style={styles.memberInfo}>
        <View style={styles.memberTextContainer}>
          <Text style={styles.memberName} numberOfLines={1}>
            {getDisplayName()}
          </Text>
          <View style={styles.roleContainer}>
            <Text 
              style={[
                styles.memberRole, 
                isAdminWithoutDivision && { color: COLORS.warning }
              ]} 
              numberOfLines={1}
            >
              {getSubtitleText()}
            </Text>
            {isAdminWithoutDivision && (
              <View style={styles.warningBadge}>
                <Ionicons name="alert-circle" size={12} color={COLORS.warning} />
              </View>
            )}
          </View>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.textWhite,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    marginBottom: 1,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  avatarContainer: {
    marginRight: SPACING.md,
  },

  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  memberInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },

  memberTextContainer: {
    flex: 1,
  },

  memberName: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    flex: 1,
  },

  memberRole: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },

  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },

  warningBadge: {
    marginLeft: SPACING.xs,
  },

  roleBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },

  roleBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
});

export default TeamMemberListItem;
