import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { CreateTimelineData } from '../../types/section.types';

interface AddTimelineItemModalProps {
  visible: boolean;
  onClose: () => void;
  onAddTimelineItem: (timelineData: CreateTimelineData) => void;
  initialData?: Partial<CreateTimelineData>;
}

const EVENT_TYPES = [
  { value: 'meeting', label: 'Meeting', icon: 'people' },
  { value: 'deadline', label: 'Deadline', icon: 'alarm' },
  { value: 'activity', label: 'Activity', icon: 'game-controller' },
  { value: 'milestone', label: 'Milestone', icon: 'flag' },
  { value: 'other', label: 'Other', icon: 'ellipse' },
] as const;

type EventType = typeof EVENT_TYPES[number]['value'];

export const AddTimelineItemModal = ({
  visible,
  onClose,
  onAddTimelineItem,
  initialData,
}: AddTimelineItemModalProps) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [startDate, setStartDate] = useState(initialData?.start_date || new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(initialData?.end_date);
  const [location, setLocation] = useState(initialData?.location || '');
  const [eventType, setEventType] = useState<EventType>(initialData?.event_type || 'meeting');
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const initialD = initialData?.start_date ? new Date(initialData.start_date) : new Date();
  const [calendarMonth, setCalendarMonth] = useState(initialD.getMonth());
  const [calendarYear, setCalendarYear] = useState(initialD.getFullYear());

  const handleSubmit = () => {
    if (!title.trim()) return;

    onAddTimelineItem({
      title: title.trim(),
      description: description.trim() || undefined,
      start_date: startDate,
      end_date: endDate,
      location: location.trim() || undefined,
      event_type: eventType,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setStartDate(new Date());
    setEndDate(undefined);
    setLocation('');
    setEventType('meeting');
    onClose();
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setStartDate(new Date());
    setEndDate(undefined);
    setLocation('');
    setEventType('meeting');
    onClose();
  };

  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const daysInMonth = (year: number, month: number) => {
    const feb = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
    const arr = [31, feb, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return arr[month];
  };
  const firstDayIndex = (year: number, month: number) => new Date(year, month, 1).getDay();
  const handleSelectDay = (day: number) => {
    const d = new Date(calendarYear, calendarMonth, day);
    setStartDate(d);
    if (endDate && endDate < d) {
      setEndDate(undefined);
    }
  };
  const gotoPrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear(calendarYear - 1);
    } else {
      setCalendarMonth(calendarMonth - 1);
    }
  };
  const gotoNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear(calendarYear + 1);
    } else {
      setCalendarMonth(calendarMonth + 1);
    }
  };

  const handleEndDateChange = (event: any, selectedDate?: Date) => {
    setShowEndDatePicker(false);
    if (selectedDate) {
      setEndDate(selectedDate);
    }
  };

  const getEventTypeColor = (type: EventType) => {
    const colorMap = {
      meeting: COLORS.primary,
      deadline: COLORS.danger,
      activity: COLORS.success,
      milestone: COLORS.info,
      other: COLORS.warning,
    };
    return colorMap[type];
  };

  const selectedEventTypeData = EVENT_TYPES.find(type => type.value === eventType);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={handleClose}
        />
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Add Timeline Event</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: SPACING.md }}
          >
            {/* Event Details */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Event Details</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Title *</Text>
                <TextInput
                  style={styles.textInput}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Enter event title"
                  placeholderTextColor={COLORS.textSecondary}
                  maxLength={100}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Description</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter event description (optional)"
                  placeholderTextColor={COLORS.textSecondary}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Start Date *</Text>
                <View style={styles.calendarHeader}>
                  <TouchableOpacity style={styles.navButton} onPress={gotoPrevMonth}>
                    <Ionicons name="chevron-back" size={18} color={COLORS.text} />
                  </TouchableOpacity>
                  <Text style={styles.calendarTitle}>{monthNames[calendarMonth]} {calendarYear}</Text>
                  <TouchableOpacity style={styles.navButton} onPress={gotoNextMonth}>
                    <Ionicons name="chevron-forward" size={18} color={COLORS.text} />
                  </TouchableOpacity>
                </View>
                <View style={styles.yearSelectRow}>
                  <Text style={styles.yearLabel}>Year</Text>
                  <TextInput
                    style={styles.yearInput}
                    value={String(calendarYear)}
                    onChangeText={(t) => {
                      const v = parseInt(t.replace(/[^0-9]/g, ''));
                      if (!isNaN(v) && v > 0) {
                        setCalendarYear(v);
                      }
                    }}
                    keyboardType="numeric"
                    maxLength={4}
                  />
                </View>
                <View style={styles.weekHeader}>
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((w) => (
                    <Text key={w} style={styles.weekHeaderText}>{w}</Text>
                  ))}
                </View>
                <View style={styles.calendarGrid}>
                  {Array.from({length: firstDayIndex(calendarYear, calendarMonth)}).map((_, i) => (
                    <View key={`blank-${i}`} style={styles.dayCell} />
                  ))}
                  {Array.from({length: daysInMonth(calendarYear, calendarMonth)}).map((_, i) => {
                    const day = i + 1;
                    const isSelected = startDate.getFullYear() === calendarYear && startDate.getMonth() === calendarMonth && startDate.getDate() === day;
                    return (
                      <TouchableOpacity
                        key={`day-${day}`}
                        style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                        onPress={() => handleSelectDay(day)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>{day}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>End Date (optional)</Text>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => setShowEndDatePicker(true)}
                >
                  <Text style={styles.dateButtonText}>
                    {endDate
                      ? endDate.toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'Not set'
                    }
                  </Text>
                  <Ionicons name="calendar" size={20} color={COLORS.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Location</Text>
                <TextInput
                  style={styles.textInput}
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Enter location (optional)"
                  placeholderTextColor={COLORS.textSecondary}
                  maxLength={200}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Event Type</Text>
                <View style={styles.eventTypeGrid}>
                  {EVENT_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.eventTypeCard,
                        eventType === type.value && styles.eventTypeCardSelected,
                        { borderColor: getEventTypeColor(type.value) }
                      ]}
                      onPress={() => setEventType(type.value)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={type.icon as any}
                        size={20}
                        color={eventType === type.value ? COLORS.textWhite : getEventTypeColor(type.value)}
                      />
                      <Text style={[
                        styles.eventTypeText,
                        eventType === type.value && styles.eventTypeTextSelected,
                        { color: eventType === type.value ? COLORS.textWhite : getEventTypeColor(type.value) }
                      ]}>
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Preview */}
            {title && (
              <View style={styles.previewCard}>
                <View style={styles.previewHeader}>
                  <Ionicons
                    name={selectedEventTypeData?.icon as any}
                    size={20}
                    color={getEventTypeColor(eventType)}
                  />
                  <Text style={styles.previewTitle}>{title}</Text>
                  <View style={[styles.eventTypeBadge, { backgroundColor: getEventTypeColor(eventType) + '20' }]}>
                    <Text style={[styles.eventTypeBadgeText, { color: getEventTypeColor(eventType) }]}>
                      {selectedEventTypeData?.label}
                    </Text>
                  </View>
                </View>

                {description && (
                  <Text style={styles.previewDescription}>{description}</Text>
                )}

                <View style={styles.previewMeta}>
                  <Text style={styles.previewDate}>
                    {startDate.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                    {endDate && ` - ${endDate.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}`}
                  </Text>
                  {location && (
                    <Text style={styles.previewLocation}>📍 {location}</Text>
                  )}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleClose}
              activeOpacity={0.7}
            >
              <Text style={[styles.buttonText, { color: COLORS.text }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.button,
                styles.addButton,
                (!title.trim()) && styles.buttonDisabled
              ]}
              onPress={handleSubmit}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={18} color={COLORS.textWhite} />
              <Text style={styles.addButtonText}>Add Event</Text>
            </TouchableOpacity>
          </View>

          {/* Date Pickers */}

        {showEndDatePicker && (
          <DateTimePicker
            value={endDate || startDate}
            mode="date"
            display="default"
            onChange={handleEndDateChange}
            minimumDate={startDate}
          />
        )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  overlayTouchable: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    width: "90%",
    height: 650,
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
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
  textInput: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  eventTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  eventTypeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: COLORS.backgroundSecondary,
    minWidth: 100,
    justifyContent: 'center',
  },
  eventTypeCardSelected: {
    backgroundColor: COLORS.primary,
  },
  eventTypeText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    marginLeft: SPACING.xs,
  },
  eventTypeTextSelected: {
    color: COLORS.textWhite,
  },
  previewCard: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
    marginBottom: SPACING.lg,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  previewTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginLeft: SPACING.xs,
    flex: 1,
  },
  eventTypeBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.xs,
  },
  eventTypeBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
  },
  previewDescription: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginBottom: SPACING.sm,
  },
  previewMeta: {
    marginTop: SPACING.sm,
  },
  previewDate: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  previewLocation: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  calendarTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  navButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
  },
  yearSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  yearLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  yearInput: {
    width: 70,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.xs,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    textAlign: 'center',
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  weekHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dayCell: {
    width: '13.6%',
    aspectRatio: 1,
    borderRadius: BORDER_RADIUS.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dayCellSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  dayTextSelected: {
    color: COLORS.textWhite,
  },
  buttonContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.sm,
    marginHorizontal: SPACING.xs,
  },
  cancelButton: {
    backgroundColor: COLORS.backgroundSecondary,
  },
  addButton: {
    backgroundColor: COLORS.primary,
  },
  buttonDisabled: {
    backgroundColor: COLORS.border,
  },
  buttonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
  },
  addButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
});
