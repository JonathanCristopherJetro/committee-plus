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
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { EventDivision, UserRole } from './RoleTab';
import { SuccessModal } from '../common/SuccessModal';

interface InviteMemberModalProps {
  visible: boolean;
  eventId: string;
  eventName: string;
  divisions: EventDivision[];
  onClose: () => void;
  onInviteSent: () => void;
}

export const InviteMemberModal: React.FC<InviteMemberModalProps> = ({
  visible,
  eventId,
  eventName,
  divisions,
  onClose,
  onInviteSent,
}) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('staff');
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [emailValid, setEmailValid] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [invitationDetails, setInvitationDetails] = useState<{
    email: string;
    role: string;
    eventName: string;
    divisionName?: string;
  } | null>(null);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible) {
      // Reset form
      setEmail('');
      setRole('staff');
      setSelectedDivisionId('');
      setEmailValid(false);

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

  // Email validation
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setEmailValid(emailRegex.test(email));
  }, [email]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSendInvite = async () => {
    if (!email.trim() || !emailValid) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    // Division is now optional for invitations
    try {
      setLoading(true);
      const { inviteEditor } = await import('../../utils/permissions');
      const result = await inviteEditor(
        eventId,
        email,
        role,
        selectedDivisionId || null  // Optional division - can be null
      );

      if (result.success) {
        const selectedDivision = selectedDivisionId ? getDivisionById(selectedDivisionId) : null;
        setInvitationDetails({
          email,
          role: getRoleDisplayName(role),
          eventName,
          divisionName: selectedDivision?.name,
        });
        setShowSuccessModal(true);
        onInviteSent();
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      console.error('Error sending invitation:', error);
      Alert.alert('Error', 'Failed to send invitation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getRoleDisplayName = (role: UserRole): string => {
    switch (role) {
      case 'chair': return 'Chairman';
      case 'division_head': return 'Division Head';
      case 'staff': return 'Staff';
      default: return role;
    }
  };

  const getDivisionById = (id: string): EventDivision | undefined => {
    return divisions.find(div => div.id === id);
  };

  const previewInvitation = () => {
    const selectedDivision = selectedDivisionId ? getDivisionById(selectedDivisionId) : null;
    let message = `${email} will be invited as "${getRoleDisplayName(role)}"`;
    if (selectedDivision) {
      message += ` in the "${selectedDivision.name}" division`;
    }
    message += ` in ${eventName}.`;

    return message;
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
                  <Ionicons name="person-add" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.headerTitle}>Invite Member</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                disabled={loading}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {/* Event Info */}
              <View style={styles.eventInfoContainer}>
                <Text style={styles.eventLabel}>Event</Text>
                <Text style={styles.eventName}>{eventName}</Text>
              </View>

              {/* Email Input */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <View style={[
                  styles.inputWrapper,
                  email.length > 0 && !emailValid && styles.inputError
                ]}>
                  <Ionicons name="mail" size={20} color={COLORS.textSecondary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter email address"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                  />
                  {email.length > 0 && (
                    <Ionicons
                      name={emailValid ? "checkmark-circle" : "close-circle"}
                      size={20}
                      color={emailValid ? COLORS.success : COLORS.danger}
                    />
                  )}
                </View>
                {email.length > 0 && !emailValid && (
                  <Text style={styles.errorText}>Please enter a valid email address</Text>
                )}
              </View>

              {/* Role Selection */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Role</Text>
                <View style={styles.roleSelectionContainer}>
                  {[
                    { value: 'staff', label: 'Staff', icon: 'person-outline' },
                    { value: 'division_head', label: 'Division Head', icon: 'business' },
                    { value: 'chair', label: 'Chairman', icon: 'star' },
                  ].map((roleOption) => (
                    <TouchableOpacity
                      key={roleOption.value}
                      style={[
                        styles.roleOption,
                        role === roleOption.value && styles.roleOptionSelected
                      ]}
                onPress={() => {
                  setRole(roleOption.value as UserRole);
                  setSelectedDivisionId(''); // Reset division selection
                }}
                      disabled={loading}
                    >
                      <Ionicons
                        name={roleOption.icon as any}
                        size={20}
                        color={role === roleOption.value ? COLORS.textWhite : COLORS.primary}
                      />
                      <Text style={[
                        styles.roleOptionText,
                        role === roleOption.value && styles.roleOptionTextSelected
                      ]}>
                        {roleOption.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Division Selection (optional for invitations - chairman can assign later) */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Division (Optional)</Text>
                <Text style={styles.inputSubLabel}>Chairman can assign division after member joins</Text>
                <View style={styles.divisionGrid}>
                  {divisions.map((division) => (
                    <TouchableOpacity
                      key={division.id}
                      style={[
                        styles.divisionOption,
                        selectedDivisionId === division.id && styles.divisionOptionSelected
                      ]}
                      onPress={() => setSelectedDivisionId(division.id)}
                      disabled={loading}
                    >
                      <View style={styles.divisionOptionContent}>
                        <Ionicons
                          name="business"
                          size={16}
                          color={selectedDivisionId === division.id ? COLORS.textWhite : COLORS.primary}
                        />
                        <Text style={[
                          styles.divisionOptionText,
                          selectedDivisionId === division.id && styles.divisionOptionTextSelected
                        ]}>
                          {division.name}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                  {/* Skip division option */}
                  <TouchableOpacity
                    style={[
                      styles.divisionOption,
                      styles.divisionOptionSkip,
                      selectedDivisionId === '' && styles.divisionOptionSelected
                    ]}
                    onPress={() => setSelectedDivisionId('')}
                    disabled={loading}
                  >
                    <View style={styles.divisionOptionContent}>
                      <Ionicons
                        name="close-circle"
                        size={16}
                        color={selectedDivisionId === '' ? COLORS.textWhite : COLORS.textSecondary}
                      />
                      <Text style={[
                        styles.divisionOptionText,
                        selectedDivisionId === '' && styles.divisionOptionTextSelected
                      ]}>
                        Skip for now
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Preview */}
              {emailValid && (
                <View style={styles.previewContainer}>
                  <View style={styles.previewHeader}>
                    <Ionicons name="eye" size={16} color={COLORS.primary} />
                    <Text style={styles.previewTitle}>Preview</Text>
                  </View>
                  <Text style={styles.previewText}>{previewInvitation()}</Text>
                </View>
              )}
            </ScrollView>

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
                  styles.sendButton,
                  (!emailValid || loading) && styles.sendButtonDisabled
                ]}
                onPress={handleSendInvite}
                disabled={!emailValid || loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.textWhite} />
                ) : (
                  <>
                    <Ionicons name="send" size={16} color={COLORS.textWhite} />
                    <Text style={styles.sendButtonText}>Send Invitation</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </Animated.View>

      {/* Success Modal */}
      <SuccessModal
        visible={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false);
          setInvitationDetails(null);
        }}
        title="Invitation Sent Successfully!"
        message={`An invitation has been sent to ${invitationDetails?.email} to join "${invitationDetails?.eventName}" as ${invitationDetails?.role}${invitationDetails?.divisionName ? ` in the ${invitationDetails?.divisionName} division` : ''}.\n\nThe user can now accept or decline the invitation through their notification panel.`}
      />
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

  // Scroll Content
  scrollContent: {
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
  inputSubLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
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

  // Role Selection
  roleSelectionContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  roleOption: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  roleOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleOptionText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  roleOptionTextSelected: {
    color: COLORS.textWhite,
    fontFamily: FONTS.bold,
  },

  // Division Selection
  divisionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  divisionOption: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.backgroundSecondary,
  },
  divisionOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  divisionOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  divisionOptionText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  divisionOptionTextSelected: {
    color: COLORS.textWhite,
    fontFamily: FONTS.bold,
  },
  divisionOptionSkip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    backgroundColor: COLORS.backgroundSecondary,
  },

  // Error Text
  errorText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.danger,
    marginTop: SPACING.xs,
  },

  // Preview
  previewContainer: {
    backgroundColor: COLORS.primary + '05',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  previewTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
  },
  previewText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    lineHeight: 20,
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
  sendButton: {
    backgroundColor: COLORS.primary,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.textSecondary,
  },
  sendButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
});
