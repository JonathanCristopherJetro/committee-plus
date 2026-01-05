import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { InviteMemberModal } from './InviteMemberModal';
import { ShareEventCodeModal } from './ShareEventCodeModal';
import { EventWithRelations } from '../../types/database.types';
import { EventDivision } from './RoleTab';

interface AddMemberDrawerProps {
  visible: boolean;
  eventData: EventWithRelations | null;
  divisions: EventDivision[];
  onClose: () => void;
  onInviteSent?: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DRAWER_HEIGHT = SCREEN_HEIGHT * 0.6; // 60% of screen height

export const AddMemberDrawer: React.FC<AddMemberDrawerProps> = ({
  visible,
  eventData,
  divisions,
  onClose,
  onInviteSent,
}) => {
  const [showInviteModal, setShowInviteModal] = React.useState(false);
  const [showCodeModal, setShowCodeModal] = React.useState(false);
  const slideAnim = React.useRef(new Animated.Value(DRAWER_HEIGHT)).current;
  const overlayOpacity = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      // Slide up animation
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Slide down animation
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: DRAWER_HEIGHT,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleMethodSelect = (method: 'email' | 'code') => {
    onClose();
    setTimeout(() => {
      if (method === 'email') {
        setShowInviteModal(true);
      } else {
        setShowCodeModal(true);
      }
    }, 150);
  };

  const handleInviteSent = () => {
    setShowInviteModal(false);
    onInviteSent?.();
  };

  const closeCodeModal = () => {
    setShowCodeModal(false);
    onInviteSent?.();
  };

  return (
    <>
      {/* Overlay with Fade Animation */}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={[
          styles.overlay,
          {
            opacity: overlayOpacity,
          },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />
      </Animated.View>

      {/* Drawer with Slide Animation from Bottom */}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={[
          styles.drawer,
          {
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Handle */}
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.iconContainer}>
              <Ionicons name="person-add" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.headerTitle}>Add Member</Text>
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
          >
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Event Info */}
          <View style={styles.eventInfoContainer}>
            <Text style={styles.eventLabel}>Add members to</Text>
            <Text style={styles.eventName}>{eventData?.name}</Text>
          </View>

          {/* Invite Methods */}
          <View style={styles.methodsContainer}>
            <Text style={styles.methodsTitle}>Choose invite method:</Text>

            {/* Email Invite */}
            <TouchableOpacity
              style={styles.methodOption}
              onPress={() => handleMethodSelect('email')}
              activeOpacity={0.7}
            >
              <View style={styles.methodLeft}>
                <View style={[styles.methodIcon, { backgroundColor: COLORS.primary + '20' }]}>
                  <Ionicons name="mail" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.methodInfo}>
                  <Text style={styles.methodTitle}>Invite via Email</Text>
                  <Text style={styles.methodDescription}>
                    Send email invitation to specific person. They will receive notification and can accept or decline.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>

            {/* Event Code */}
            <TouchableOpacity
              style={styles.methodOption}
              onPress={() => handleMethodSelect('code')}
              activeOpacity={0.7}
            >
              <View style={styles.methodLeft}>
                <View style={[styles.methodIcon, { backgroundColor: COLORS.success + '20' }]}>
                  <Ionicons name="key" size={24} color={COLORS.success} />
                </View>
                <View style={styles.methodInfo}>
                  <Text style={styles.methodTitle}>Share Event Code</Text>
                  <Text style={styles.methodDescription}>
                    Generate and share a code that anyone can use to request joining your event.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Tips */}
          <View style={styles.tipsContainer}>
            <Ionicons name="information-circle" size={16} color={COLORS.primary} />
            <Text style={styles.tipsText}>
              After sending invitation or sharing code, you can review and approve join requests in this Team tab.
            </Text>
          </View>

          <View style={styles.bottomPadding} />
        </ScrollView>
      </Animated.View>

      {/* Email Invite Modal */}
      <InviteMemberModal
        visible={showInviteModal}
        eventId={eventData?.id || ''}
        eventName={eventData?.name || ''}
        divisions={divisions}
        onClose={() => setShowInviteModal(false)}
        onInviteSent={handleInviteSent}
      />

      {/* Share Event Code Modal */}
      <ShareEventCodeModal
        visible={showCodeModal}
        eventData={eventData}
        onClose={closeCodeModal}
      />
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    zIndex: 999,
    elevation: 999,
  },
  drawer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.card,
    zIndex: 1000,
    elevation: 1000,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.textLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  eventInfoContainer: {
    padding: SPACING.lg,
  },
  eventLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  eventName: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  methodsContainer: {
    padding: SPACING.lg,
    paddingTop: 0,
  },
  methodsTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  methodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  methodLeft: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'center',
  },
  methodIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  methodInfo: {
    flex: 1,
  },
  methodTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  methodDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  tipsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primary + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    margin: SPACING.lg,
    gap: SPACING.sm,
  },
  tipsText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.primary,
    lineHeight: 18,
  },
  bottomPadding: {
    height: SPACING.xl,
  },
});