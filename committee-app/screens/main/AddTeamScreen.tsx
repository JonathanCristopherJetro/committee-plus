import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';

export const AddTeamScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const { eventId } = route.params;

  const [activeOption, setActiveOption] = useState<'member' | 'division' | 'role'>('member');

  // Options data
  const options = [
    {
      id: 'member',
      title: 'Add New Member',
      subtitle: 'Invite members to join your event team',
      icon: 'person-add',
    },
    {
      id: 'division',
      title: 'Add New Division',
      subtitle: 'Create a new division for your event',
      icon: 'business',
    },
    {
      id: 'role',
      title: 'Add New Role',
      subtitle: 'Define new roles for your team',
      icon: 'briefcase',
    },
  ];

  const handleOptionSelect = (optionId: 'member' | 'division' | 'role') => {
    setActiveOption(optionId);
    
    // Navigate to appropriate screen based on selection
    switch (optionId) {
      case 'member':
        // For now, we'll just show an alert, but this would navigate to member invite screen
        Alert.alert('Add Member', 'This would open the member invitation screen');
        break;
      case 'division':
        // This would navigate to division creation screen
        Alert.alert('Add Division', 'This would open the division creation screen');
        break;
      case 'role':
        // This would navigate to role creation screen
        Alert.alert('Add Role', 'This would open the role creation screen');
        break;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add to Team</Text>
        <View style={{ width: 40 }} /> {/* Spacer for alignment */}
      </View>

      {/* Content */}
      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>What would you like to add?</Text>
        <Text style={styles.subtitle}>Choose an option to add to your event team</Text>

        {/* Options */}
        <View style={styles.optionsContainer}>
          {options.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.optionCard,
                activeOption === option.id && styles.activeOptionCard
              ]}
              onPress={() => handleOptionSelect(option.id as any)}
            >
              <View style={styles.optionIconContainer}>
                <Ionicons 
                  name={option.icon as any} 
                  size={24} 
                  color={activeOption === option.id ? COLORS.textWhite : COLORS.primary} 
                />
              </View>
              <View style={styles.optionTextContainer}>
                <Text style={[
                  styles.optionTitle,
                  activeOption === option.id && styles.activeOptionTitle
                ]}>
                  {option.title}
                </Text>
                <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
              </View>
              <View style={[
                styles.radioButton,
                activeOption === option.id && styles.activeRadioButton
              ]}>
                {activeOption === option.id && (
                  <View style={styles.radioInnerCircle} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleOptionSelect(activeOption)}
        >
          <Text style={styles.actionButtonText}>Continue</Text>
          <Ionicons name="arrow-forward" size={20} color={COLORS.textWhite} />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.textWhite,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  optionsContainer: {
    marginBottom: SPACING.xl,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeOptionCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '0A', // 10% opacity
  },
  optionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '1A', // 10% opacity
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.lg,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  activeOptionTitle: {
    color: COLORS.primary,
  },
  optionSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeRadioButton: {
    borderColor: COLORS.primary,
  },
  radioInnerCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  actionButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
});

export default AddTeamScreen;