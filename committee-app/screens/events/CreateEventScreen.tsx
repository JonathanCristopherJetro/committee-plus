import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { COLORS, FONTS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import { createEvent } from '../../services/eventService';
import { EventInsert } from '../../types/database.types';

type CreateEventScreenNavigationProp = NativeStackNavigationProp<any, 'CreateEvent'>;

type Step = 1 | 2 | 3;

export const CreateEventScreen = () => {
  const navigation = useNavigation<CreateEventScreenNavigationProp>();
  
  // Form state
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Basic Info
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  // Step 2: Date & Location & Leader
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [location, setLocation] = useState('');
  const [leader, setLeader] = useState<string>('me'); // Default to current user
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showLeaderModal, setShowLeaderModal] = useState(false);

  // Mock contacts data
  const [contacts] = useState([
    { id: 'me', name: 'You (me)', email: 'current@user.com' },
    { id: '1', name: 'John Doe', email: 'john@example.com' },
    { id: '2', name: 'Jane Smith', email: 'jane@example.com' },
    { id: '3', name: 'Bob Johnson', email: 'bob@example.com' },
    { id: '4', name: 'Alice Brown', email: 'alice@example.com' },
  ]);

  // Step 3: Budget
  const [budget, setBudget] = useState('');

  // Error states
  const [nameError, setNameError] = useState('');
  const [startDateError, setStartDateError] = useState('');
  const [endDateError, setEndDateError] = useState('');

  // Date picker handlers
  const handleStartDateChange = (event: any, selectedDate?: Date) => {
    setShowStartDatePicker(false);
    if (selectedDate) {
      setStartDate(selectedDate);
      setStartDateError('');
    }
  };

  const handleEndDateChange = (event: any, selectedDate?: Date) => {
    setShowEndDatePicker(false);
    if (selectedDate) {
      setEndDate(selectedDate);
      setEndDateError('');
    }
  };

  // Leader selection
  const handleLeaderSelect = (contactId: string) => {
    setLeader(contactId);
    setShowLeaderModal(false);
  };

  // Validation functions
  const validateStep1 = (): boolean => {
    let isValid = true;

    if (!name.trim()) {
      setNameError('Event name is required');
      isValid = false;
    } else if (name.trim().length < 3) {
      setNameError('Event name must be at least 3 characters');
      isValid = false;
    } else {
      setNameError('');
    }

    return isValid;
  };

  const validateStep2 = (): boolean => {
    let isValid = true;

    if (!startDate) {
      setStartDateError('Start date is required');
      isValid = false;
    } else {
      setStartDateError('');
    }

    if (!endDate) {
      setEndDateError('End date is required');
      isValid = false;
    } else if (startDate && endDate && endDate < startDate) {
      setEndDateError('End date must be after start date');
      isValid = false;
    } else {
      setEndDateError('');
    }

    return isValid;
  };

  // Step navigation
  const handleNext = () => {
    if (currentStep === 1) {
      if (validateStep1()) {
        setCurrentStep(2);
      }
    } else if (currentStep === 2) {
      if (validateStep2()) {
        setCurrentStep(3);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as Step);
    } else {
      navigation.goBack();
    }
  };

  // Submit event
  const handleCreateEvent = async () => {
    if (!validateStep1() || !validateStep2()) {
      Alert.alert('Validation Error', 'Please fill in all required fields correctly');
      return;
    }

    try {
      setLoading(true);
      
      const eventData: EventInsert = {
        name: name.trim(),
        description: description.trim() || null,
        start_date: new Date(startDate).toISOString(),
        end_date: new Date(endDate).toISOString(),
        location: location.trim() || null,
        budget: budget ? parseFloat(budget) : null,
        status: 'planning',
      };

      const newEvent = await createEvent(eventData);
      
      Alert.alert(
        'Success! 🎉',
        `Event "${newEvent.name}" has been created successfully!`,
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('EventList'),
          },
        ]
      );
    } catch (error: any) {
      console.error('Create event error:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to create event. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Progress indicator
  const renderProgressIndicator = () => (
    <View style={styles.progressContainer}>
      {[1, 2, 3].map((step) => (
        <View key={step} style={styles.progressItemContainer}>
          <View
            style={[
              styles.progressDot,
              currentStep >= step && styles.progressDotActive,
            ]}
          >
            {currentStep > step ? (
              <Ionicons name="checkmark" size={16} color={COLORS.textWhite} />
            ) : (
              <Text
                style={[
                  styles.progressDotText,
                  currentStep >= step && styles.progressDotTextActive,
                ]}
              >
                {step}
              </Text>
            )}
          </View>
          {step < 3 && (
            <View
              style={[
                styles.progressLine,
                currentStep > step && styles.progressLineActive,
              ]}
            />
          )}
        </View>
      ))}
    </View>
  );

  // Step 1: Basic Info
  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Ionicons name="information-circle-outline" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Basic Information</Text>
        <Text style={styles.stepSubtitle}>Tell us about your event</Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Event Name *</Text>
        <Input
          placeholder="e.g., Tech Conference 2025"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setNameError('');
          }}
          error={nameError}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Description</Text>
        <Input
          placeholder="Brief description of your event"
          value={description}
          onChangeText={setDescription}
        />
      </View>
    </View>
  );

  // Step 2: Date & Location & Leader
  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Ionicons name="calendar-outline" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Date, Location & Leader</Text>
        <Text style={styles.stepSubtitle}>When, where, and who will lead?</Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Start Date *</Text>
        <TouchableOpacity
          style={[styles.dateInput, startDateError ? styles.dateInputError : null]}
          onPress={() => setShowStartDatePicker(true)}
        >
          <Text style={[styles.dateText, !startDate && styles.datePlaceholder]}>
            {startDate ? startDate.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            }) : 'Select start date'}
          </Text>
          <Ionicons name="calendar" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        {startDateError ? <Text style={styles.errorText}>{startDateError}</Text> : null}
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>End Date *</Text>
        <TouchableOpacity
          style={[styles.dateInput, endDateError ? styles.dateInputError : null]}
          onPress={() => setShowEndDatePicker(true)}
        >
          <Text style={[styles.dateText, !endDate && styles.datePlaceholder]}>
            {endDate ? endDate.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            }) : 'Select end date'}
          </Text>
          <Ionicons name="calendar" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        {endDateError ? <Text style={styles.errorText}>{endDateError}</Text> : null}
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Location</Text>
        <Input
          placeholder="e.g., Jakarta Convention Center"
          value={location}
          onChangeText={setLocation}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Event Leader *</Text>
        <TouchableOpacity
          style={styles.leaderInput}
          onPress={() => setShowLeaderModal(true)}
        >
          <Text style={styles.leaderText}>
            {contacts.find(c => c.id === leader)?.name || 'Select leader'}
          </Text>
          <Ionicons name="people" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={20} color={COLORS.info} />
        <Text style={styles.infoText}>
          You can add more team members and details after creating the event
        </Text>
      </View>
    </View>
  );

  // Step 3: Budget
  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Ionicons name="cash-outline" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Budget (Optional)</Text>
        <Text style={styles.stepSubtitle}>Set your event budget</Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Budget</Text>
        <Input
          placeholder="e.g., 50000000"
          value={budget}
          onChangeText={setBudget}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={20} color={COLORS.info} />
        <Text style={styles.infoText}>
          Budget is optional and can be updated later. Enter amount in Rupiah (IDR)
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Event Summary</Text>
        
        <View style={styles.summaryRow}>
          <Ionicons name="calendar" size={20} color={COLORS.textSecondary} />
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>Event Name</Text>
            <Text style={styles.summaryValue}>{name || '-'}</Text>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <Ionicons name="time" size={20} color={COLORS.textSecondary} />
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>Date Range</Text>
            <Text style={styles.summaryValue}>
              {startDate && endDate ? `${startDate} to ${endDate}` : '-'}
            </Text>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <Ionicons name="location" size={20} color={COLORS.textSecondary} />
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>Location</Text>
            <Text style={styles.summaryValue}>{location || 'Not specified'}</Text>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <Ionicons name="wallet" size={20} color={COLORS.textSecondary} />
          <View style={styles.summaryContent}>
            <Text style={styles.summaryLabel}>Budget</Text>
            <Text style={styles.summaryValue}>
              {budget ? `Rp ${parseFloat(budget).toLocaleString('id-ID')}` : 'Not set'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header with gradient */}
      <LinearGradient
        colors={[COLORS.primary, '#5DC7FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.textWhite} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create New Event</Text>
          <View style={styles.placeholder} />
        </View>

        {renderProgressIndicator()}
      </LinearGradient>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
      </ScrollView>

      {/* Footer buttons */}
      <View style={styles.footer}>
        {currentStep < 3 ? (
          <>
            <TouchableOpacity
              onPress={handleBack}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Back</Text>
            </TouchableOpacity>
            <View style={styles.primaryButton}>
              <Button
                title="Next"
                onPress={handleNext}
              />
            </View>
          </>
        ) : (
          <>
            <TouchableOpacity
              onPress={handleBack}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Back</Text>
            </TouchableOpacity>
            <View style={styles.primaryButton}>
              <Button
                title="Create Event"
                onPress={handleCreateEvent}
                loading={loading}
              />
            </View>
          </>
        )}
      </View>

      {/* Date Pickers */}
      {showStartDatePicker && (
        <DateTimePicker
          value={startDate || new Date()}
          mode="date"
          display="default"
          onChange={handleStartDateChange}
          minimumDate={new Date()}
        />
      )}

      {showEndDatePicker && (
        <DateTimePicker
          value={endDate || startDate || new Date()}
          mode="date"
          display="default"
          onChange={handleEndDateChange}
          minimumDate={startDate || new Date()}
        />
      )}

      {/* Leader Selection Modal */}
      <Modal
        visible={showLeaderModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLeaderModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Event Leader</Text>
              <TouchableOpacity
                onPress={() => setShowLeaderModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.contactsList}>
              {contacts.map((contact) => (
                <TouchableOpacity
                  key={contact.id}
                  style={[
                    styles.contactItem,
                    leader === contact.id && styles.contactItemSelected,
                  ]}
                  onPress={() => handleLeaderSelect(contact.id)}
                >
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactEmail}>{contact.email}</Text>
                  </View>
                  {leader === contact.id && (
                    <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: 50,
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  placeholder: {
    width: 40,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  progressItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDotActive: {
    backgroundColor: COLORS.textWhite,
  },
  progressDotText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.textWhite,
  },
  progressDotTextActive: {
    color: COLORS.primary,
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginHorizontal: 4,
  },
  progressLineActive: {
    backgroundColor: COLORS.textWhite,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  stepContainer: {
    flex: 1,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  stepTitle: {
    fontSize: FONT_SIZE.xxl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  stepSubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  inputContainer: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    padding: SPACING.md,
    borderRadius: 12,
    marginTop: SPACING.md,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.info,
    marginLeft: SPACING.sm,
  },
  summaryCard: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
    padding: SPACING.lg,
    marginTop: SPACING.lg,
  },
  summaryTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  summaryContent: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  summaryLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  secondaryButton: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  primaryButton: {
    flex: 1,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.inputBg,
  },
  dateInputError: {
    borderColor: COLORS.danger,
  },
  dateText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    flex: 1,
  },
  datePlaceholder: {
    color: COLORS.placeholder,
  },
  errorText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.danger,
    marginTop: SPACING.xs,
  },
  leaderInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.inputBg,
  },
  leaderText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  contactsList: {
    maxHeight: 400,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  contactItemSelected: {
    backgroundColor: '#EFF6FF',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  contactEmail: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
