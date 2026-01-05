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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';

interface JoinEventModalProps {
  visible: boolean;
  onClose: () => void;
  onJoinSuccess?: () => void;
}

export const JoinEventModal: React.FC<JoinEventModalProps> = ({
  visible,
  onClose,
  onJoinSuccess,
}) => {
  const [eventCode, setEventCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [codeValid, setCodeValid] = useState(false);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible) {
      // Reset form
      setEventCode('');
      setCodeValid(false);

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

  // Code validation - basic length check for now
  useEffect(() => {
    setCodeValid(eventCode.length >= 6);
  }, [eventCode]);

  const validateCode = (code: string): boolean => {
    return code.length >= 6 && /^[A-Z0-9]+$/i.test(code);
  };

  const handleJoinEvent = async () => {
    if (!eventCode.trim()) {
      Alert.alert('Event Code Required', 'Please enter an event code');
      return;
    }

    if (!validateCode(eventCode.trim())) {
      Alert.alert('Invalid Code', 'Please enter a valid event code (at least 6 characters)');
      return;
    }

    setLoading(true);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Error', 'You must be logged in to join an event');
        return;
      }

      console.log('🐛 [DEBUG] Attempting to join event with code:', eventCode.trim());

      // Find event by invite code
      const { data: event, error: eventError } = await supabase
        .from('events')
        .select('id, name')
        .eq('invite_code', eventCode.trim().toUpperCase())
        .maybeSingle();

      if (eventError) {
        console.error('Error finding event:', eventError);
        Alert.alert('Error', 'Failed to find event. Please check the code and try again.');
        return;
      }

      if (!event) {
        Alert.alert('Invalid Code', 'No event found with this code. Please check and try again.');
        return;
      }

      // Check if user is already a member or has a pending request
      const { data: existingMember } = await supabase
        .from('event_members')
        .select('id, status, invite_status')
        .eq('event_id', event.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingMember) {
        if (existingMember.invite_status === 'accepted' || existingMember.status === 'active') {
          Alert.alert('Already a Member', 'You are already a member of this event.');
          return;
        } else if (existingMember.invite_status === 'pending') {
          Alert.alert('Request Pending', 'You already have a pending request for this event.');
          return;
        }
      }

      // Create join request in event_members table
      const { error: insertError } = await supabase
        .from('event_members')
        .insert({
          event_id: event.id,
          user_id: user.id,
          role: 'member', // Default role for joining via code
          status: 'pending',
          invite_status: 'pending', // Waiting for chairman approval
          joined_at: new Date().toISOString(),
        });

      if (insertError) {
        console.error('Error creating join request:', insertError);
        Alert.alert('Error', 'Failed to send join request. Please try again.');
        return;
      }

      console.log('Join request sent successfully');

      Alert.alert(
        'Join Request Sent',
        `Your request to join "${event.name}" has been sent. You will receive a notification once the event organizer reviews your request.`,
        [
          {
            text: 'OK',
            onPress: () => {
              onClose();
              onJoinSuccess?.();
            }
          }
        ]
      );

    } catch (error) {
      console.error('Error joining event:', error);
      Alert.alert('Error', 'Failed to join event. Please try again.');
    } finally {
      setLoading(false);
    }
  };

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
                  <Ionicons name="people" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.headerTitle}>Join Event</Text>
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
              {/* Info Text */}
              <Text style={styles.description}>
                Enter the event code shared by the event organizer to join the event.
              </Text>

              {/* Code Input */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Event Code</Text>
                <View style={[
                  styles.inputWrapper,
                  eventCode.length > 0 && !codeValid && styles.inputError
                ]}>
                  <Ionicons name="key" size={20} color={COLORS.textSecondary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter event code"
                    value={eventCode}
                    onChangeText={(text) => setEventCode(text.toUpperCase())}
                    keyboardType="default"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    editable={!loading}
                    maxLength={10}
                  />
                  {eventCode.length > 0 && (
                    <Ionicons
                      name={codeValid ? "checkmark-circle" : "close-circle"}
                      size={20}
                      color={codeValid ? COLORS.success : COLORS.danger}
                    />
                  )}
                </View>
                {eventCode.length > 0 && !codeValid && (
                  <Text style={styles.errorText}>Event code must be at least 6 characters</Text>
                )}
              </View>

              {/* Info about process */}
              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={16} color={COLORS.primary} />
                <Text style={styles.infoText}>
                  After submitting your request, you will be added to the waiting list.
                  The event organizer will review your request and notify you of the result.
                </Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={onClose}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.button,
                  styles.joinButton,
                  (!codeValid || loading) && styles.joinButtonDisabled
                ]}
                onPress={handleJoinEvent}
                disabled={!codeValid || loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.textWhite} />
                ) : (
                  <>
                    <Ionicons name="people" size={16} color={COLORS.textWhite} />
                    <Text style={styles.joinButtonText}>Join Event</Text>
                  </>
                )}
              </TouchableOpacity>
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
  description: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    lineHeight: 20,
  },

  // Input Container
  inputContainer: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.backgroundSecondary,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  errorText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.danger,
    marginTop: SPACING.xs,
  },

  // Info Box
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primary + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.primary,
    lineHeight: 18,
  },

  // Buttons
  buttonContainer: {
    flexDirection: 'row',
    padding: SPACING.lg,
    paddingTop: 0,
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
  cancelButton: {
    backgroundColor: COLORS.backgroundSecondary,
  },
  cancelButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  joinButton: {
    backgroundColor: COLORS.primary,
  },
  joinButtonDisabled: {
    backgroundColor: COLORS.textSecondary,
  },
  joinButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
});
