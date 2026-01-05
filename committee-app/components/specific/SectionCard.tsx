import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import {
  EventSectionWithItems,
  SectionType,
  MilestoneItem,
  TimelineItem,
  DocumentItem,
  NotesItem,
} from '../../types/section.types';

interface SectionCardProps {
  section: EventSectionWithItems;
  canEdit: boolean;
  canAddTasks?: boolean; // Add permission for adding tasks specifically
  userRole?: 'owner' | 'chair' | 'division_head' | 'staff'; // Add user role for task creation permissions
  tasks?: any[]; // Add tasks prop
  onUpdateSection: (sectionId: string, updates: { title?: string; description?: string }) => void;
  onDeleteSection: (sectionId: string) => void;
  onAddItem: (sectionId: string) => void;
  onUpdateItem: (sectionId: string, itemId: string, updates: any) => void;
  onDeleteItem: (sectionId: string, itemId: string) => void;
  onAddTask?: (milestoneId: string, milestoneTitle: string) => void;
  onTaskClick?: (task: any) => void; // Add callback for task click
}

export const SectionCard = ({
  section,
  canEdit,
  canAddTasks = canEdit, // Default to canEdit but allow override
  userRole,
  tasks = [], // Default to empty array
  onUpdateSection,
  onDeleteSection,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAddTask,
  onTaskClick,
}: SectionCardProps) => {
  // Staff cannot add tasks, only division_head, chair, and owner can
  // Note: Chairman is stored as 'owner' role in event_members, chair refers to event creator/chairman
  const hasAddTaskPermission = userRole !== 'staff';

  console.log('📋 [SectionCard] User role:', userRole, 'Has add task permission:', hasAddTaskPermission, 'canAddTasks:', canAddTasks);
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(section.title);
  const [editDescription, setEditDescription] = useState(section.description || '');
  const [timelineMonth, setTimelineMonth] = useState(new Date().getMonth());
  const [timelineYear, setTimelineYear] = useState(new Date().getFullYear());

  const handleSaveEdit = () => {
    onUpdateSection(section.id, {
      title: editTitle.trim() || section.title,
      description: editDescription.trim() || undefined,
    });
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditTitle(section.title);
    setEditDescription(section.description || '');
    setIsEditing(false);
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Section',
      `Are you sure you want to delete the "${section.title}" section? This will also delete all items in this section.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteSection(section.id),
        },
      ]
    );
  };

  const getSectionIcon = (type: SectionType) => {
    const iconMap = {
      milestone: 'flag',
      timeline: 'calendar',
      documents: 'document-text',
      notes: 'pencil',
    };
    return iconMap[type];
  };

  const getSectionColor = (type: SectionType) => {
    const colorMap = {
      milestone: COLORS.primary,
      timeline: COLORS.success,
      documents: COLORS.warning,
      notes: COLORS.info,
    };
    return colorMap[type];
  };

  const renderMilestoneItem = (item: MilestoneItem) => {
    // Filter tasks for this milestone
    const milestoneTasks = tasks.filter(task => 
      task.task_type === 'milestone' && task.milestone_id === item.id
    );

    // Enhanced debug logging for task filtering
    console.log(`📊 [SectionCard] Milestone "${item.title}" (${item.id}):`, {
      totalTasksProvided: tasks.length,
      filteredTasks: milestoneTasks.length,
      milestoneId: item.id,
      allMilestoneIds: tasks.map(t => t.milestone_id).filter(Boolean).slice(0, 5),
      allTaskTypes: [...new Set(tasks.map(t => t.task_type))],
      sampleTasks: tasks.slice(0, 3).map(t => ({ 
        id: t.id,
        title: t.title, 
        milestone_id: t.milestone_id, 
        task_type: t.task_type 
      }))
    });

    // Calculate progress based on tasks
    const totalTasks = milestoneTasks.length;
    const completedTasks = milestoneTasks.filter(task =>
      task.status === 'done' || task.status === 'completed'
    ).length;
    const calculatedProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    return (
      <View key={item.id} style={styles.itemContainer}>
        <View style={styles.itemHeader}>
          <View style={styles.itemTitleContainer}>
            <View style={[styles.itemIcon, { backgroundColor: getSectionColor('milestone') + '20' }]}>
              <Ionicons name="flag" size={16} color={getSectionColor('milestone')} />
            </View>
            <Text style={styles.itemTitle}>{item.title}</Text>
          </View>
          {hasAddTaskPermission && (
            <View style={styles.itemHeaderActions}>
              <TouchableOpacity
                style={styles.addTaskButton}
                onPress={() => onAddTask?.(item.id, item.title)}
              >
                <Ionicons name="add" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {item.description && <Text style={styles.itemDescription}>{item.description}</Text>}

        <View style={styles.milestoneInfo}>
          <Text style={styles.milestoneDate}>
            Target: {new Date(item.target_date).toLocaleDateString()}
          </Text>
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${calculatedProgress}%`, backgroundColor: getSectionColor('milestone') }
                ]}
              />
            </View>
            <Text style={styles.progressText}>{calculatedProgress}% ({completedTasks}/{totalTasks})</Text>
          </View>
        </View>

        {/* Display tasks under milestone */}
        {milestoneTasks.length > 0 && (
          <View style={styles.tasksList}>
            {milestoneTasks.map((task) => (
              <TouchableOpacity 
                key={task.id} 
                style={styles.taskItem}
                onPress={() => onTaskClick?.(task)}
                activeOpacity={0.7}
              >
                <View style={styles.taskCheckbox}>
                  <Ionicons 
                    name={(task.status === 'done' || task.status === 'completed') ? 'checkbox' : 'square-outline'} 
                    size={20} 
                    color={(task.status === 'done' || task.status === 'completed') ? COLORS.success : COLORS.textSecondary} 
                  />
                </View>
                <View style={styles.taskContent}>
                  <Text style={[
                    styles.taskTitle,
                    (task.status === 'done' || task.status === 'completed') && styles.taskTitleCompleted
                  ]}>
                    {task.title}
                  </Text>
                  {task.sub_milestone_title && (
                    <Text style={styles.taskSubMilestone}>
                      📌 {task.sub_milestone_title}
                    </Text>
                  )}
                  {task.target_date && (
                    <Text style={styles.taskDate}>
                      📅 {new Date(task.target_date).toLocaleDateString()}
                    </Text>
                  )}
                </View>
                <View style={[
                  styles.taskStatusBadge,
                  {
                    backgroundColor: 
                      (task.status === 'done' || task.status === 'completed') ? COLORS.success + '20' :
                      task.status === 'in_progress' ? COLORS.warning + '20' :
                      COLORS.textSecondary + '20'
                  }
                ]}>
                  <Text style={[
                    styles.taskStatusText,
                    {
                      color: 
                        (task.status === 'done' || task.status === 'completed') ? COLORS.success :
                        task.status === 'in_progress' ? COLORS.warning :
                        COLORS.textSecondary
                    }
                  ]}>
                    {(task.status === 'done' || task.status === 'completed') ? 'Done' :
                     task.status === 'in_progress' ? 'In Progress' :
                     'To Do'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderTimelineItem = (item: TimelineItem) => (
    <View key={item.id} style={styles.itemContainer}>
      <View style={styles.itemHeader}>
        <View style={styles.itemTitleContainer}>
          <View style={[styles.itemIcon, { backgroundColor: getSectionColor('timeline') + '20' }]}>
            <Ionicons name="calendar" size={16} color={getSectionColor('timeline')} />
          </View>
          <Text style={styles.itemTitle}>{item.title}</Text>
        </View>
        <Text style={[styles.itemTag, { backgroundColor: getSectionColor('timeline') + '20', color: getSectionColor('timeline') }]}>
          {item.event_type}
        </Text>
      </View>
      
      {item.description && <Text style={styles.itemDescription}>{item.description}</Text>}
      
      <View style={styles.timelineInfo}>
        <Text style={styles.timelineDate}>
          {new Date(item.start_date).toLocaleDateString()}
          {item.end_date && ` - ${new Date(item.end_date).toLocaleDateString()}`}
        </Text>
        {item.location && <Text style={styles.timelineLocation}>📍 {item.location}</Text>}
      </View>
    </View>
  );

  const renderDocumentItem = (item: DocumentItem) => {
    const handleOpenFile = () => {
      if (item.file_url) {
        // Use Linking to open URL in browser
        const { Linking } = require('react-native');
        Linking.openURL(item.file_url);
      } else if (item.external_link) {
        const { Linking } = require('react-native');
        Linking.openURL(item.external_link);
      }
    };

    return (
      <View key={item.id} style={styles.itemContainer}>
        <View style={styles.itemHeader}>
          <View style={styles.itemTitleContainer}>
            <View style={[styles.itemIcon, { backgroundColor: getSectionColor('documents') + '20' }]}>
              <Ionicons name="document-text" size={16} color={getSectionColor('documents')} />
            </View>
            <Text style={styles.itemTitle}>{item.title}</Text>
          </View>
          {item.file_size && (
            <Text style={styles.fileSize}>
              {(item.file_size / 1024 / 1024).toFixed(1)}MB
            </Text>
          )}
        </View>

        {item.description && <Text style={styles.itemDescription}>{item.description}</Text>}

        <View style={styles.documentInfo}>
          {item.file_name ? (
            <Text style={styles.fileName}>📄 {item.file_name}</Text>
          ) : null}
          {(item.file_url || item.external_link) ? (
            <TouchableOpacity style={styles.linkButton} onPress={handleOpenFile}>
              <Ionicons name="eye" size={14} color={COLORS.primary} />
              <Text style={styles.linkText}>
                {item.file_url ? 'View File' : 'Open Link'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  };

  const renderNotesItem = (item: NotesItem) => (
    <View key={item.id} style={styles.itemContainer}>
      <View style={styles.itemHeader}>
        <View style={styles.itemTitleContainer}>
          <View style={[styles.itemIcon, { backgroundColor: getSectionColor('notes') + '20' }]}>
            <Ionicons name="pencil" size={16} color={getSectionColor('notes')} />
          </View>
        </View>
      </View>
      <Text style={styles.notesContent}>{item.content}</Text>
    </View>
  );

  const renderItems = () => {
    if (!section.items || section.items.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name={getSectionIcon(section.type) as any} size={32} color={COLORS.textSecondary} />
          <Text style={styles.emptyText}>
            No {section.type} items yet. Tap the + button to add one.
          </Text>
        </View>
      );
    }

    if (section.type === 'timeline') {
      const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const feb = (timelineYear % 4 === 0 && timelineYear % 100 !== 0) || timelineYear % 400 === 0 ? 29 : 28;
      const daysArr = [31, feb, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      const totalDays = daysArr[timelineMonth];
      const startIdx = new Date(timelineYear, timelineMonth, 1).getDay();
      const marked = new Set<number>();
      section.items.forEach((it) => {
        const d = new Date((it as TimelineItem).start_date);
        if (d.getFullYear() === timelineYear && d.getMonth() === timelineMonth) {
          marked.add(d.getDate());
        }
      });

      return (
        <View>
          <View style={styles.timelineCalendarHeader}>
            <TouchableOpacity style={styles.timelineNavButton} onPress={() => {
              if (timelineMonth === 0) { setTimelineMonth(11); setTimelineYear(timelineYear - 1); } else { setTimelineMonth(timelineMonth - 1); }
            }}>
              <Ionicons name="chevron-back" size={18} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.timelineCalendarTitle}>{monthNames[timelineMonth]} {timelineYear}</Text>
            <TouchableOpacity style={styles.timelineNavButton} onPress={() => {
              if (timelineMonth === 11) { setTimelineMonth(0); setTimelineYear(timelineYear + 1); } else { setTimelineMonth(timelineMonth + 1); }
            }}>
              <Ionicons name="chevron-forward" size={18} color={COLORS.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.timelineWeekHeader}>
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((w) => (
              <Text key={w} style={styles.timelineWeekHeaderText}>{w}</Text>
            ))}
          </View>
          <View style={styles.timelineCalendarGrid}>
            {Array.from({length: startIdx}).map((_, i) => (
              <View key={`tblank-${i}`} style={styles.timelineDayCell} />
            ))}
            {Array.from({length: totalDays}).map((_, i) => {
              const day = i + 1;
              const isMarked = marked.has(day);
              return (
                <View key={`tday-${day}`} style={[styles.timelineDayCell, isMarked && styles.timelineDayCellMarked]}>
                  <Text style={[styles.timelineDayText, isMarked && styles.timelineDayTextMarked]}>{day}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.itemsList}>
            {section.items.map((item) => renderTimelineItem(item as TimelineItem))}
          </View>
        </View>
      );
    }

    return (
      <View style={styles.itemsList}>
        {section.items.map((item) => {
          switch (section.type) {
            case 'milestone':
              return renderMilestoneItem(item as MilestoneItem);
            case 'documents':
              return renderDocumentItem(item as DocumentItem);
            case 'notes':
              return renderNotesItem(item as NotesItem);
            default:
              return null;
          }
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <TouchableOpacity 
          style={styles.headerContent} 
          onPress={() => setIsExpanded(!isExpanded)}
          activeOpacity={0.7}
        >
          <View style={styles.headerLeft}>
            <View style={[styles.sectionIcon, { backgroundColor: getSectionColor(section.type) + '20' }]}>
              <Ionicons 
                name={getSectionIcon(section.type) as any} 
                size={20} 
                color={getSectionColor(section.type)} 
              />
            </View>
            
            {isEditing ? (
              <View style={styles.editContainer}>
                <TextInput
                  style={styles.editTitle}
                  value={editTitle}
                  onChangeText={setEditTitle}
                  placeholder="Section title"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
            ) : (
              <View style={styles.titleContainer}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <Text style={styles.itemCount}>
                  ({section.items?.length || 0} items)
                </Text>
              </View>
            )}
          </View>
          
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setIsExpanded(!isExpanded)}
            >
              <Ionicons 
                name={isExpanded ? 'chevron-up' : 'chevron-down'} 
                size={20} 
                color={COLORS.textSecondary} 
              />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* Action Buttons */}
        {canEdit && (
          <View style={styles.actionButtons}>
            {isEditing ? (
              <>
                <TouchableOpacity 
                  style={styles.actionButton} 
                  onPress={handleSaveEdit}
                >
                  <Ionicons name="checkmark" size={18} color={COLORS.success} />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.actionButton} 
                  onPress={handleCancelEdit}
                >
                  <Ionicons name="close" size={18} color={COLORS.danger} />
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity 
                  style={styles.actionButton} 
                  onPress={() => setIsEditing(true)}
                >
                  <Ionicons name="pencil" size={18} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.actionButton} 
                  onPress={handleDelete}
                >
                  <Ionicons name="trash" size={18} color={COLORS.danger} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => onAddItem(section.id)}
                >
                  <Ionicons name="add" size={18} color={COLORS.success} />
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </View>

      {/* Section Description */}
      {section.description && !isEditing && (
        <Text style={styles.sectionDescription}>{section.description}</Text>
      )}

      {isEditing && (
        <View style={styles.editDescriptionContainer}>
          <TextInput
            style={styles.editDescription}
            value={editDescription}
            onChangeText={setEditDescription}
            placeholder="Section description (optional)"
            placeholderTextColor={COLORS.textSecondary}
            multiline
            numberOfLines={2}
          />
        </View>
      )}

      {/* Expandable Items */}
      {isExpanded && (
        <View style={styles.itemsContainer}>
          {renderItems()}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  titleContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    minWidth: 50, // Ensure minimum width
    opacity: 1, // Ensure full opacity
  },
  itemCount: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
    opacity: 0.8, // Slightly more visible
  },
  editContainer: {
    flex: 1,
  },
  editTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  headerRight: {
    marginLeft: SPACING.sm,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.xs,
  },
  sectionDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    lineHeight: 18,
  },
  editDescriptionContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  editDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    textAlignVertical: 'top',
    minHeight: 60,
  },
  itemsContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  timelineCalendarHeader: {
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
  timelineCalendarTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  timelineNavButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
  },
  timelineWeekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  timelineWeekHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  timelineCalendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.md,
  },
  timelineDayCell: {
    width: '13.6%',
    aspectRatio: 1,
    borderRadius: BORDER_RADIUS.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timelineDayCellMarked: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  timelineDayText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  timelineDayTextMarked: {
    color: COLORS.textWhite,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  itemsList: {
    gap: SPACING.sm,
  },
  itemContainer: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.border,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  itemTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.xs,
  },
  itemTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    flex: 1,
  },
  itemDescription: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
    lineHeight: 16,
  },
  itemHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  addTaskButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary + '20',
  },
  itemStatus: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
  },
  itemTag: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.xs,
  },
  fileSize: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  milestoneInfo: {
    marginTop: SPACING.xs,
  },
  milestoneDate: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    marginRight: SPACING.xs,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  timelineInfo: {
    marginTop: SPACING.xs,
  },
  timelineDate: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  timelineLocation: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  documentInfo: {
    marginTop: SPACING.xs,
  },
  fileName: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  linkText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
  },
  notesContent: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    lineHeight: 20,
  },
  // Task styles
  tasksList: {
    marginTop: SPACING.sm,
    gap: SPACING.xs,
    paddingLeft: SPACING.sm,
    borderLeftWidth: 2,
    borderLeftColor: COLORS.border,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xs,
    padding: SPACING.xs,
    gap: SPACING.xs,
  },
  taskCheckbox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  taskSubMilestone: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  taskDate: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  taskStatusBadge: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.xs,
  },
  taskStatusText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
  },
});

export default SectionCard;
