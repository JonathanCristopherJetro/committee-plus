import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { TaskStatus, TaskPriority } from '../../types/database.types';

interface CreateTaskModalProps {
  visible: boolean;
  onClose: () => void;
  eventId: string;
  task?: any;
  onSave: (taskData: any) => void;
  eventMembers: any[];
  divisions: any[];
  milestoneId?: string;
  milestoneTitle?: string;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  visible,
  onClose,
  eventId,
  task,
  onSave,
  eventMembers,
  divisions,
  milestoneId,
  milestoneTitle,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedDivision, setExpandedDivision] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setStatus(task.status || 'todo');
      setPriority(task.priority || 'medium');
      setDueDate(task.due_date ? new Date(task.due_date) : new Date());
      
      // Set assignees (only user assignments now)
      if (task.task_assignees) {
        const userIds = task.task_assignees
          .filter((a: any) => a.user_id)
          .map((a: any) => a.user_id);
        setSelectedAssignees(userIds);
      }
    } else {
      // Reset form for new task
      setTitle('');
      setDescription('');
      setStatus('todo');
      setPriority('medium');
      setDueDate(new Date());
      setSelectedAssignees([]);
      setExpandedDivision(null);
    }
  }, [task, visible]);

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

  const toggleDivisionExpansion = (divisionId: string) => {
    setExpandedDivision(prev => prev === divisionId ? null : divisionId);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Please enter a task title');
      return;
    }

    setLoading(true);
    
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Error', 'You must be logged in to create a task');
        setLoading(false);
        return;
      }

      const taskData = {
        event_id: eventId,
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        due_date: dueDate.toISOString(),
        created_by: user.id, // Add created_by field
      };

      if (task) {
        // Update existing task
        const { data, error } = await supabase
          .from('tasks')
          .update(taskData)
          .eq('id', task.id)
          .select()
          .single();

        if (error) throw error;

        // Update assignees
        // First, delete existing assignees
        await supabase
          .from('task_assignees')
          .delete()
          .eq('task_id', task.id);

        // Then add new assignees (only user assignments)
        const assigneesToInsert = selectedAssignees.map(userId => ({
          task_id: task.id,
          user_id: userId,
        }));

        if (assigneesToInsert.length > 0) {
          await supabase
            .from('task_assignees')
            .insert(assigneesToInsert);
        }

        onSave(data);
      } else {
        // Create new task
        const { data, error } = await supabase
          .from('tasks')
          .insert([taskData])
          .select()
          .single();

        if (error) throw error;

        // Add assignees (only user assignments)
        const assigneesToInsert = selectedAssignees.map(userId => ({
          task_id: data.id,
          user_id: userId,
        }));

        if (assigneesToInsert.length > 0) {
          await supabase
            .from('task_assignees')
            .insert(assigneesToInsert);
        }

        onSave(data);
      }

      onClose();
    } catch (error) {
      console.error('Error saving task:', error);
      Alert.alert('Error', 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  const statusOptions: { value: TaskStatus; label: string; color: string }[] = [
    { value: 'todo', label: 'To Do', color: COLORS.warning },
    { value: 'in_progress', label: 'In Progress', color: COLORS.primary },
    { value: 'review', label: 'Review', color: COLORS.secondary },
    { value: 'done', label: 'Done', color: COLORS.success },
  ];

  const priorityOptions: { value: TaskPriority; label: string; color: string }[] = [
    { value: 'low', label: 'Low', color: COLORS.success },
    { value: 'medium', label: 'Medium', color: COLORS.warning },
    { value: 'high', label: 'High', color: COLORS.danger },
    { value: 'urgent', label: 'Urgent', color: COLORS.danger },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Simple White Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {task ? 'Edit Task' : 'Create Task'}
          </Text>
          <TouchableOpacity 
            onPress={handleSave} 
            style={styles.saveButton}
            disabled={loading}
          >
            <Text style={[styles.saveButtonText, loading && { opacity: 0.5 }]}>
              {loading ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Task Title */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Task Title</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Enter task title"
              placeholderTextColor="#999"
            />
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Enter task description (optional)"
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Status */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.buttonRow}>
              {statusOptions.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionButton,
                    status === option.value && styles.optionButtonSelected
                  ]}
                  onPress={() => setStatus(option.value)}
                >
                  <Text 
                    style={[
                      styles.optionButtonText,
                      status === option.value && styles.optionButtonTextSelected
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Priority */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Priority</Text>
            <View style={styles.buttonRow}>
              {priorityOptions.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionButton,
                    priority === option.value && styles.optionButtonSelected
                  ]}
                  onPress={() => setPriority(option.value)}
                >
                  <Text 
                    style={[
                      styles.optionButtonText,
                      priority === option.value && styles.optionButtonTextSelected
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Due Date */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Due Date</Text>
            <TouchableOpacity 
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color="#666" />
              <Text style={styles.dateButtonText}>
                {dueDate.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </Text>
              <Ionicons name="chevron-down" size={20} color="#999" style={{ marginLeft: 'auto' }} />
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

          {/* Assign Staff by Division */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Assign to Staff</Text>
            
            {divisions.map(division => {
              const divisionMembers = eventMembers.filter(member => {
                const user = member.profiles;
                return user && member.division_id === division.id;
              });

              if (divisionMembers.length === 0) return null;

              const isExpanded = expandedDivision === division.id;

              return (
                <View key={division.id} style={styles.divisionContainer}>
                  <TouchableOpacity 
                    style={styles.divisionButton}
                    onPress={() => toggleDivisionExpansion(division.id)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                      <Ionicons 
                        name="briefcase-outline" 
                        size={18} 
                        color="#5D5FEF" 
                        style={{ marginRight: 8 }}
                      />
                      <Text style={styles.divisionName}>{division.name}</Text>
                      <View style={styles.countBadge}>
                        <Text style={styles.countBadgeText}>{divisionMembers.length}</Text>
                      </View>
                    </View>
                    <Ionicons 
                      name={isExpanded ? "chevron-up" : "chevron-down"} 
                      size={20} 
                      color="#999" 
                    />
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.staffList}>
                      {divisionMembers.map(member => {
                        const user = member.profiles;
                        if (!user) return null;
                        
                        const isSelected = selectedAssignees.includes(user.id);
                        
                        return (
                          <TouchableOpacity
                            key={user.id}
                            style={[
                              styles.staffChip,
                              isSelected && styles.staffChipSelected
                            ]}
                            onPress={() => toggleAssignee(user.id)}
                          >
                            <Ionicons 
                              name={isSelected ? "checkmark-circle" : "person-outline"} 
                              size={16} 
                              color={isSelected ? "#FFF" : "#5D5FEF"} 
                              style={{ marginRight: 6 }}
                            />
                            <Text style={[
                              styles.staffChipText,
                              isSelected && styles.staffChipTextSelected
                            ]}>
                              {user.full_name || 'Unknown User'}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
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
    backgroundColor: '#FFFFFF',
  },
  // SIMPLE HEADER - White background
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: '#333333',
  },
  saveButton: {
    padding: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  // CONTENT
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  // SIMPLE INPUT GROUP
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontFamily: FONTS.bold,
    color: '#333333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    fontFamily: FONTS.regular,
    color: '#333333',
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  // SIMPLE BUTTON OPTIONS - Blue when selected
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    backgroundColor: '#FFFFFF',
  },
  optionButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionButtonText: {
    fontSize: 14,
    fontFamily: FONTS.medium,
    color: '#666666',
  },
  optionButtonTextSelected: {
    color: '#FFFFFF',
  },
  // SIMPLE DATE BUTTON
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  dateButtonText: {
    fontSize: 15,
    fontFamily: FONTS.regular,
    color: '#333333',
  },
  // DIVISION SECTIONS - Simple white container
  divisionContainer: {
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  divisionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  divisionName: {
    fontSize: 15,
    fontFamily: FONTS.bold,
    color: '#333333',
    flex: 1,
  },
  countBadge: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
    minWidth: 24,
    alignItems: 'center',
  },
  countBadgeText: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: '#666666',
  },
  staffList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  staffChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    backgroundColor: '#FFFFFF',
  },
  staffChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  staffChipText: {
    fontSize: 13,
    fontFamily: FONTS.medium,
    color: '#666666',
  },
  staffChipTextSelected: {
    color: '#FFFFFF',
  },
});
