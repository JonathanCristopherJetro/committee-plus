import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { supabase } from '../../services/supabase';

interface TaskDetailModalProps {
  visible: boolean;
  task: any;
  milestone?: any;
  onClose: () => void;
  onTaskUpdated: () => void;
  eventMembers?: any[];
  userRole?: 'owner' | 'chair' | 'admin' | 'division_head' | 'member' | 'staff'; // Add member role
  userId?: string; // Add user ID for assignment check
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  visible,
  task,
  milestone,
  onClose,
  onTaskUpdated,
  eventMembers = [],
  userRole: propUserRole,
  userId: propUserId,
}) => {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [updating, setUpdating] = useState(false);
  const [currentUser, setCurrentUser] = useState<{id: string, role?: string} | null>(null);

  // Get user info either from props or fetch from auth
  useEffect(() => {
    const loadUserInfo = async () => {
      // Priority: props > auth > fallback to staff
      if (propUserId) {
        console.log('👤 Using userId from props:', propUserId);

        // Get role from eventMembers or default to staff
        const member = eventMembers.find(m => m.user_id === propUserId);
        const userRole = propUserRole || member?.role || 'staff';

        setCurrentUser({
          id: propUserId,
          role: userRole
        });

        console.log('👤 User info set from props:', { id: propUserId, role: userRole });
        return;
      }

      // Fallback: get from auth
      console.log('⚠️ No userId in props, fetching from auth...');
      const { data: userData } = await supabase.auth.getUser();

      if (userData.user) {
        const member = eventMembers.find(m => m.user_id === userData.user.id);
        const userRole = propUserRole || member?.role || 'staff';

        setCurrentUser({
          id: userData.user.id,
          role: userRole
        });

        console.log('👤 User info set from auth:', { id: userData.user.id, role: userRole });
      } else {
        console.log('⚠️ No authenticated user, using staff defaults');
        setCurrentUser({ id: '', role: 'staff' });
      }
    };

    if (visible && task) {
      loadUserInfo();
    }
  }, [visible, task, propUserId, propUserRole, eventMembers]);

  useEffect(() => {
    if (task?.due_date || task?.target_date) {
      setSelectedDate(new Date(task.due_date || task.target_date));
    }
  }, [task]);

  if (!task) return null;

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { label: string; color: string; bgColor: string; icon: string }> = {
      pending: { label: 'Pending', color: '#EF6C00', bgColor: '#FFF3E0', icon: 'time-outline' },
      todo: { label: 'To Do', color: '#EF6C00', bgColor: '#FFF3E0', icon: 'list-outline' },
      in_progress: { label: 'In Progress', color: '#1565C0', bgColor: '#E3F2FD', icon: 'play-circle-outline' },
      review: { label: 'Review', color: '#6A1B9A', bgColor: '#F3E5F5', icon: 'eye-outline' },
      done: { label: 'Done', color: '#2E7D32', bgColor: '#E8F5E9', icon: 'checkmark-circle-outline' },
      completed: { label: 'Completed', color: '#2E7D32', bgColor: '#E8F5E9', icon: 'checkmark-done-circle-outline' },
      cancelled: { label: 'Cancelled', color: '#D32F2F', bgColor: '#FFEBEE', icon: 'close-circle-outline' },
    };
    return configs[status] || configs.pending;
  };

  const getPriorityConfig = (priority: string) => {
    const configs: Record<string, { label: string; color: string; bgColor: string }> = {
      low: { label: 'Low', color: '#2E7D32', bgColor: '#E8F5E9' },
      medium: { label: 'Medium', color: '#EF6C00', bgColor: '#FFF3E0' },
      high: { label: 'High', color: '#C62828', bgColor: '#FFEBEE' },
    };
    return configs[priority] || configs.medium;
  };

  const statusConfig = getStatusConfig(task.status);
  const priorityConfig = getPriorityConfig(task.priority);

  // Get assigned user info
  const getAssignedUser = () => {
    if (!task.assigned_user_id) {
      console.log('❌ No assigned_user_id in task');
      return null;
    }
    
    console.log('🔍 Looking for user:', task.assigned_user_id);
    console.log('🔍 EventMembers:', eventMembers);
    
    if (!eventMembers || eventMembers.length === 0) {
      console.log('❌ EventMembers is empty or undefined');
      return null;
    }
    
    const member = eventMembers.find(m => m.user_id === task.assigned_user_id);
    console.log('🔍 Found member:', member);
    
    if (member && member.profiles) {
      return {
        name: member.profiles.full_name || 'Unknown User',
        avatar: member.profiles.avatar_url,
      };
    }
    return null;
  };

  const assignedUser = getAssignedUser();
  console.log('👤 Final assignedUser:', assignedUser);

  // Staff permissions: only update status if assigned to them, no editing
  const canChangeStatus = () => {
    console.log('🔐 [PERMISSIONS] Checking canChangeStatus:');
    console.log('🔐 [PERMISSIONS] currentUser:', currentUser);
    console.log('🔐 [PERMISSIONS] task.assigned_user_id:', task.assigned_user_id);

    if (!currentUser) {
      console.log('🔐 [PERMISSIONS] No currentUser, cannot change status');
      return false;
    }

    // Owner, Chair, Admin, Division Head can update any task status
    if (['owner', 'chair', 'admin', 'division_head'].includes(currentUser.role || '')) {
      console.log('🔐 [PERMISSIONS] Higher role - can update any task:', true);
      return true;
    }

    // Member and Staff can only update tasks assigned to them
    if (currentUser.role === 'member' || currentUser.role === 'staff') {
      const canUpdate = currentUser.id === task.assigned_user_id;
      console.log('🔐 [PERMISSIONS] Member/Staff - can update assigned task:', canUpdate);
      return canUpdate;
    }

    console.log('🔐 [PERMISSIONS] No matching role, denying status change');
    return false;
  };

  const canEditTask = () => {
    // Only higher roles can edit task details (not member/staff)
    const canEdit = ['owner', 'chair', 'admin', 'division_head'].includes(currentUser?.role || '');
    console.log('🔐 [PERMISSIONS] Can edit task details:', canEdit, 'Role:', currentUser?.role);
    return canEdit;
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      setUpdating(true);
      
      // Check if it's a milestone task
      const { data: milestoneTask } = await supabase
        .from('task_items')
        .select('id')
        .eq('id', task.id)
        .single();

      let updateError;
      
      // Import milestoneService for task status updates (with logging)
      const { updateTaskStatus } = await import('../../services/milestoneService');

      if (milestoneTask) {
        // Use milestoneService.updateTaskStatus for logging
        await updateTaskStatus(task.id, newStatus as 'pending' | 'in_progress' | 'completed' | 'cancelled');
      } else {
        // For old tasks table, use direct update
        const { error } = await supabase
          .from('tasks')
          .update({ status: newStatus, updated_at: new Date().toISOString() })
          .eq('id', task.id);
        updateError = error;
      }

      if (updateError) throw updateError;

      Alert.alert('Success', 'Task status updated successfully');
      onTaskUpdated();
    } catch (error) {
      console.error('Failed to update status:', error);
      Alert.alert('Error', 'Failed to update task status');
    } finally {
      setUpdating(false);
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setSelectedDate(selectedDate);
      updateDueDate(selectedDate);
    }
  };

  const updateDueDate = async (newDate: Date) => {
    try {
      setUpdating(true);

      // Check if it's a milestone task
      const { data: milestoneTask } = await supabase
        .from('task_items')
        .select('id')
        .eq('id', task.id)
        .single();

      let updateError;
      
      if (milestoneTask) {
        const { error } = await supabase
          .from('task_items')
          .update({ due_date: newDate.toISOString(), updated_at: new Date().toISOString() })
          .eq('id', task.id);
        updateError = error;
      } else {
        const { error } = await supabase
          .from('tasks')
          .update({ target_date: newDate.toISOString(), updated_at: new Date().toISOString() })
          .eq('id', task.id);
        updateError = error;
      }

      if (updateError) throw updateError;

      Alert.alert('Success', 'Due date updated successfully');
      onTaskUpdated();
    } catch (error) {
      console.error('Failed to update due date:', error);
      Alert.alert('Error', 'Failed to update due date');
    } finally {
      setUpdating(false);
    }
  };

  const isMilestoneTask = task.sub_milestone_id || task.milestone_id;
  const availableStatuses = isMilestoneTask
    ? ['pending', 'in_progress', 'completed', 'cancelled']
    : ['todo', 'in_progress', 'review', 'done'];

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
          <Text style={styles.headerTitle}>Task Details</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Task Title */}
          <View style={styles.section}>
            <Text style={styles.taskTitle}>{task.title}</Text>
          </View>

          {/* Status & Priority Row */}
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: statusConfig.bgColor }]}>
              <Ionicons name={statusConfig.icon as any} size={16} color={statusConfig.color} />
              <Text style={[styles.badgeText, { color: statusConfig.color }]}>
                {statusConfig.label}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: priorityConfig.bgColor }]}>
              <Ionicons name="flag" size={16} color={priorityConfig.color} />
              <Text style={[styles.badgeText, { color: priorityConfig.color }]}>
                {priorityConfig.label}
              </Text>
            </View>
          </View>

          {/* Milestone Info */}
          {milestone && (
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="flag-outline" size={20} color={COLORS.primary} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Milestone</Text>
                  <Text style={styles.infoValue}>{milestone.title}</Text>
                </View>
              </View>
            </View>
          )}

          {/* Description */}
          {task.description && (
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="document-text-outline" size={20} color={COLORS.textSecondary} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Description</Text>
                  <Text style={styles.descriptionText}>{task.description}</Text>
                </View>
              </View>
            </View>
          )}

          {/* Assigned User */}
          {task.assigned_user_id && (
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="person-outline" size={20} color={COLORS.textSecondary} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Assigned To</Text>
                  {assignedUser ? (
                    <View style={styles.assignedUserInfo}>
                      {assignedUser.avatar ? (
                        <View style={styles.avatarContainer}>
                          <Text style={styles.avatarText}>
                            {assignedUser.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.avatarContainer}>
                          <Ionicons name="person" size={20} color={COLORS.primary} />
                        </View>
                      )}
                      <Text style={styles.infoValue}>{assignedUser.name}</Text>
                    </View>
                  ) : (
                    <Text style={styles.infoValue}>Unassigned</Text>
                  )}
                </View>
              </View>
            </View>
          )}

          {/* Due Date */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={20} color={COLORS.textSecondary} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Due Date</Text>
                <Text style={styles.infoValue}>
                  {selectedDate.toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </View>
              {canEditTask() && (
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  style={styles.editBtn}
                >
                  <Ionicons name="create-outline" size={20} color={COLORS.primary} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Change Status Section - Show based on permissions */}
          {canChangeStatus() && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Change Status
                {(currentUser?.role === 'member' || currentUser?.role === 'staff') && currentUser.id !== task.assigned_user_id &&
                  <Text style={styles.permissionNote}> (Only assigned tasks)</Text>
                }
              </Text>
              <View style={styles.statusGrid}>
                {availableStatuses.map((status) => {
                  const config = getStatusConfig(status);
                  const isActive = task.status === status;

                  return (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.statusButton,
                        { borderColor: config.color },
                        isActive && { backgroundColor: config.bgColor, borderWidth: 2 },
                      ]}
                      onPress={() => handleStatusChange(status)}
                      disabled={updating || isActive}
                    >
                      <Ionicons
                        name={config.icon as any}
                        size={20}
                        color={config.color}
                      />
                      <Text style={[styles.statusButtonText, { color: config.color }]}>
                        {config.label}
                      </Text>
                      {isActive && (
                        <Ionicons name="checkmark-circle" size={16} color={config.color} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Timestamps */}
          <View style={styles.timestampSection}>
            {task.created_at && (
              <Text style={styles.timestampText}>
                Created: {new Date(task.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            )}
            {task.updated_at && (
              <Text style={styles.timestampText}>
                Updated: {new Date(task.updated_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            )}
          </View>
        </ScrollView>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="default"
            onChange={handleDateChange}
          />
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  closeButton: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    backgroundColor: '#FFFFFF',
  },
  section: {
    marginTop: SPACING.lg,
  },
  taskTitle: {
    fontSize: FONT_SIZE.xxl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  badgeText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
  },
  infoCard: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  descriptionText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    lineHeight: 22,
  },
  editBtn: {
    padding: SPACING.xs,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  statusGrid: {
    gap: SPACING.sm,
  },
  statusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    backgroundColor: COLORS.background,
  },
  statusButtonText: {
    flex: 1,
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.medium,
  },
  timestampSection: {
    marginTop: SPACING.xl,
    marginBottom: SPACING.xl,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  timestampText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  assignedUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  permissionNote: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
});
