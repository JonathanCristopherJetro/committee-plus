import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { CreateDocumentData } from '../../types/section.types';

interface AddDocumentModalProps {
  visible: boolean;
  onClose: () => void;
  onAddDocument: (documentData: CreateDocumentData) => void;
  initialData?: Partial<CreateDocumentData>;
}

const SUPPORTED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
];

export const AddDocumentModal = ({
  visible,
  onClose,
  onAddDocument,
  initialData,
}: AddDocumentModalProps) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [externalLink, setExternalLink] = useState(initialData?.external_link || '');
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [useFileUpload, setUseFileUpload] = useState(false);

  const handleSubmit = () => {
    if (!title.trim() || (!externalLink.trim() && !selectedFile)) return;

    onAddDocument({
      title: title.trim(),
      description: description.trim() || undefined,
      external_link: externalLink.trim() || undefined,
      file: selectedFile,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setExternalLink('');
    setSelectedFile(null);
    setUseFileUpload(false);
    onClose();
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setExternalLink('');
    setSelectedFile(null);
    setUseFileUpload(false);
    onClose();
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: SUPPORTED_FILE_TYPES,
        copyToCacheDirectory: true,
      });

      if (result.assets && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.size && asset.size > 10 * 1024 * 1024) { // 10MB limit
          Alert.alert('File too large', 'Please select a file smaller than 10MB');
          return;
        }

        setSelectedFile({
          name: asset.name || 'Unknown file',
          type: asset.mimeType,
          size: asset.size,
          uri: asset.uri,
        });
        setUseFileUpload(true);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setUseFileUpload(false);
  };

  const toggleInputMethod = () => {
    if (useFileUpload && externalLink.trim()) {
      Alert.alert(
        'Switch Input Method',
        'Switching will clear your file selection. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            onPress: () => {
              setSelectedFile(null);
              setUseFileUpload(false);
            }
          },
        ]
      );
    } else if (!useFileUpload && selectedFile) {
      Alert.alert(
        'Switch Input Method',
        'Switching will clear your external link. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            onPress: () => {
              setExternalLink('');
              setUseFileUpload(true);
            }
          },
        ]
      );
    } else {
      setUseFileUpload(!useFileUpload);
      if (useFileUpload) {
        setExternalLink('');
      } else {
        setSelectedFile(null);
      }
    }
  };

  const getFileSizeDisplay = (size?: number) => {
    if (!size) return '';
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    } else {
      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    }
  };

  const getFileIcon = (mimeType?: string) => {
    if (!mimeType) return 'document';
    if (mimeType.includes('pdf')) return 'document-text';
    if (mimeType.includes('word')) return 'document-text';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'document-text';
    if (mimeType.includes('text')) return 'document-text';
    return 'document';
  };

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
            <Text style={styles.title}>Add Document</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: SPACING.md }}
          >
            {/* Document Details */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Document Details</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Title *</Text>
                <TextInput
                  style={styles.textInput}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Enter document title"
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
                  placeholder="Enter document description (optional)"
                  placeholderTextColor={COLORS.textSecondary}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                />
              </View>
            </View>

            {/* File Source Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Document Source</Text>

              <View style={styles.methodToggle}>
                <TouchableOpacity
                  style={[styles.methodButton, !useFileUpload && styles.methodButtonActive]}
                  onPress={toggleInputMethod}
                  disabled={!useFileUpload}
                >
                  <Ionicons
                    name="link"
                    size={20}
                    color={!useFileUpload ? COLORS.textWhite : COLORS.primary}
                  />
                  <Text style={[styles.methodText, !useFileUpload && styles.methodTextActive]}>
                    External Link
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.methodButton, useFileUpload && styles.methodButtonActive]}
                  onPress={toggleInputMethod}
                  disabled={useFileUpload}
                >
                  <Ionicons
                    name="cloud-upload"
                    size={20}
                    color={useFileUpload ? COLORS.textWhite : COLORS.primary}
                  />
                  <Text style={[styles.methodText, useFileUpload && styles.methodTextActive]}>
                    File Upload
                  </Text>
                </TouchableOpacity>
              </View>

              {!useFileUpload ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>External Link *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={externalLink}
                    onChangeText={setExternalLink}
                    placeholder="https://example.com/document.pdf"
                    placeholderTextColor={COLORS.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                  />
                  <Text style={styles.helperText}>
                    Enter a URL to an external document or file
                  </Text>
                </View>
              ) : (
                <View style={styles.fileUploadSection}>
                  {!selectedFile ? (
                    <TouchableOpacity
                      style={styles.filePickerButton}
                      onPress={pickDocument}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="cloud-upload" size={32} color={COLORS.primary} />
                      <Text style={styles.filePickerTitle}>Select File</Text>
                      <Text style={styles.filePickerSubtitle}>
                        PDF, Word, Excel, or Text files (max 10MB)
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.filePreview}>
                      <View style={styles.fileIcon}>
                        <Ionicons
                          name={getFileIcon(selectedFile.type)}
                          size={24}
                          color={COLORS.primary}
                        />
                      </View>

                      <View style={styles.fileInfo}>
                        <Text style={styles.fileName} numberOfLines={1}>
                          {selectedFile.name}
                        </Text>
                        <Text style={styles.fileSize}>
                          {getFileSizeDisplay(selectedFile.size)}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={styles.removeFileButton}
                        onPress={removeFile}
                      >
                        <Ionicons name="close-circle" size={24} color={COLORS.danger} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Preview */}
            {title && (externalLink.trim() || selectedFile) && (
              <View style={styles.previewCard}>
                <View style={styles.previewHeader}>
                  <Ionicons name="document-text" size={20} color={COLORS.warning} />
                  <Text style={styles.previewTitle}>{title}</Text>
                </View>

                {description && (
                  <Text style={styles.previewDescription}>{description}</Text>
                )}

                <View style={styles.previewMeta}>
                  {selectedFile ? (
                    <Text style={styles.previewFile}>
                      📄 {selectedFile.name} ({getFileSizeDisplay(selectedFile.size)})
                    </Text>
                  ) : (
                    <TouchableOpacity style={styles.previewLink}>
                      <Ionicons name="link" size={14} color={COLORS.primary} />
                      <Text style={styles.previewLinkText}>{externalLink}</Text>
                    </TouchableOpacity>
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
                (!title.trim() || (!externalLink.trim() && !selectedFile)) && styles.buttonDisabled
              ]}
              onPress={handleSubmit}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={18} color={COLORS.textWhite} />
              <Text style={styles.addButtonText}>Add Document</Text>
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
  methodToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    marginBottom: SPACING.md,
  },
  methodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: 'transparent',
  },
  methodButtonActive: {
    backgroundColor: COLORS.primary,
  },
  methodText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
  },
  methodTextActive: {
    color: COLORS.textWhite,
  },
  helperText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  fileUploadSection: {
    marginBottom: SPACING.md,
  },
  filePickerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  filePickerTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  filePickerSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  filePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  fileSize: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  removeFileButton: {
    padding: SPACING.xs,
  },
  previewCard: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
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
    color: COLORS.warning,
    marginLeft: SPACING.xs,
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
  previewFile: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  previewLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewLinkText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
    textDecorationLine: 'underline',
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
