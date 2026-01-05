import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';

interface EventOption {
  id: string;
  name: string;
}

interface DateFilterModalProps {
  visible: boolean;
  onClose: () => void;
  selectedFilters: string[];
  onApplyFilter: (filters: string[]) => void;
  userEvents?: EventOption[];
}

const FILTER_OPTIONS = [
  { id: 'today', label: 'Today', icon: 'today-outline' },
  { id: 'yesterday', label: 'Yesterday', icon: 'time-outline' },
  { id: 'this-week', label: 'This Week', icon: 'calendar-outline' },
  { id: 'last-week', label: 'Last Week', icon: 'calendar-outline' },
  { id: 'this-month', label: 'This Month', icon: 'calendar-outline' },
  { id: 'last-month', label: 'Last Month', icon: 'calendar-outline' },
  { id: 'custom', label: 'Custom Range', icon: 'calendar-sharp' },
];

export const DateFilterModal: React.FC<DateFilterModalProps> = ({
  visible,
  onClose,
  selectedFilters,
  onApplyFilter,
  userEvents = [],
}) => {
  const [tempFilters, setTempFilters] = React.useState<string[]>(selectedFilters);

  React.useEffect(() => {
    setTempFilters(selectedFilters);
  }, [selectedFilters]);

  const toggleFilter = (filterId: string) => {
    setTempFilters(prev => {
      // Remove "Today" if selecting another date filter
      const dateFilters = FILTER_OPTIONS.map(opt => opt.label);
      const isDateFilter = dateFilters.includes(filterId);
      
      if (isDateFilter) {
        // Remove other date filters when selecting a new one
        const filtered = prev.filter(f => !dateFilters.includes(f));
        return prev.includes(filterId) ? filtered : [...filtered, filterId];
      }
      
      return prev.includes(filterId)
        ? prev.filter(f => f !== filterId)
        : [...prev, filterId];
    });
  };

  const handleApply = () => {
    onApplyFilter(tempFilters);
    onClose();
  };

  const handleReset = () => {
    setTempFilters(['Today']);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity 
        style={styles.overlay} 
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalContent}>
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.title}>Filter Activities</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Date Range Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Date Range</Text>
                  <View style={styles.optionsContainer}>
                    {FILTER_OPTIONS.map((option) => {
                      const isSelected = tempFilters.includes(option.label);
                      return (
                        <TouchableOpacity
                          key={option.id}
                          style={[
                            styles.optionItem,
                            isSelected && styles.optionItemSelected,
                          ]}
                          onPress={() => toggleFilter(option.label)}
                        >
                          <View style={styles.optionLeft}>
                            <Ionicons 
                              name={option.icon as any} 
                              size={20} 
                              color={isSelected ? COLORS.primary : COLORS.textSecondary} 
                            />
                            <Text style={[
                              styles.optionText,
                              isSelected && styles.optionTextSelected,
                            ]}>
                              {option.label}
                            </Text>
                          </View>
                          {isSelected && (
                            <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Events Section */}
                {userEvents && userEvents.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Events</Text>
                    <View style={styles.optionsContainer}>
                      <TouchableOpacity
                        style={[
                          styles.optionItem,
                          tempFilters.includes('All Events') && styles.optionItemSelected,
                        ]}
                        onPress={() => toggleFilter('All Events')}
                      >
                        <View style={styles.optionLeft}>
                          <Ionicons 
                            name="calendar" 
                            size={20} 
                            color={tempFilters.includes('All Events') ? COLORS.primary : COLORS.textSecondary} 
                          />
                          <Text style={[
                            styles.optionText,
                            tempFilters.includes('All Events') && styles.optionTextSelected,
                          ]}>
                            All Events
                          </Text>
                        </View>
                        {tempFilters.includes('All Events') && (
                          <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                        )}
                      </TouchableOpacity>
                      
                      {userEvents.map((event) => {
                        const isSelected = tempFilters.includes(`Event: ${event.name}`);
                        return (
                          <TouchableOpacity
                            key={event.id}
                            style={[
                              styles.optionItem,
                              isSelected && styles.optionItemSelected,
                            ]}
                            onPress={() => toggleFilter(`Event: ${event.name}`)}
                          >
                            <View style={styles.optionLeft}>
                              <Ionicons 
                                name="calendar-outline" 
                                size={20} 
                                color={isSelected ? COLORS.primary : COLORS.textSecondary} 
                              />
                              <Text 
                                style={[
                                  styles.optionText,
                                  isSelected && styles.optionTextSelected,
                                ]}
                                numberOfLines={1}
                              >
                                {event.name}
                              </Text>
                            </View>
                            {isSelected && (
                              <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Footer Actions */}
              <View style={styles.footer}>
                <TouchableOpacity 
                  style={styles.resetButton} 
                  onPress={handleReset}
                >
                  <Text style={styles.resetButtonText}>Reset</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.applyButton} 
                  onPress={handleApply}
                >
                  <Text style={styles.applyButtonText}>Apply Filter</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
    padding: SPACING.md, // Padding dari edge layar
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg + 8, // Rounded semua corner (top & bottom)
    maxHeight: '70%', // Lebih kecil dari 80%
    paddingBottom: SPACING.lg,
    overflow: 'hidden', // Ensure content respects border radius
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    maxHeight: 400,
  },
  section: {
    padding: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  optionsContainer: {
    gap: SPACING.xs,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionItemSelected: {
    backgroundColor: COLORS.primary + '10',
    borderColor: COLORS.primary,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  optionText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  optionTextSelected: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  footer: {
    flexDirection: 'row',
    padding: SPACING.lg,
    gap: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  resetButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  resetButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  applyButton: {
    flex: 2,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  applyButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
});
