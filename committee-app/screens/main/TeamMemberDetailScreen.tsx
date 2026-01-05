import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { 
  createDivisionChatRoom, 
  updateDivisionChatRoomHead,
  addChairmanToAllDivisionChatRooms,
  getOrCreateDirectMessage 
} from '../../services/chatService';
import permissionsModule from '../../utils/permissions';
const removeMember = permissionsModule.removeMember;

interface TeamMemberDetailScreenProps {
  navigation: any;
  route: {
    params: {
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
        invited_at: string;
      };
      isChair: boolean;
      eventId: string; // Changed from onChangeRole function
      divisions?: Array<{
        id: string;
        name: string;
        description: string;
      }>;
      // Optional parameters for updates from navigation
      memberUpdated?: boolean;
      updatedRole?: 'chair' | 'division_head' | 'staff';
      updatedDivision?: string;
    };
  };
}

export const TeamMemberDetailScreen: React.FC<TeamMemberDetailScreenProps> = ({ navigation, route }) => {
  const { member: initialMember, isChair, eventId, divisions } = route.params;
  
  // Transform 'member' role to 'staff' for consistency
  const transformedInitialMember = {
    ...initialMember,
    role: initialMember.role === 'member' as any ? 'staff' : initialMember.role
  };
  
  const [member, setMember] = useState(transformedInitialMember);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Get current user ID
  useFocusEffect(
    useCallback(() => {
      const getCurrentUser = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setCurrentUserId(user.id);
        }
      };
      getCurrentUser();
    }, [])
  );

  useFocusEffect(
    useCallback(() => {
      // Refresh member data when screen gains focus (back navigation)
      fetchUpdatedMemberData();

      // Check if member was updated (from DivisionSelectionScreen navigation params)
      const { memberUpdated, updatedRole, updatedDivision } = route.params || {};
      if (memberUpdated) {
        // Immediately update local state based on navigation parameters
        setMember(prevMember => ({
          ...prevMember,
          role: updatedRole || prevMember.role,
          division_id: updatedDivision || prevMember.division_id,
        }));

        // Clear the update flag from route params to avoid re-processing
        navigation.setParams({
          memberUpdated: undefined,
          updatedRole: undefined,
          updatedDivision: undefined,
        });
      }
    }, [route.params])
  );

  const fetchUpdatedMemberData = async () => {
    try {
      const { data: updatedMember, error } = await supabase
        .from('event_members')
        .select(`
          id,
          role,
          division_id,
          joined_at,
          user_id,
          divisions(id, name, description)
        `)
        .eq('id', member.id)
        .single();

      if (error) {
        console.error('Error fetching updated member data:', error);
        return;
      }

      if (updatedMember) {
        // Build member object with updated data
        // Transform 'member' role to 'staff' for consistency
        const transformedRole = updatedMember.role === 'member' ? 'staff' : updatedMember.role;
        
        const updatedMemberWithUser = {
          ...updatedMember,
          role: transformedRole,
          user_id: updatedMember.user_id,
          // Use existing user data since it's not in the query
          user: member.user,
          event_divisions: updatedMember.divisions as any,
          invited_at: updatedMember.joined_at
        };
        setMember(updatedMemberWithUser);
      }
    } catch (error) {
      console.error('Error fetching updated member data:', error);
    }
  };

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
      default: 
        // Handle 'member' as 'Staff'
        if (role === 'member' as any) return 'Staff';
        return role;
    }
  };

  const getDisplayName = () => {
    if (member.user?.raw_user_meta_data?.full_name) {
      return member.user.raw_user_meta_data.full_name;
    }
    if (member.user?.email) {
      return member.user.email;
    }
    return 'Unknown User';
  };

  const getDivisionName = () => {
    if (member.event_divisions) {
      return (member.event_divisions as any).name || 'No Division';
    }
    return 'No Division';
  };

  const handleSendMessage = async () => {
    if (!member.user?.id) {
      Alert.alert('Error', 'Cannot send message to this user');
      return;
    }

    try {
      setSendingMessage(true);
      console.log('💬 [Send Message] Starting DM with user:', member.user.id);

      const userName = member.user.raw_user_meta_data?.full_name || 'User';
      const result = await getOrCreateDirectMessage(member.user.id, userName);

      if (result) {
        console.log('✅ [Send Message] Navigating to chat room:', result.roomId);
        navigation.navigate('ChatRoom' as never, {
          roomId: result.roomId,
          roomName: result.roomName,
        } as never);
      } else {
        Alert.alert('Error', 'Failed to create or open chat');
      }
    } catch (error) {
      console.error('❌ [Send Message] Error:', error);
      Alert.alert('Error', 'Failed to open direct message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleChangeRole = async (newRole: string, divisionId?: string) => {
    try {
      const updateData: any = { role: newRole };

      // For chairman role, no division is required (leadership position)
      // For division_head, always require division selection
      if (newRole === 'division_head' && !divisionId) {
        // Always navigate to division selection for division_head role
        navigation.navigate('DivisionSelection', {
          divisions,
          memberId: member.id,
          eventId,
          selectedRole: newRole,
        });
        return;
      }

      // Chairman can be assigned without requiring division
      if (newRole === 'chair' || divisionId || member.division_id) {
        // If division provided, include it in update
        if (divisionId) {
          updateData.division_id = divisionId;
        }
        // For chairman, if no division provided and member doesn't have one, that's OK
      } else if (newRole !== 'chair') {
        // For staff, if no division exists, require division selection
        navigation.navigate('DivisionSelection', {
          divisions,
          memberId: member.id,
          eventId,
          selectedRole: newRole,
        });
        return;
      }

      console.log('🔄 [ROLE CHANGE] Updating member role to:', newRole, 'division:', divisionId);

      const { data: updatedData, error } = await supabase
        .from('event_members')
        .update(updateData)
        .eq('id', member.id)
        .select('id, role, division_id')
        .single();

      if (error) throw error;

      console.log('✅ [ROLE CHANGE] Database update successful:', updatedData);

      // Create division chat room if promoted to division_head
      if (newRole === 'division_head' && divisionId) {
        const division = divisions?.find(d => d.id === divisionId);
        if (division && member.user?.id) {
          console.log('🚀 Creating division chat room for:', division.name);
          await createDivisionChatRoom(
            divisionId,
            division.name,
            eventId,
            member.user.id
          );
        }
      }

      // Add chairman to all division chat rooms if promoted to chair
      if (newRole === 'chair' && member.user?.id) {
        console.log('👑 Adding chairman to all division chat rooms');
        await addChairmanToAllDivisionChatRooms(eventId, member.user.id);
      }

      // Update local state immediately for immediate UI feedback
      setMember(prevMember => ({
        ...prevMember,
        role: newRole as 'chair' | 'division_head' | 'staff',
        ...(divisionId && { division_id: divisionId })
      }));

      Alert.alert('Success', `Member role updated to ${newRole}`, [
        { text: 'OK', onPress: () => {
          // Navigate back with refresh parameter to trigger parent refresh
          navigation.navigate('EventDetail', {
            eventId: eventId,
            refresh: Date.now(), // Add timestamp to force refresh
          });
        }}
      ]);
    } catch (error) {
      console.error('Error updating member role:', error);
      Alert.alert('Error', 'Failed to update member role');
    }
  };

  // Remove handleDivisionHeadRole, use handleChangeRole instead

  const handlePromoteToChair = () => {
    // Show confirmation alert
    Alert.alert(
      'Promote to Chairman',
      'This will give the member full control over the event. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Promote',
          style: 'destructive',
          onPress: () => handleChangeRole('chair')
        }
      ]
    );
  };

  const handleRemoveMember = () => {
    Alert.alert(
      'Remove Member',
      `Are you sure you want to remove ${getDisplayName()} from this event? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await removeMember(member.id, eventId);
              if (result.success) {
                Alert.alert('Success', 'Member removed successfully', [
                  { text: 'OK', onPress: () => navigation.goBack() }
                ]);
              } else {
                Alert.alert('Error', result.message);
              }
            } catch (error) {
              console.error('Error removing member:', error);
              Alert.alert('Error', 'Failed to remove member');
            }
          }
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Member Details</Text>
      </View>

      {/* Member Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatarContainer}>
          {member.user?.raw_user_meta_data?.avatar_url ? (
            <Image
              source={{ uri: member.user.raw_user_meta_data.avatar_url }}
              style={styles.avatarImage}
            />
          ) : (
            <LinearGradient
              colors={[getRoleColor(member.role), getRoleColor(member.role) + 'CC']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatarGradient}
            >
              <Text style={styles.avatarInitial}>
                {getDisplayName().charAt(0).toUpperCase()}
              </Text>
            </LinearGradient>
          )}
        </View>

        <Text style={styles.displayName}>{getDisplayName()}</Text>
        
        <View style={styles.badgesContainer}>
          <View style={[styles.roleBadge, { backgroundColor: getRoleColor(member.role) }]}>
            <Text style={styles.roleBadgeText}>
              {getRoleDisplay(member.role)}
            </Text>
          </View>
          
          {member.division_id && (
            <View style={styles.divisionBadge}>
              <Ionicons name="business" size={14} color={COLORS.primary} />
              <Text style={styles.divisionBadgeText} numberOfLines={1} ellipsizeMode="tail">
                {getDivisionName()}
              </Text>
            </View>
          )}
        </View>

        {/* Send Message Button - Only show if not viewing own profile */}
        {currentUserId && member.user?.id && currentUserId !== member.user.id && (
          <TouchableOpacity 
            style={styles.sendMessageButton}
            onPress={handleSendMessage}
            disabled={sendingMessage}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={[COLORS.primary, '#6366F1']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.sendMessageGradient}
            >
              {sendingMessage ? (
                <>
                  <ActivityIndicator size="small" color={COLORS.textWhite} style={{ marginRight: 8 }} />
                  <Text style={styles.sendMessageText}>Opening chat...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="chatbubble-ellipses" size={20} color={COLORS.textWhite} />
                  <Text style={styles.sendMessageText}>Send Message</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}

        <View style={styles.detailRow}>
          <Ionicons name="time" size={20} color={COLORS.textSecondary} />
          <Text style={styles.detailText}>
            Joined {new Date(member.invited_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            })}
          </Text>
        </View>
      </View>

      {/* Role Change Section - Only for Chairman to manage member roles */}
      {isChair && (
        <View style={styles.roleSection}>
          <Text style={styles.sectionTitle}>Manage Member Role & Division</Text>

          {/* SHOW CURRENT ROLE & DIVISION */}
          <View style={styles.currentRoleDivisionCard}>
            <View style={styles.currentAssignmentRow}>
              <View style={styles.currentAssignmentLabel}>
                <Ionicons name="person-circle" size={16} color={getRoleColor(member.role)} />
                <Text style={styles.currentAssignmentLabelText}>Current Role:</Text>
              </View>
              <Text style={[styles.currentAssignmentValue, { color: getRoleColor(member.role) }]}>
                {getRoleDisplay(member.role)}
              </Text>
            </View>

            <View style={styles.currentAssignmentRow}>
              <View style={styles.currentAssignmentLabel}>
                <Ionicons name="business" size={16} color={COLORS.primary} />
                <Text style={styles.currentAssignmentLabelText}>Current Division:</Text>
              </View>
              <Text 
                style={[styles.currentAssignmentValue, { color: COLORS.primary }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {member.division_id ? getDivisionName() : 'Not Assigned'}
              </Text>
            </View>
          </View>

          {/* CHANGE DIVISION BUTTON */}
          <TouchableOpacity
            style={[styles.roleButton, styles.changeDivisionButton]}
            onPress={() => navigation.navigate('DivisionSelection', {
              divisions,
              memberId: member.id,
              eventId,
              // Don't pass selectedRole to indicate just changing division
              selectedRole: undefined,
            })}
          >
            <Ionicons name="business" size={20} color={COLORS.primary} />
            <Text style={[styles.roleButtonText, { color: COLORS.primary }]}>
              {member.division_id ? 'Change Division' : 'Assign Division'}
            </Text>
          </TouchableOpacity>

          {/* CHANGE ROLE BUTTONS */}
          <Text style={styles.subSectionTitle}>Change Role</Text>

          <View style={styles.roleButtonsContainer}>
            {/* STAFF ROLE BUTTON */}
            <TouchableOpacity
              style={[styles.roleButton, styles.roleButtonStaff]}
              onPress={() => handleChangeRole('staff')}
            >
              <Ionicons name="people" size={20} color={COLORS.success} />
              <Text style={[styles.roleButtonText, { color: COLORS.success }]}>Staff</Text>
            </TouchableOpacity>

            {/* DIVISION HEAD ROLE BUTTON */}
            <TouchableOpacity
              style={[styles.roleButton, styles.roleButtonDivisionHead]}
              onPress={() => handleChangeRole('division_head')}
            >
              <Ionicons name="briefcase" size={20} color={COLORS.warning} />
              <Text style={[styles.roleButtonText, { color: COLORS.warning }]}>Division Head</Text>
            </TouchableOpacity>

            {/* CHAIRMAN ROLE BUTTON - Multiple Chairmen Allowed */}
            <TouchableOpacity
              style={[styles.roleButton, styles.roleButtonChair]}
              onPress={handlePromoteToChair}
            >
              <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
              <Text style={[styles.roleButtonText, { color: COLORS.primary }]}>Chairman</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Remove Member Section - Only for Chairs, not for themselves or event owner */}
      {isChair && member.role !== 'chair' && (
        <View style={styles.removeSection}>
          <TouchableOpacity
            style={styles.removeButton}
            onPress={handleRemoveMember}
          >
            <Ionicons name="person-remove" size={20} color={COLORS.danger} />
            <Text style={styles.removeButtonText}>Remove from Event</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  contentContainer: {
    padding: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  backButton: {
    padding: SPACING.sm,
    marginRight: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  profileCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  avatarContainer: {
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: FONT_SIZE.xxxl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  displayName: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  badgesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  roleBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  roleBadgeText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  divisionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
    maxWidth: '60%',
    flex: 1,
  },
  divisionBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    flexShrink: 1,
  },
  sendMessageButton: {
    width: '100%',
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  sendMessageGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  sendMessageText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: SPACING.md,
    gap: SPACING.md,
  },
  detailText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    flex: 1,
  },
  roleSection: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  roleButtonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  roleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    gap: SPACING.sm,
    flex: 1,
    minWidth: 120,
    justifyContent: 'center',
  },
  roleButtonStaff: {
    backgroundColor: COLORS.success + '15',
    borderColor: COLORS.success,
  },
  roleButtonDivisionHead: {
    backgroundColor: COLORS.warning + '15',
    borderColor: COLORS.warning,
  },
  roleButtonChair: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  roleButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
  },
  removeSection: {
    marginTop: SPACING.lg,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.danger + '15',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  removeButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.danger,
  },
  // Current Role & Division Card
  currentRoleDivisionCard: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  currentAssignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  currentAssignmentLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  currentAssignmentLabelText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  currentAssignmentValue: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    flexShrink: 1,
    textAlign: 'right',
    maxWidth: '60%',
  },
  // Change Division Button
  changeDivisionButton: {
    backgroundColor: COLORS.primary + '10',
    borderColor: COLORS.primary,
    marginBottom: SPACING.md,
  },
  // Subsection Title
  subSectionTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
    marginTop: SPACING.md,
  },
});

export default TeamMemberDetailScreen;
