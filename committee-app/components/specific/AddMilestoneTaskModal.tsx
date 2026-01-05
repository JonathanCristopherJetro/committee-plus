import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { TaskStatus, TaskPriority } from '../../types/database.types';
import * as milestoneService from '../../services/milestoneService';
import * as activityService from '../../services/activityService';
import * as notificationService from '../../services/notificationService';

interface AddMilestoneTaskModalProps {
  visible: boolean;
  onClose: () => void;
  eventId: string;
  milestoneId: string;
  milestoneTitle: string;
  onSave: (taskData: any) => void;
  eventMembers: any[];
  divisions: any[];
  editingTask?: any;
}

export const AddMilestoneTaskModal: React.FC<AddMilestoneTaskModalProps> = ({
  visible,
  onClose,
  eventId,
  milestoneId,
  milestoneTitle,
  onSave,
  eventMembers,
  divisions,
  editingTask,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('staff');

  // Get current user info
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
        
        // Get user role from eventMembers
        const currentMember = eventMembers.find(m => m.user_id === user.id);
        if (currentMember) {
          setCurrentUserRole(currentMember.role);
          console.log('🔐 [ASSIGN] Current user role:', currentMember.role);
        }
      }
    };
    
    if (visible) {
      getCurrentUser();
    }
  }, [visible, eventMembers]);

  // Reset form when modal opens
  useEffect(() => {
    if (visible) {
      if (editingTask) {
        // Load editing task data
        setTitle(editingTask.title || '');
        setDescription(editingTask.description || '');
        setPriority(editingTask.priority || 'medium');
        setDueDate(editingTask.due_date ? new Date(editingTask.due_date) : new Date());
        setSelectedAssignees(editingTask.assigned_user_id ? [editingTask.assigned_user_id] : []);
      } else {
        // Reset for new task
        setTitle('');
        setDescription('');
        setPriority('medium');
        setDueDate(new Date());
        setSelectedAssignees([]);
      }
    }
  }, [visible, editingTask]);

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDueDate(selectedDate);
    }
  };

  const toggleAssignee = (userId: string) => {
    setSelectedAssignees(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Please enter a task title');
      return;
    }

    if (selectedAssignees.length === 0) {
      Alert.alert('Validation Error', 'Please assign this task to at least one person');
      return;
    }

    setLoading(true);

    try {
      if (editingTask) {
        // UPDATE existing task
        console.log('✏️ [MODAL] Updating task:', editingTask.id);
        
        const { error } = await supabase
          .from('task_items')
          .update({
            title: title.trim(),
            description: description.trim() || null,
            priority: priority,
            due_date: dueDate.toISOString(),
            assigned_user_id: selectedAssignees[0],
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingTask.id);

        if (error) throw error;

        Alert.alert('Success', 'Task updated successfully');
        onSave({ ...editingTask, title, description, priority, due_date: dueDate });
        onClose();
      } else {
        // CREATE new task
        console.log('➕ [MODAL] Creating new task');
        
        // Get current user info
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        // Check if milestone has any sub-milestones
        const subMilestones = await milestoneService.getSubMilestones(milestoneId);

        let subMilestoneId: string;

        if (!subMilestones || subMilestones.length === 0) {
          console.log('🎯 [TASK MODAL] No sub-milestones found, creating new one for milestone:', milestoneId, milestoneTitle);
          const newSubMilestone = await milestoneService.createSubMilestone({
            milestoneId: milestoneId,
            title: `${milestoneTitle} Tasks`, // Default title based on milestone
          });
          console.log('✅ [TASK MODAL] Successfully created sub-milestone:', newSubMilestone);
          subMilestoneId = newSubMilestone.id;
        } else {
          subMilestoneId = subMilestones[0].id;
        }

        // Create the task using the service
        const taskData = await milestoneService.createTask({
          subMilestoneId: subMilestoneId,
          title: title.trim(),
          description: description.trim() || undefined,
          assignedUserId: selectedAssignees[0], // First assignee as primary
          priority: priority,
          dueDate: dueDate,
        });

        // Get assigned user info
        const assignedMember = eventMembers.find(m => m.user_id === selectedAssignees[0]);
        const assignedUserName = assignedMember?.profiles?.full_name || 'Unknown User';

        // Get current user info
        const currentMember = eventMembers.find(m => m.user_id === user.id);
        const currentUserName = currentMember?.profiles?.full_name || 'Unknown User';

        // Log activity to activity_logs
        await activityService.logTaskCreated({
          event_id: eventId,
          user_id: user.id,
          task_id: taskData.id,
          task_title: title.trim(),
          milestone_title: milestoneTitle,
          assigned_to: selectedAssignees[0],
          assigned_to_name: assignedUserName,
        });

        // Send notification to assigned user (if not assigning to self)
        if (selectedAssignees[0] !== user.id) {
          // Get event title
          const { data: eventData } = await supabase
            .from('events')
            .select('title')
            .eq('id', eventId)
            .single();

          await notificationService.notifyTaskAssigned({
            assigned_user_id: selectedAssignees[0],
            task_id: taskData.id,
            task_title: title.trim(),
            event_id: eventId,
            event_title: eventData?.title || 'Event',
            assigner_name: currentUserName,
          });

          console.log('✅ [MODAL] Notification sent to:', assignedUserName);
        }

        onSave(taskData);
        Alert.alert('Success', 'Task created successfully');
        onClose();
      }
    } catch (error) {
      console.error('❌ [MODAL] Error saving task:', error);
      Alert.alert('Error', editingTask ? 'Failed to update task' : 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  const priorityOptions: { value: TaskPriority; label: string; color: string }[] = [
    { value: 'low', label: 'Low', color: COLORS.success },
    { value: 'medium', label: 'Medium', color: COLORS.warning },
    { value: 'high', label: 'High', color: COLORS.danger },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>
              {editingTask ? 'Edit Task' : 'Add Task to Milestone'}
            </Text>
            <Text style={styles.headerSubtitle}>{milestoneTitle}</Text>
          </View>
          <TouchableOpacity
            onPress={handleSave}
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            disabled={loading}
          >
            <Text style={[styles.saveButtonText, loading && styles.saveButtonTextDisabled]}>
              {loading ? (editingTask ? 'Updating...' : 'Creating...') : (editingTask ? 'Update' : 'Create')}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Task Title */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>What's the task?</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Prepare opening speech"
              placeholderTextColor={COLORS.textSecondary}
            />
          </View>

          {/* Simple Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Details (optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Any additional details or requirements"
              placeholderTextColor={COLORS.textSecondary}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Priority - Simpler */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Priority Level</Text>
            <View style={styles.priorityContainer}>
              {priorityOptions.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.priorityChip,
                    priority === option.value && styles.priorityChipSelected
                  ]}
                  onPress={() => setPriority(option.value)}
                >
                  <Text style={[
                    styles.priorityChipText,
                    priority === option.value && styles.priorityChipTextSelected,
                    { color: option.value === 'high' ? COLORS.danger : option.value === 'medium' ? COLORS.warning : COLORS.success }
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Due Date - Simpler */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Due Date</Text>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
              <Text style={styles.dateInputText}>
                {dueDate.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </Text>
              <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={dueDate}
                mode="date"
                display="default"
                onChange={handleDateChange}
                minimumDate={new Date()}
              />
            )}
          </View>

          {/* Assign To - Simplified Staff Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Assign to</Text>
            <Text style={styles.assignmentHint}>Select who will handle this task</Text>

            <View style={styles.staffGrid}>
              {eventMembers
                .filter(member => {
                  // Prevent self-assignment
                  if (member.user_id === currentUserId) {
                    return false;
                  }

                  // Division head and lower roles cannot assign to chairman/owner
                  const lowerRoles = ['division_head', 'member', 'staff'];
                  if (lowerRoles.includes(currentUserRole)) {
                    const higherRoles = ['chair', 'owner'];
                    if (higherRoles.includes(member.role)) {
                      return false;
                    }
                  }

                  return true;
                })
                .map(member => {
                const isSelected = selectedAssignees.includes(member.user_id);

                return (
                  <TouchableOpacity
                    key={member.user_id}
                    style={[
                      styles.staffCard,
                      isSelected && styles.staffCardSelected
                    ]}
                    onPress={() => toggleAssignee(member.user_id)}
                  >
                    {member.profiles?.avatar_url ? (
                      <Image
                        source={{ uri: member.profiles.avatar_url }}
                        style={styles.staffAvatar}
                      />
                    ) : (
                      <View style={[styles.staffAvatar, styles.staffAvatarPlaceholder]}>
                        <Ionicons name="person" size={20} color={isSelected ? COLORS.textWhite : COLORS.primary} />
                      </View>
                    )}

                    <Text style={[
                      styles.staffName,
                      isSelected && styles.staffNameSelected
                    ]} numberOfLines={1}>
                      {member.profiles?.full_name || 'Unknown'}
                    </Text>

                    {isSelected && (
                      <View style={styles.checkmark}>
                        <Ionicons name="checkmark" size={14} color={COLORS.textWhite} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Bottom spacing */}
          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
  },
  headerContent: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    marginTop: 2,
  },
  saveButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  saveButtonTextDisabled: {
    opacity: 0.7,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  inputGroup: {
    marginBottom: SPACING.xl,
  },
  label: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    backgroundColor: COLORS.textWhite,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  priorityChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.textWhite,
  },
  priorityChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  priorityChipText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
  },
  priorityChipTextSelected: {
    color: COLORS.primary,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.textWhite,
    gap: SPACING.sm,
  },
  dateInputText: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  assignmentHint: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  staffGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  staffCard: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    backgroundColor: COLORS.textWhite,
    position: 'relative',
  },
  staffCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  staffAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: SPACING.xs,
  },
  staffAvatarPlaceholder: {
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffName: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    textAlign: 'center',
  },
  staffNameSelected: {
    color: COLORS.primary,
  },
  checkmark: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreMembersText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
});

import { Image } from 'react-native';

export default AddMilestoneTaskModal;
