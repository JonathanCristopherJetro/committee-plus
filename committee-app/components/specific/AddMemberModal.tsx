import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { InviteMemberModal } from './InviteMemberModal';
import { ShareEventCodeModal } from './ShareEventCodeModal';
import { EventWithRelations } from '../../types/database.types';
import { EventDivision } from './RoleTab';

interface AddMemberModalProps {
  visible: boolean;
  eventData: EventWithRelations | null;
  divisions: EventDivision[];
  onClose: () => void;
  onInviteSent?: () => void;
}

type InviteMethod = 'email' | 'code';

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  visible,
  eventData,
  divisions,
  onClose,
  onInviteSent,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<InviteMethod | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible) {
      // Reset state
      setSelectedMethod(null);

      // Start animations
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.95);

      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            tension: 65,
            friction: 11,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 65,
            friction: 11,
            useNativeDriver: true,
          }),
        ]).start();
      }, 50);

      return () => clearTimeout(timer);
    } else {
      // Close animations
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleMethodSelect = (method: InviteMethod) => {
    setSelectedMethod(method);
    setTimeout(() => {
      onClose();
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
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={onClose}
      >
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
          />
          <Animated.View
            style={[
              styles.modalContainer,
              {
                transform: [
                  { translateY: slideAnim },
                  { scale: scaleAnim }
                ]
              }
            ]}
          >
            <View style={styles.modalContent}>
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
              <View style={styles.content}>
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
              </View>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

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
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalContent: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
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
    padding: SPACING.xs,
  },
  content: {
    padding: SPACING.lg,
  },
  eventInfoContainer: {
    marginBottom: SPACING.lg,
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
    marginBottom: SPACING.lg,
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
    gap: SPACING.sm,
  },
  tipsText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.primary,
    lineHeight: 18,
  },
});
