import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  Animated,
  ActivityIndicator,
  TextInput,
  Share,
  Clipboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { EventWithRelations } from '../../types/database.types';

interface ShareEventCodeModalProps {
  visible: boolean;
  eventData: EventWithRelations | null;
  onClose: () => void;
}

export const ShareEventCodeModal: React.FC<ShareEventCodeModalProps> = ({
  visible,
  eventData,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [eventCode, setEventCode] = useState('');

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible && eventData) {
      generateOrFetchEventCode();
    }
  }, [visible, eventData]);

  useEffect(() => {
    if (visible) {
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

  const generateEventCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = 'COM';
    for (let i = 0; i < 4; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const generateOrFetchEventCode = async () => {
    if (!eventData?.id) return;

    try {
      setLoading(true);

      // First try to get existing invite code from database
      const { data: eventWithCode, error: fetchError } = await supabase
        .from('events')
        .select('invite_code')
        .eq('id', eventData.id)
        .maybeSingle();

      if (fetchError) {
        console.error('Error fetching event code:', fetchError);
      } else if (eventWithCode?.invite_code) {
        // Code already exists
        setEventCode(eventWithCode.invite_code);
        setLoading(false);
        return;
      }

      // Generate new unique code
      let code;
      let isUnique = false;
      let attempts = 0;
      const maxAttempts = 10;

      while (!isUnique && attempts < maxAttempts) {
        code = generateEventCode();

        // Check if code already exists
        const { data: existingCode } = await supabase
          .from('events')
          .select('id')
          .eq('invite_code', code)
          .maybeSingle();

        if (!existingCode) {
          isUnique = true;
        }
        attempts++;
      }

      if (!code) {
        throw new Error('Failed to generate unique invite code');
      }

      // Store the code in database
      const { error: updateError } = await supabase
        .from('events')
        .update({ invite_code: code })
        .eq('id', eventData.id);

      if (updateError) {
        console.error('Error updating event with invite code:', updateError);
        throw updateError;
      }

      setEventCode(code);

    } catch (error) {
      console.error('Failed to generate event code:', error);
      Alert.alert('Error', 'Failed to generate event code');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await Clipboard.setString(eventCode);
      Alert.alert('Success', 'Event code copied to clipboard');
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      Alert.alert('Error', 'Failed to copy event code');
    }
  };

  const shareEventCode = async () => {
    try {
      const shareMessage = `Join "${eventData?.name}" Event!

Event Code: ${eventCode}

Use this code to join the event through the Committee+ app.

Install Committee+ app and use the code to join.`;

      const result = await Share.share({
        message: shareMessage,
      });

      if (result.action === Share.sharedAction) {
        if (result.activityType) {
          // Shared with activity type of result.activityType
        } else {
          // Shared
        }
      } else if (result.action === Share.dismissedAction) {
        // Dismissed
      }
    } catch (error) {
      console.error('Error sharing event code:', error);
      Alert.alert('Error', 'Failed to share event code');
    }
  };

  const regenerateCode = () => {
    Alert.alert(
      'Regenerate Code',
      'Are you sure you want to generate a new event code? The old code will no longer work.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Regenerate',
          style: 'destructive',
          onPress: generateOrFetchEventCode,
        }
      ]
    );
  };

  if (!eventData) return null;

  return (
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
                  <Ionicons name="share-social" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.headerTitle}>Share Event Code</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                disabled={loading}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <View style={styles.content}>
              {/* Event Name */}
              <View style={styles.eventInfoContainer}>
                <Text style={styles.eventLabel}>Event</Text>
                <Text style={styles.eventName}>{eventData.name}</Text>
              </View>

              {/* Code Display */}
              <View style={styles.codeContainer}>
                <Text style={styles.codeLabel}>Event Code</Text>
                {loading ? (
                  <View style={styles.loadingCode}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Generating code...</Text>
                  </View>
                ) : (
                  <View style={styles.codeDisplay}>
                    <TextInput
                      style={styles.codeInput}
                      value={eventCode}
                      editable={false}
                      selectTextOnFocus={true}
                    />
                    <TouchableOpacity
                      style={styles.copyButton}
                      onPress={copyToClipboard}
                    >
                      <Ionicons name="copy" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Info About Code */}
              <View style={styles.infoContainer}>
                <Ionicons name="information-circle" size={16} color={COLORS.primary} />
                <Text style={styles.infoText}>
                  Share this code with people you want to invite to join the event.
                  Anyone with this code can request to join your event.
                </Text>
              </View>

              {/* Share Options */}
              <View style={styles.shareOptions}>
                <TouchableOpacity
                  style={styles.shareButton}
                  onPress={shareEventCode}
                >
                  <Ionicons name="share" size={16} color={COLORS.textWhite} />
                  <Text style={styles.shareButtonText}>Share Code</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.regenerateButton}
                  onPress={regenerateCode}
                >
                  <Ionicons name="refresh" size={16} color={COLORS.warning} />
                  <Text style={styles.regenerateButtonText}>Regenerate</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Info Footer */}
            <View style={styles.footer}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
              <Text style={styles.footerText}>
                You can review and approve join requests in the Team tab
              </Text>
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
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

  // Header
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

  // Content
  content: {
    padding: SPACING.lg,
  },

  // Event Info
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

  // Code Container
  codeContainer: {
    marginBottom: SPACING.lg,
  },
  codeLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  loadingCode: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  loadingText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  codeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  codeInput: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    textAlign: 'center',
    letterSpacing: 2,
  },
  copyButton: {
    padding: SPACING.md,
    marginRight: SPACING.xs,
  },

  // Info Container
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primary + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.primary,
    lineHeight: 18,
  },

  // Share Options
  shareOptions: {
    gap: SPACING.md,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  shareButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  regenerateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.warning + '15',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.warning + '30',
    gap: SPACING.sm,
  },
  regenerateButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.warning,
  },

  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '10',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  footerText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.success,
    lineHeight: 18,
  },
});
