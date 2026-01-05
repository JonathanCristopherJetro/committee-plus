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
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { SectionType } from '../../types/section.types';

interface AddSectionModalProps {
  visible: boolean;
  onClose: () => void;
  onAddSection: (sectionData: {
    type: SectionType;
    title: string;
    description?: string;
  }) => void;
}

const SECTION_TYPES = [
  {
    type: 'timeline' as SectionType,
    title: 'Timeline',
    description: 'Schedule events and deadlines',
    icon: 'calendar',
    color: COLORS.primary,
  },
  {
    type: 'documents' as SectionType,
    title: 'Document',
    description: 'Upload files and share links',
    icon: 'document-text',
    color: COLORS.success,
  },
  {
    type: 'notes' as SectionType,
    title: 'Notes',
    description: 'Add custom notes and information',
    icon: 'pencil',
    color: COLORS.warning,
  },
  {
    type: 'milestone' as SectionType,
    title: 'Milestones',
    description: 'Track key project milestones and progress',
    icon: 'flag',
    color: COLORS.info,
  },
];

export const AddSectionModal = ({
  visible,
  onClose,
  onAddSection,
}: AddSectionModalProps) => {
  const [selectedType, setSelectedType] = useState<SectionType>('timeline');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = () => {
    if (!title.trim()) return;

    onAddSection({
      type: selectedType,
      title: title.trim(),
      description: description.trim() || undefined,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setSelectedType('timeline');
    onClose();
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setSelectedType('timeline');
    onClose();
  };

  const selectedTypeData = SECTION_TYPES.find(type => type.type === selectedType);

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
            <Text style={styles.title}>Add New Section</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: SPACING.md }}
          >
            {/* Section Type Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Section Type</Text>
              <View style={styles.typeGrid}>
                {SECTION_TYPES.map((type) => {

                  return (
                    <TouchableOpacity
                      key={type.type}
                      style={[
                        styles.typeCard,
                        selectedType === type.type && styles.typeCardSelected,
                        { borderColor: type.color }
                      ]}
                      onPress={() => setSelectedType(type.type)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.typeIcon, { backgroundColor: type.color + '20' }]}>
                        <Ionicons name={type.icon as any} size={24} color={type.color} />
                      </View>
                      <Text style={[styles.typeTitle, { color: type.color }]}>{type.title}</Text>
                      <Text style={styles.typeDescription}>{type.description}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Section Details</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Title *</Text>
                <TextInput
                  style={styles.textInput}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Enter section title"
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
                  placeholder="Enter section description (optional)"
                  placeholderTextColor={COLORS.textSecondary}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                />
              </View>
            </View>

            {/* Preview */}
            {selectedTypeData && title && (
              <View style={[styles.previewCard, { borderLeftColor: selectedTypeData.color }]}>
                <View style={styles.previewHeader}>
                  <Ionicons name={selectedTypeData.icon as any} size={20} color={selectedTypeData.color} />
                  <Text style={[styles.previewTitle, { color: selectedTypeData.color }]}>{title}</Text>
                </View>
                {description && (
                  <Text style={styles.previewDescription}>{description}</Text>
                )}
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
                (!title.trim() || !selectedType) && styles.buttonDisabled
              ]}
              onPress={handleSubmit}
              disabled={!title.trim() || !selectedType}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={18} color={COLORS.textWhite} />
              <Text style={styles.addButtonText}>Add Section</Text>
            </TouchableOpacity>
          </View>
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
    height: 600, // Fixed height instead of maxHeight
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
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  typeCard: {
    width: "48%",
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  typeCardSelected: {
    backgroundColor: COLORS.textWhite,
    borderColor: COLORS.primary,
  },
  typeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  typeTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    marginBottom: SPACING.xs,
    textAlign: "center",
  },
  typeDescription: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 16,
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
  previewCard: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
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
    marginLeft: SPACING.xs,
  },
  previewDescription: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 16,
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

export default AddSectionModal;
