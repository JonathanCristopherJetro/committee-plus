import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useTheme } from '@react-navigation/native';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { supabase } from '../../services/supabase';

export const InvitationDetailScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();
  const { invitationId, eventId } = route.params as { invitationId: string, eventId: string };

  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const getRoleDisplay = (role: 'chair' | 'division_head' | 'staff') => {
    switch (role) {
      case 'chair': return 'Chairman';
      case 'division_head': return 'Division Head';
      case 'staff': return 'Staff';
      default: return role;
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('event_editors')
          .select('id, role, status, invited_at, events(name)')
          .eq('id', invitationId)
          .single();
        if (!error) setInvitation(data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [invitationId]);

  const handleAccept = async () => {
    try {
      console.log('🔄 [InvitationDetailScreen] Starting accept for invitation:', invitationId);
      setSubmitting(true);

      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error('❌ [InvitationDetailScreen] Auth error:', authError);
        return;
      }
      if (!user) {
        console.warn('⚠️ [InvitationDetailScreen] No user found');
        return;
      }

      console.log('ℹ️ [InvitationDetailScreen] Calling accept_event_invitation RPC');
      const { data, error } = await supabase.rpc('accept_event_invitation', {
        p_invitation_id: invitationId,
        p_user_id: user.id,
      });

      console.log('📊 [InvitationDetailScreen] RPC result:', { data, error });

      if (error) {
        console.error('❌ [InvitationDetailScreen] RPC error:', error);
        return; // Stay on page to show error could be shown to user
      }

      if (data !== true) {
        console.warn('⚠️ [InvitationDetailScreen] RPC returned false, not true:', data);
        return;
      }

      console.log('✅ [InvitationDetailScreen] Invitation accepted successfully');

      // Prefetch event to ensure membership is active and RLS allows access
      const { data: eventCheck, error: eventError } = await supabase
        .from('events')
        .select('id')
        .eq('id', eventId)
        .maybeSingle();

      if (eventError) {
        console.error('❌ [InvitationDetailScreen] Event check error:', eventError);
      }

      if (eventCheck) {
        console.log('📱 [InvitationDetailScreen] Navigating to EventDetail');
        navigation.navigate('EventDetail', { eventId });
      } else {
        console.log('📱 [InvitationDetailScreen] Navigating to Events');
        navigation.navigate('Events');
      }
    } catch (error) {
      console.error('💥 [InvitationDetailScreen] Unexpected error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async () => {
    try {
      setSubmitting(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase.rpc('decline_event_invitation', {
        p_invitation_id: invitationId,
        p_user_id: user.id,
      });
      if (error || data !== true) return;
      navigation.goBack();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Invitation</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading invitation...</Text>
        </View>
      ) : (
        <View style={styles.content}>
          {/* Invitation Message */}
          <View style={styles.invitationCard}>
            <Ionicons name="mail-open-outline" size={48} color={COLORS.primary} style={styles.inviteIcon} />
            <Text style={styles.invitationTitle}>You're Invited!</Text>
            <Text style={styles.invitationMessage}>
              You've been invited to join <Text style={styles.eventNameHighlight}>{invitation?.events?.name || 'this event'}</Text> as a{' '}
              <Text style={styles.roleHighlight}>{getRoleDisplay(invitation?.role)}</Text>.
            </Text>
            <Text style={styles.invitationSubMessage}>
              By accepting this invitation, you'll gain access to collaborate with the team and contribute to the event.
            </Text>
          </View>

          {/* Event Details */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Event Details</Text>
            <Text style={styles.eventName}>{invitation?.events?.name || 'Event'}</Text>

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
                <Text style={styles.detailLabel}>Your Role:</Text>
                <Text style={styles.detailValue}>{getRoleDisplay(invitation?.role)}</Text>
              </View>

              <View style={styles.detailItem}>
                <Ionicons name="time-outline" size={20} color={COLORS.primary} />
                <Text style={styles.detailLabel}>Invited:</Text>
                <Text style={styles.detailValue}>
                  {invitation?.invited_at
                    ? new Date(invitation.invited_at).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : '-'}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
                <Text style={styles.detailLabel}>Status:</Text>
                <View style={[styles.statusBadge, { backgroundColor: COLORS.info + '20' }]}>
                  <Text style={[styles.statusText, { color: COLORS.info }]}>Pending Acceptance</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={[styles.actionBtn, styles.declineBtn]} onPress={handleDecline} disabled={submitting}>
              {submitting ? <ActivityIndicator size="small" color={COLORS.textWhite} /> : (
                <Text style={styles.actionText}>Decline</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.acceptBtn]} onPress={handleAccept} disabled={submitting}>
              {submitting ? <ActivityIndicator size="small" color={COLORS.textWhite} /> : (
                <Text style={styles.actionText}>Accept</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    backgroundColor: COLORS.card, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backButton: { padding: SPACING.xs },
  headerTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: SPACING.md, color: COLORS.textSecondary },
  content: { padding: SPACING.lg },
  card: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.backgroundSecondary, padding: SPACING.lg, marginBottom: SPACING.lg,
  },
  eventName: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.primary, marginBottom: SPACING.sm },
  infoText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.text, marginBottom: SPACING.xs },
  actions: { flexDirection: 'row', gap: SPACING.md },
  actionBtn: {
    flex: 1, paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.md, alignItems: 'center', justifyContent: 'center'
  },
  declineBtn: { backgroundColor: COLORS.danger },
  acceptBtn: { backgroundColor: COLORS.primary },
  actionText: { color: COLORS.textWhite, fontFamily: FONTS.bold },

  // New invitation UI styles
  invitationCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  inviteIcon: {
    marginBottom: SPACING.md,
  },
  invitationTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  invitationMessage: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 22,
  },
  eventNameHighlight: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  roleHighlight: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  invitationSubMessage: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  detailsGrid: {
    marginTop: SPACING.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  detailLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
    flex: 1,
  },
  detailValue: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    flex: 2,
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs / 2,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
  },
});

export default InvitationDetailScreen;
