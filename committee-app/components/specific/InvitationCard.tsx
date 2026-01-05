import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { EventEditor } from './RoleTab';

interface InvitationCardProps {
  invitation: EventEditor;
  eventName: string;
  onResponse: (invitationId: string) => void;
}

export const InvitationCard: React.FC<InvitationCardProps> = ({
  invitation,
  eventName,
  onResponse,
}) => {
  const [loading, setLoading] = useState<'accept' | 'decline' | null>(null);

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'chair': return COLORS.primary;
      case 'division_head': return COLORS.warning;
      case 'staff': return COLORS.success;
      default: return COLORS.textSecondary;
    }
  };

  const getRoleDisplay = (role: string) => {
    switch (role) {
      case 'chair': return 'Chairman';
      case 'division_head': return 'Division Head';
      case 'staff': return 'Staff';
      default: return role;
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'chair': return 'crown';
      case 'division_head': return 'business';
      case 'staff': return 'person';
      default: return 'person';
    }
  };

  const handleAccept = async () => {
    try {
      setLoading('accept');

      // Update the invitation status to 'active' (accepted)
      const { error } = await supabase
        .from('event_editors')
        .update({ status: 'active' })
        .eq('id', invitation.id);

      if (error) throw error;

      // Now add the user to event_members table with the appropriate role
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Not authenticated');

      // Check if already a member to avoid duplicates
      const { data: existingMember } = await supabase
        .from('event_members')
        .select('id')
        .eq('event_id', invitation.event_id)
        .eq('user_id', user.user.id)
        .single();

      if (!existingMember) {
        // Add to event_members
        const { error: memberError } = await supabase
          .from('event_members')
          .insert({
            event_id: invitation.event_id,
            user_id: user.user.id,
            role: invitation.role === 'chair' ? 'owner' :
                  invitation.role === 'division_head' ? 'admin' :
                  'member',
            division_id: invitation.division_id,
          });

        if (memberError) throw memberError;

        // Log the activity
        await supabase.from('activity_logs').insert({
          event_id: invitation.event_id,
          user_id: user.user.id,
          action: 'joined_event',
          entity_type: 'event_members',
          entity_id: invitation.id.toString(),
          details: {
            role: invitation.role,
            division_id: invitation.division_id,
          },
        });
      }

      Alert.alert('Success', `You have successfully joined ${eventName} as ${getRoleDisplay(invitation.role)}`);
      onResponse(invitation.id);

    } catch (error) {
      console.error('Error accepting invitation:', error);
      Alert.alert('Error', 'Failed to accept invitation. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  const handleDecline = async () => {
    Alert.alert(
      'Decline Invitation',
      `Are you sure you want to decline the invitation to join ${eventName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading('decline');

              // Update the invitation status to 'removed' or delete it
              const { error } = await supabase
                .from('event_editors')
                .delete()
                .eq('id', invitation.id);

              if (error) throw error;

              Alert.alert('Invitation Declined', 'The invitation has been declined.');
              onResponse(invitation.id);

            } catch (error) {
              console.error('Error declining invitation:', error);
              Alert.alert('Error', 'Failed to decline invitation. Please try again.');
            } finally {
              setLoading(null);
            }
          }
        }
      ]
    );
  };

  const selectedDivision = invitation.event_divisions;

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconContainer, { backgroundColor: getRoleColor(invitation.role) + '20' }]}>
            <Ionicons
              name={getRoleIcon(invitation.role) as any}
              size={20}
              color={getRoleColor(invitation.role)}
            />
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.eventName}>{eventName}</Text>
            <Text style={styles.invitedAt}>
              Invited {new Date(invitation.invited_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
          </View>
        </View>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>PENDING</Text>
        </View>
      </View>

      {/* Role and Division Info */}
      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Role Offered:</Text>
          <View style={[styles.roleBadge, { backgroundColor: getRoleColor(invitation.role) }]}>
            <Text style={styles.roleBadgeText}>{getRoleDisplay(invitation.role)}</Text>
          </View>
        </View>

        {selectedDivision && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Division:</Text>
            <View style={styles.divisionBadge}>
              <Ionicons name="business" size={14} color={COLORS.primary} />
              <Text style={styles.divisionBadgeText}>{selectedDivision.name}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.declineButton]}
          onPress={handleDecline}
          disabled={loading !== null}
        >
          {loading === 'decline' ? (
            <ActivityIndicator size="small" color={COLORS.danger} />
          ) : (
            <>
              <Ionicons name="close" size={16} color={COLORS.danger} />
              <Text style={styles.declineButtonText}>Decline</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.acceptButton]}
          onPress={handleAccept}
          disabled={loading !== null}
        >
          {loading === 'accept' ? (
            <ActivityIndicator size="small" color={COLORS.textWhite} />
          ) : (
            <>
              <Ionicons name="checkmark" size={16} color={COLORS.textWhite} />
              <Text style={styles.acceptButtonText}>Accept</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  headerInfo: {
    flex: 1,
  },
  eventName: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  invitedAt: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  statusBadge: {
    backgroundColor: COLORS.warning,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs / 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  statusText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },

  // Details
  details: {
    marginBottom: SPACING.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  detailLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },

  // Badges
  roleBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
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
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
  },
  divisionBadgeText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },

  // Buttons
  buttonContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  declineButton: {
    backgroundColor: COLORS.danger + '15',
    borderWidth: 1,
    borderColor: COLORS.danger + '30',
  },
  declineButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.danger,
  },
  acceptButton: {
    backgroundColor: COLORS.success,
  },
  acceptButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
});
