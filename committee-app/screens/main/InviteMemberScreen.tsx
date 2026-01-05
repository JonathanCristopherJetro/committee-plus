import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useTheme } from '@react-navigation/native';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { InviteMemberModal } from '../../components/specific/InviteMemberModal';
import { ShareEventCodeModal } from '../../components/specific/ShareEventCodeModal';
import { getEventById } from '../../services/eventService';
import { EventWithRelations } from '../../types/database.types';

export const InviteMemberScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();
  const { eventId } = route.params as { eventId: string };

  const [eventData, setEventData] = useState<EventWithRelations | null>(null);
  const [divisions, setDivisions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const evt = await getEventById(eventId);
        setEventData(evt || null);

        console.log('🔍 [InviteMemberScreen] Loading divisions for event:', eventId);
        const { data: divisionList, error: divisionError } = await supabase
          .from('event_divisions')
          .select('id, name, description')
          .eq('event_id', eventId)
          .order('name');

        console.log('📊 [InviteMemberScreen] Division query result:', { data: divisionList, error: divisionError });
        setDivisions(divisionList || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }] }>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Invite Members</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading event...</Text>
        </View>
      ) : (
        <View style={styles.content}>
          <View style={styles.eventInfoContainer}>
            <Text style={styles.eventLabel}>Event</Text>
            <Text style={styles.eventName}>{eventData?.name || 'Unknown Event'}</Text>
          </View>

          <Text style={styles.methodsTitle}>Choose invite method:</Text>

          <TouchableOpacity style={styles.methodOption} onPress={() => setShowInviteModal(true)}>
            <View style={styles.methodLeft}>
              <View style={[styles.methodIcon, { backgroundColor: COLORS.primary + '20' }]}>
                <Ionicons name="mail" size={24} color={COLORS.primary} />
              </View>
              <View style={styles.methodInfo}>
                <Text style={styles.methodTitle}>Invite via Email</Text>
                <Text style={styles.methodDescription}>Send invitation to a registered email.</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.methodOption} onPress={() => setShowCodeModal(true)}>
            <View style={styles.methodLeft}>
              <View style={[styles.methodIcon, { backgroundColor: COLORS.success + '20' }]}>
                <Ionicons name="key" size={24} color={COLORS.success} />
              </View>
              <View style={styles.methodInfo}>
                <Text style={styles.methodTitle}>Share Event Code</Text>
                <Text style={styles.methodDescription}>Generate or copy event code to share.</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      <InviteMemberModal
        visible={showInviteModal}
        eventId={eventId}
        eventName={eventData?.name || ''}
        divisions={divisions}
        onClose={() => setShowInviteModal(false)}
        onInviteSent={() => {
          setShowInviteModal(false);
          navigation.goBack();
        }}
      />
      <ShareEventCodeModal
        visible={showCodeModal}
        eventData={eventData}
        onClose={() => setShowCodeModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: { padding: SPACING.xs },
  headerTitle: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: COLORS.text },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: SPACING.md, color: COLORS.textSecondary },
  content: { padding: SPACING.lg },
  eventInfoContainer: { marginBottom: SPACING.lg },
  eventLabel: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.medium, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  eventName: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.primary },
  methodsTitle: { fontSize: FONT_SIZE.base, fontFamily: FONTS.medium, color: COLORS.text, marginBottom: SPACING.md },
  methodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.backgroundSecondary,
    marginBottom: SPACING.md,
  },
  methodLeft: { flexDirection: 'row', alignItems: 'center' },
  methodIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
  methodInfo: { maxWidth: '75%' },
  methodTitle: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.text },
  methodDescription: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary },
});

export default InviteMemberScreen;
