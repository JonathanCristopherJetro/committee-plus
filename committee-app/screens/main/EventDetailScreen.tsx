import React, { useState, useEffect, useCallback } from 'react';
import { View, TextInput, StyleSheet, StatusBar, TouchableOpacity, ScrollView, Text, Modal, Image, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useRoute, useNavigation, useTheme, useFocusEffect } from '@react-navigation/native';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { CreateEventDrawer } from '../../components/specific/CreateEventDrawer';
import { AddSectionModal } from '../../components/specific/AddSectionModal';
import { SectionCard } from '../../components/specific/SectionCard';
import { RoleTab } from '../../components/specific/RoleTab';
import { AddMilestoneTaskModal } from '../../components/specific/AddMilestoneTaskModal';
import { TaskDetailModal } from '../../components/specific/TaskDetailModal';
import { AddMilestoneModal } from '../../components/specific/AddMilestoneModal';
import { AddTimelineItemModal } from '../../components/specific/AddTimelineItemModal';
import { AddDocumentModal } from '../../components/specific/AddDocumentModal';
import { AddNotesModal } from '../../components/specific/AddNotesModal';
import { getAllEvents, createEvent, updateEvent, deleteEvent, canEditEvent, isEventOwner, getEventById } from '../../services/eventService';
import { supabase } from '../../services/supabase';
import { SectionService } from '../../services/sectionService';
import milestoneService from '../../services/milestoneService';
import * as activityService from '../../services/activityService';
import { EventWithRelations } from '../../types/database.types';
import { EventSectionWithItems, SectionType, CreateSectionData } from '../../types/section.types';

export const EventDetailScreen = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const route = useRoute<any>();
  const { eventId } = route.params;
  
  const [activeTab, setActiveTab] = useState('General');
  const [eventData, setEventData] = useState<EventWithRelations | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [originalEventData, setOriginalEventData] = useState<EventWithRelations | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [showCreateEventDrawer, setShowCreateEventDrawer] = useState(false);
  
  // Sections state
  const [sections, setSections] = useState<EventSectionWithItems[]>([]);
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [sectionsLoading, setSectionsLoading] = useState(false);

  // Item modals state
  const [showAddMilestoneModal, setShowAddMilestoneModal] = useState(false);
  const [showAddTimelineModal, setShowAddTimelineModal] = useState(false);
  const [showAddDocumentModal, setShowAddDocumentModal] = useState(false);
  const [showAddNotesModal, setShowAddNotesModal] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  
  // Leader/Creator state
  const [leaderInfo, setLeaderInfo] = useState<{ full_name: string } | null>(null);
  const [leaderProfileImage, setLeaderProfileImage] = useState<string | null>(null);

  // Image cache-busting timestamps (only update when images actually change)
  const [logoTimestamp, setLogoTimestamp] = useState<number>(Date.now());
  const [bannerTimestamp, setBannerTimestamp] = useState<number>(Date.now());

  // Task states (now organized under milestones)
  const [tasks, setTasks] = useState<any[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [eventMembers, setEventMembers] = useState<any[]>([]);
  const [divisions, setDivisions] = useState<any[]>([]);

  // Milestone expansion in Task tab
  const [expandedMilestones, setExpandedMilestones] = useState<Set<string>>(new Set());

  // Milestone task modal states
  const [milestoneIdForTask, setMilestoneIdForTask] = useState<string | null>(null);
  const [milestoneTitleForTask, setMilestoneTitleForTask] = useState<string | null>(null);
  const [showMilestoneTaskModal, setShowMilestoneTaskModal] = useState(false);
  
  // Task editing states
  const [editingTask, setEditingTask] = useState<any>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskTargetDate, setTaskTargetDate] = useState(new Date());

  // Multi-select task states
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Task detail modal states
  const [showTaskDetailModal, setShowTaskDetailModal] = useState(false);
  const [selectedTaskForDetail, setSelectedTaskForDetail] = useState<any>(null);
  const [selectedMilestoneForTask, setSelectedMilestoneForTask] = useState<any>(null);

  // Auth user state
  const [user, setUser] = useState<any>(null);

  // Helper functions for milestone expansion
  const toggleMilestoneExpansion = (milestoneId: string) => {
    setExpandedMilestones(prev => {
      const newSet = new Set(prev);
      if (newSet.has(milestoneId)) {
        newSet.delete(milestoneId);
      } else {
        newSet.add(milestoneId);
      }
      return newSet;
    });
  };

  const getTasksForMilestone = (milestone?: any) => {
    if (!milestone) return [];
    // Filter tasks that belong to this milestone
    // milestone.id should match task.milestone_id
    return tasks.filter(task =>
      task.task_type === 'milestone' &&
      task.milestone_id === milestone.id
    );
  };

  // Helper function to check if user can edit a specific task
  const canEditTask = (task: any): boolean => {
    if (!user) {
      console.log('🔐 [canEditTask] No user logged in');
      return false;
    }
    
    const currentUserMember = eventMembers.find(m => m.user_id === user.id);
    const userRole = currentUserMember?.role || 'staff';
    
    console.log('🔐 [canEditTask] Checking task:', {
      taskTitle: task.title,
      taskAssignedUserId: task.assigned_user_id,
      currentUserId: user.id,
      userRole: userRole,
      canEdit: canEdit
    });
    
    // Owner, Chair, Admin, Division Head can edit all tasks
    if (canEdit || userRole === 'division_head') {
      console.log('🔐 [canEditTask] User has high-level permission (owner/admin/chair/division_head)');
      return true;
    }
    
    // Member and Staff can only edit tasks assigned to them
    if (userRole === 'member' || userRole === 'staff') {
      const isAssignedToUser = task.assigned_user_id === user.id;
      console.log('🔐 [canEditTask] Member/Staff role - Assigned to user:', isAssignedToUser);
      return isAssignedToUser;
    }
    
    // Default: no edit permission
    console.log('🔐 [canEditTask] No matching role - denying edit');
    return false;
  };

  // Helper function to check if user can delete/select tasks
  const canDeleteTask = (task: any): boolean => {
    if (!user) {
      console.log('🔐 [canDeleteTask] No user logged in');
      return false;
    }
    
    const currentUserMember = eventMembers.find(m => m.user_id === user.id);
    const userRole = currentUserMember?.role || 'staff';
    
    console.log('🔐 [canDeleteTask] Checking task:', {
      taskTitle: task.title,
      userRole: userRole,
      canEdit: canEdit
    });
    
    // Only Owner, Chair, Admin, Division Head can delete tasks
    // Member and Staff CANNOT delete tasks (security risk)
    if (canEdit || userRole === 'division_head') {
      console.log('🔐 [canDeleteTask] User can delete (high-level role)');
      return true;
    }
    
    console.log('🔐 [canDeleteTask] Member/Staff cannot delete tasks');
    return false;
  };

  // Get the first milestone from the section if it exists
  const getFirstMilestoneFromSection = (section: any) => {
    // Try to get milestone from milestone_items if available
    if ((section as any).milestone_items && (section as any).milestone_items.length > 0) {
      return (section as any).milestone_items[0];
    }
    // If no milestone_items but section is a milestone type, return a mock milestone with section title
    if (section.type === 'milestone') {
      return { title: section.title };
    }
    return null;
  };

  // For editing state (using EventWithRelations fields)
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    start_date: new Date(),
    end_date: new Date(),
    location: '',
    budget: '',
  });

  useEffect(() => {
    const initializeEventData = async () => {
      await loadEventData();
      if (eventId) {
        // Load sections and members first (tasks need both)
        await Promise.all([
          loadEventSections(),
          loadEventMembers(),
          loadEventDivisions()
        ]);
        // Then load tasks (needs sections for auto-expand and members for role checking)
        await loadEventTasks();
      }
    };
    initializeEventData();
  }, [eventId]);

  // Load current user
  useEffect(() => {
    const loadCurrentUser = async () => {
      const { data: user } = await supabase.auth.getUser();
      if (user.user) {
        setUser(user.user);
        console.log('👤 [USER] Current user loaded:', user.user.id);
      }
    };
    loadCurrentUser();
  }, []);

  // Refresh data when screen is focused (e.g., when user comes back from another screen)
  useFocusEffect(
    useCallback(() => {
      const refreshData = async () => {
        console.log('🔄 [FOCUS] Screen focused, refreshing event data...');
        await loadEventData();
        if (eventId) {
          // Load sections, members, divisions first
          await Promise.all([
            loadEventSections(),
            loadEventMembers(),
            loadEventDivisions()
          ]);
          // Then load tasks (depends on sections and members)
          await loadEventTasks();
        }
      };
      refreshData();
    }, [eventId])
  );

  // Listen for refresh parameter from navigation (when coming back from TeamMemberDetailScreen)
  useEffect(() => {
    const { refresh } = route.params as any || {};
    if (refresh) {
      console.log('🔄 [REFRESH] Received refresh parameter, reloading team data...');
      loadEventMembers();
      loadEventDivisions();
      // Clear the refresh parameter
      navigation.setParams({ refresh: undefined });
    }
  }, [route.params]);

  // Auto-expand milestones that have tasks when sections or tasks change
  useEffect(() => {
    if (sections.length > 0 && tasks.length > 0) {
      console.log('🔍 [AUTO-EXPAND] Checking milestones to expand...');
      const milestonesWithTasks = new Set<string>();
      
      tasks.forEach(task => {
        if (task.milestone_id) {
          // Find the section for this milestone
          const section = sections.find(s => 
            s.type === 'milestone' && 
            (s as any).items?.some((item: any) => item.id === task.milestone_id)
          );
          
          if (section) {
            const milestoneKey = `${section.id}-${task.milestone_id}`;
            milestonesWithTasks.add(milestoneKey);
          }
        }
      });

      console.log('🔓 [AUTO-EXPAND] Milestones with tasks:', milestonesWithTasks.size, Array.from(milestonesWithTasks));
      
      if (milestonesWithTasks.size > 0) {
        setExpandedMilestones(prev => {
          const newSet = new Set(prev);
          milestonesWithTasks.forEach(key => newSet.add(key));
          return newSet;
        });
      }
    }
  }, [sections, tasks]);

  const loadEventData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔥 [DEBUG] Loading event with ID:', eventId);

      // Use getEventById to get full event details including divisions
      const currentEvent = await getEventById(eventId);

      if (currentEvent) {
        console.log('🔥 [DEBUG] Found event:', currentEvent.name);
        console.log('🖼️ [DEBUG] Event logo_url:', currentEvent.logo_image_url);
        console.log('🖼️ [DEBUG] Event banner_url:', currentEvent.banner_image_url);
        setEventData(currentEvent);
        setOriginalEventData(currentEvent);
        // Reset logo error when new event data loads
        setLogoError(false);

        // Check permissions
        const editPerm = await canEditEvent(currentEvent.id);
        const ownerPerm = await isEventOwner(currentEvent.id);
        
        console.log('🔐 [PERMISSIONS] Can edit event:', editPerm, 'Is owner:', ownerPerm);
        
        setCanEdit(editPerm);
        setIsOwner(ownerPerm);
        
        // Set leader/creator information from event data
        if ((currentEvent as any).creator) {
          const creator = (currentEvent as any).creator;
          setLeaderInfo({
            full_name: creator.full_name || 'Event Creator'
          });
          
          // Set leader profile image if available
          if (creator.avatar_url) {
            setLeaderProfileImage(creator.avatar_url);
          } else if (creator.full_name) {
            // Generate avatar using UI Avatars service
            const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.full_name)}&background=3BB9FF&color=fff`;
            setLeaderProfileImage(avatarUrl);
          }
          
          console.log('✅ [DEBUG] Leader info set:', creator.full_name);
        } else if (currentEvent.created_by) {
          // Fallback: fetch from profiles if not included in query
          console.log('⚠️ [DEBUG] Creator not in event data, fetching separately...');
          console.log('🔍 [DEBUG] Created by user ID:', currentEvent.created_by);
          
          const { data: creatorProfile, error: profileError } = await supabase
            .from('profiles')
            .select('full_name, avatar_url')
            .eq('id', currentEvent.created_by)
            .single();
          
          if (profileError) {
            console.error('❌ [ERROR] Failed to fetch creator profile:', profileError);
            // Set a fallback value
            setLeaderInfo({
              full_name: 'Event Creator'
            });
          } else if (creatorProfile) {
            setLeaderInfo(creatorProfile);
            
            // Set leader profile image if available
            if (creatorProfile.avatar_url) {
              setLeaderProfileImage(creatorProfile.avatar_url);
            } else if (creatorProfile.full_name) {
              // Generate avatar using UI Avatars service
              const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(creatorProfile.full_name)}&background=3BB9FF&color=fff`;
              setLeaderProfileImage(avatarUrl);
            }
            
            console.log('✅ [DEBUG] Leader info fetched:', creatorProfile.full_name);
          } else {
            console.log('❌ [DEBUG] Could not fetch creator profile - no data returned');
            setLeaderInfo({
              full_name: 'Event Creator'
            });
          }
        } else {
          console.log('⚠️ [DEBUG] No created_by field in event data');
          setLeaderInfo({
            full_name: 'Unknown'
          });
        }

        // Initialize edit form
        setEditForm({
          name: currentEvent.name,
          description: currentEvent.description || '',
          start_date: currentEvent.start_date ? new Date(currentEvent.start_date) : new Date(),
          end_date: currentEvent.end_date ? new Date(currentEvent.end_date) : new Date(),
          location: currentEvent.location || '',
          budget: currentEvent.budget ? currentEvent.budget.toString() : '',
        });
      } else {
        console.log('🔥 [DEBUG] Event not found with ID:', eventId);
        setError('Event not found');
      }
    } catch (err) {
      console.error('🔥 [DEBUG] Error in loadEventData:', err);
      setError(err instanceof Error ? err.message : 'Failed to load event');
    } finally {
      setLoading(false);
    }
  };

  const loadEventSections = async () => {
    try {
      setSectionsLoading(true);
      const sectionsData = await SectionService.getEventSections(eventId);
      setSections(sectionsData.sections);
    } catch (error) {
      console.error('Failed to load sections:', error);
      // Don't show error for sections, just log it
    } finally {
      setSectionsLoading(false);
    }
  };

  const loadEventTasks = async () => {
    try {
      setLoadingTasks(true);
      // Clear existing tasks to prevent stale data
      setTasks([]);
      console.log('🔍 [TASKS] Starting to load milestone tasks for event:', eventId);

      // Get current user
      const { data: user } = await supabase.auth.getUser();
      const currentUserId = user.user?.id;

      console.log('👤 [TASKS] Current user ID:', currentUserId);
      console.log('📧 [TASKS] Current user email:', user.user?.email);
      console.log('🔐 [TASKS] User is authenticated:', !!currentUserId);

      // Check if user can edit this event (owner/coordinator)
      const userCanEdit = await canEditEvent(eventId);
      console.log('👑 [TASKS] Can edit event:', userCanEdit);

      // Step 1: Get event sections
      console.log('🔄 [TASKS] STEP 1: Getting event sections...');
      const { data: eventSections, error: sectionsError } = await supabase
        .from('event_sections')
        .select('id, title')
        .eq('event_id', eventId);

      if (sectionsError) {
        console.error('❌ [TASKS] Error fetching event sections:', sectionsError);
        setTasks([]);
        return;
      }

      console.log('🔍 [TASKS] Event sections found:', eventSections?.length || 0, eventSections);

      if (!eventSections || eventSections.length === 0) {
        console.log('🔍 [TASKS] No event sections found for this event');
        setTasks([]);
        return;
      }

      const sectionIds = eventSections.map(es => es.id);
      console.log('🔍 [TASKS] Section IDs to check:', sectionIds);

      // STEP 2: Now get milestone items for these sections
      console.log('🔄 [TASKS] STEP 2: Getting milestones for sections:', sectionIds);
      const { data: milestones, error: milestonesError } = await supabase
        .from('milestone_items')
        .select('id, title, section_id')
        .in('section_id', sectionIds);

      if (milestonesError) {
        console.error('❌ [TASKS] Error fetching milestones:', milestonesError);
      }

      console.log('🔍 [TASKS] Milestones found:', milestones?.length || 0);
      console.log('📋 [TASKS] Milestone details:', milestones);

      if (!milestones || milestones.length === 0) {
        console.log('🔍 [TASKS] No milestones found');
        setTasks([]);
        return;
      }

      const milestoneIds = milestones.map(m => m.id);

      // Step 3: Get sub-milestones for these milestones
      console.log('🔄 [TASKS] STEP 3: Found milestone IDs:', milestoneIds);
      console.log('🔍 [TASKS] Looking for sub-milestones with milestone IDs:', milestoneIds);

      const { data: subMilestones, error: subError } = await supabase
        .from('milestone_sub_items')
        .select('id, title, milestone_id')
        .in('milestone_id', milestoneIds);

      if (subError) {
        console.error('❌ [TASKS] Error fetching sub-milestones:', subError);
      }

      console.log('🔍 [TASKS] Sub-milestones found:', subMilestones?.length || 0);

      if (!subMilestones || subMilestones.length === 0) {
        console.log('🔍 [TASKS] No sub-milestones found');
        setTasks([]);
        return;
      }

      const subMilestoneIds = subMilestones.map((s: any) => s.id);

      // Query milestone task items based on permissions
      let query = supabase
        .from('task_items')
        .select(`
          id,
          title,
          description,
          status,
          priority,
          due_date,
          created_at,
          updated_at,
          assigned_user_id,
          created_by_user_id,
          sub_milestone_id
        `)
        .in('sub_milestone_id', subMilestoneIds)
        .order('created_at', { ascending: false });

      // Determine user role for task visibility
      // Need to fetch fresh member data to avoid race condition
      const { data: freshMemberData } = await supabase
        .from('event_members')
        .select('user_id, role')
        .eq('event_id', eventId)
        .eq('user_id', currentUserId || '');

      const currentUserMember = freshMemberData?.[0];
      const userRole = currentUserMember?.role || 'staff';
      const isStaff = userRole === 'staff';

      console.log('🚀 [TASKS] DEBUG - Current user role:', userRole, 'isStaff:', isStaff, 'userCanEdit:', userCanEdit);
      console.log('🚀 [TASKS] DEBUG - Fresh member data:', freshMemberData);
      console.log('🚀 [TASKS] DEBUG - Event members state:', eventMembers.length, 'items');

      // UPDATED: Staff can now see ALL tasks (not just assigned)
      // All roles can view all tasks for better collaboration
      console.log('� [TASKS] Showing all tasks for role:', userRole);

      const { data: milestoneTasksData, error: milestoneTasksError } = await query;

      if (milestoneTasksError) throw milestoneTasksError;

      console.log('🔍 [TASKS] Milestone tasks loaded:', milestoneTasksData?.length || 0);

      if (!milestoneTasksData || milestoneTasksData.length === 0) {
        console.log('⚠️ [TASKS] No tasks found for current user permissions');
        setTasks([]);
        return;
      }

      // Enrich with sub-milestone and milestone info
      const enrichedTasks = milestoneTasksData.map((task: any) => {
        const subMilestone = subMilestones.find((sm: any) => sm.id === task.sub_milestone_id);
        const milestone = milestones.find((m: any) => m.id === subMilestone?.milestone_id);

        return {
          id: task.id,
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          due_date: task.due_date,
          created_at: task.created_at,
          updated_at: task.updated_at,
          created_by: task.created_by_user_id,
          assigned_user_id: task.assigned_user_id,
          task_assignees: task.assigned_user_id ? [{
            user_id: task.assigned_user_id
          }] : [],
          assignee_count: task.assigned_user_id ? 1 : 0,
          task_type: 'milestone',
          sub_milestone_title: subMilestone?.title || '',
          sub_milestone_id: subMilestone?.id || '',
          milestone_id: milestone?.id || '',
          search_text: `${task.title} ${task.description || ''}`.toLowerCase()
        };
      });

      console.log('✅ [TASKS] Loaded and enriched milestone tasks:', enrichedTasks.length);
      console.log('📋 [TASKS] Sample task:', enrichedTasks[0]);
      console.log('📝 [TASKS] All task titles:', enrichedTasks.map(t => t.title));
      console.log('👤 [TASKS] Current user ID:', currentUserId);
      console.log('👔 [TASKS] User role:', userRole, 'isStaff:', isStaff);

      // Check if there are newly created tasks (within last minute)
      const oneMinuteAgo = new Date(Date.now() - 60000);
      const newTasks = enrichedTasks.filter(t =>
        new Date(t.created_at) > oneMinuteAgo
      );

      console.log('🆕 [TASKS] Recently created tasks:', newTasks.length, newTasks.map(t => ({ title: t.title, created_at: t.created_at })));

      setTasks(enrichedTasks);
      
      // Note: Auto-expand logic is now handled by useEffect [sections, tasks]
    } catch (error) {
      console.error('❌ [TASKS] Failed to load tasks:', error);
      setTasks([]);
    } finally {
      setLoadingTasks(false);
    }
  };

  const loadEventMembers = async () => {
    try {
      const { data: members, error } = await supabase
        .from('event_members')
        .select(`
          user_id,
          role,
          profiles(id, full_name, avatar_url)
        `)
        .eq('event_id', eventId);

      if (error) throw error;
      
      // Filter out members with profiles and keep user_id
      const validMembers = members
        .filter((member: any) => member.profiles)
        .map((member: any) => ({
          user_id: member.user_id,  // Keep user_id for task assignment matching
          role: member.role,
          profiles: member.profiles,  // Keep profiles nested for name/avatar
        }));
      
      console.log('📋 Loaded event members:', validMembers);
      setEventMembers(validMembers);
    } catch (error) {
      console.error('Failed to load event members:', error);
    }
  };

  const loadEventDivisions = async () => {
    try {
      const { data: divisionList, error } = await supabase
        .from('divisions')
        .select('id, name, description')
        .eq('event_id', eventId)
        .order('name');

      if (error) throw error;
      setDivisions(divisionList || []);
    } catch (error) {
      console.error('Failed to load event divisions:', error);
    }
  };

  const handleDelete = async () => {
    if (!eventData?.id) return;

    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Delete Event',
        `Are you sure you want to delete "${eventData.name}"? This action cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
        ]
      );
    });

    if (!confirmed) return;

    try {
      await deleteEvent(eventData.id);
      // Navigate back with refresh parameter to trigger data reload
      navigation.navigate('Events', { refresh: true });
      Alert.alert('Success', 'Event deleted successfully');
    } catch (error) {
      console.error('Failed to delete event:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to delete event');
    }
  };

  // Item handlers
  const handleAddMilestone = async (milestoneData: any) => {
    if (!selectedSectionId) return;

    try {
      await SectionService.addMilestone(selectedSectionId, milestoneData);
      Alert.alert('Success', 'Milestone added successfully!');
      await loadEventSections();
    } catch (error) {
      console.error('Failed to add milestone:', error);
      Alert.alert('Error', 'Failed to add milestone');
    }
  };

  const handleAddTimelineItem = async (timelineData: any) => {
    if (!selectedSectionId) return;

    try {
      await SectionService.addTimelineItem(selectedSectionId, timelineData);
      Alert.alert('Success', 'Timeline event added successfully!');
      await loadEventSections();
    } catch (error) {
      console.error('Failed to add timeline item:', error);
      Alert.alert('Error', 'Failed to add timeline item');
    }
  };

  const handleAddDocument = async (documentData: any) => {
    if (!selectedSectionId) return;

    try {
      await SectionService.addDocument(selectedSectionId, documentData);
      Alert.alert('Success', 'Document added successfully!');
      await loadEventSections();
    } catch (error) {
      console.error('Failed to add document:', error);
      Alert.alert('Error', 'Failed to add document');
    }
  };

  const handleAddNotes = async (notesData: any) => {
    if (!selectedSectionId) return;

    try {
      await SectionService.addNote(selectedSectionId, notesData);
      Alert.alert('Success', 'Notes added successfully!');
      await loadEventSections();
    } catch (error) {
      console.error('Failed to add notes:', error);
      Alert.alert('Error', 'Failed to add notes');
    }
  };

  // Section handlers
  const handleAddSection = async (sectionData: CreateSectionData) => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Error', 'You must be logged in to add sections');
        return;
      }

      const newSection = await SectionService.createSection(eventId, sectionData);
      setSections(prev => [...prev, newSection.section]);
      setShowAddSectionModal(false);

      // Log activity
      await activityService.logSectionCreated({
        event_id: eventId,
        user_id: user.id,
        section_id: newSection.section.id,
        section_title: newSection.section.title,
        section_type: newSection.section.type,
      });

      Alert.alert('Success', 'Section added successfully');
    } catch (error) {
      console.error('Failed to add section:', error);
      Alert.alert('Error', 'Failed to add section');
    }
  };

  const handleUpdateSection = async (sectionId: string, updates: { title?: string; description?: string }) => {
    try {
      const updatedSection = await SectionService.updateSection(sectionId, updates);
      setSections(prev => prev.map(section => 
        section.id === sectionId ? updatedSection.section : section
      ));
    } catch (error) {
      console.error('Failed to update section:', error);
      Alert.alert('Error', 'Failed to update section');
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    try {
      await SectionService.deleteSection(sectionId);
      setSections(prev => prev.filter(section => section.id !== sectionId));
      Alert.alert('Success', 'Section deleted successfully');
    } catch (error) {
      console.error('Failed to delete section:', error);
      Alert.alert('Error', 'Failed to delete section');
    }
  };

  const handleCreateTask = async (taskData: any) => {
    try {
      // Refresh tasks after creation
      await loadEventTasks();
      Alert.alert('Success', 'Task created successfully');
    } catch (error) {
      console.error('Failed to create task:', error);
      Alert.alert('Error', 'Failed to create task');
    }
  };

  const handleCreateMilestoneTask = async (taskData: any) => {
    try {
      console.log('✅ [REGULAR] Milestone task created successfully');
      // Refresh both tasks and sections to update UI
      await Promise.all([
        loadEventTasks(),
        loadEventSections() // Also refresh sections to show updated task counts
      ]);
      // SUCCESS ALERT MOVED BEFORE MODAL CLOSE
      console.log('✅ [REFRESH] Tasks and sections refreshed successfully');
      console.log('🎉 [ALERT] About to show success alert');
      Alert.alert('Success', 'Task created successfully');
      console.log('🎉 [ALERT SHOWN] Success alert displayed');
    } catch (error) {
      console.error('❌ [FAILED] Failed to create milestone task:', error);
      Alert.alert('Error', 'Failed to create milestone task');
    }
  };

  const handleUpdateTask = async (taskData: any) => {
    try {
      // Refresh tasks after update
      await loadEventTasks();
      Alert.alert('Success', 'Task updated successfully');
    } catch (error) {
      console.error('Failed to update task:', error);
      Alert.alert('Error', 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const confirmed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          'Delete Task',
          'Are you sure you want to delete this task? This action cannot be undone.',
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
          ]
        );
      });

      if (!confirmed) return;

      console.log('🗑️ [DELETE] Attempting to delete task:', taskId);

      // Get task info before deleting (for activity log)
      const taskToDelete = tasks.find(t => t.id === taskId);
      if (!taskToDelete) {
        Alert.alert('Error', 'Task not found');
        return;
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Error', 'You must be logged in to delete tasks');
        return;
      }

      // Check if it's a milestone task (from task_items table)
      const { data: milestoneTask } = await supabase
        .from('task_items')
        .select('id, milestone_id, milestones(title)')
        .eq('id', taskId)
        .maybeSingle();

      let deleteError;
      let milestoneTitle: string | undefined;
      
      if (milestoneTask) {
        // Get milestone title
        milestoneTitle = Array.isArray(milestoneTask.milestones) 
          ? milestoneTask.milestones[0]?.title 
          : (milestoneTask.milestones as any)?.title;

        // Delete from task_items table (milestone task)
        console.log('🗑️ [DELETE] Deleting from task_items table');
        const { error } = await supabase
          .from('task_items')
          .delete()
          .eq('id', taskId);
        deleteError = error;
      } else {
        // Delete from tasks table (regular task)
        console.log('🗑️ [DELETE] Deleting from tasks table');
        const { error } = await supabase
          .from('tasks')
          .delete()
          .eq('id', taskId);
        deleteError = error;
      }

      if (deleteError) throw deleteError;

      console.log('✅ [DELETE] Task deleted successfully');

      // Log activity
      await activityService.logTaskDeleted({
        event_id: eventId,
        user_id: user.id,
        task_id: taskId,
        task_title: taskToDelete.title,
        milestone_title: milestoneTitle,
      });

      // Refresh tasks after deletion
      await loadEventTasks();
      Alert.alert('Success', 'Task deleted successfully');
    } catch (error) {
      console.error('❌ [DELETE] Failed to delete task:', error);
      Alert.alert('Error', 'Failed to delete task');
    }
  };

  const handleToggleTaskSelection = (taskId: string) => {
    setSelectedTasks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      
      // If no tasks selected, exit selection mode
      if (newSet.size === 0) {
        setIsSelectionMode(false);
      } else if (!isSelectionMode) {
        setIsSelectionMode(true);
      }
      
      return newSet;
    });
  };

  const handleDeleteSelectedTasks = async () => {
    if (selectedTasks.size === 0) {
      Alert.alert('No Tasks Selected', 'Please select tasks to delete');
      return;
    }

    try {
      const confirmed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          'Delete Selected Tasks',
          `Are you sure you want to delete ${selectedTasks.size} task(s)? This action cannot be undone.`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Delete All', style: 'destructive', onPress: () => resolve(true) },
          ]
        );
      });

      if (!confirmed) return;

      console.log('�️ [BATCH DELETE] Deleting tasks:', Array.from(selectedTasks));

      // Delete all selected tasks
      const deletePromises = Array.from(selectedTasks).map(async (taskId) => {
        // Check if it's a milestone task
        const { data: milestoneTask } = await supabase
          .from('task_items')
          .select('id')
          .eq('id', taskId)
          .single();

        if (milestoneTask) {
          return supabase.from('task_items').delete().eq('id', taskId);
        } else {
          return supabase.from('tasks').delete().eq('id', taskId);
        }
      });

      const results = await Promise.all(deletePromises);
      
      // Check for errors
      const errors = results.filter(r => r.error);
      if (errors.length > 0) {
        console.error('❌ [BATCH DELETE] Some deletions failed:', errors);
        Alert.alert('Partial Success', `${selectedTasks.size - errors.length} tasks deleted, ${errors.length} failed`);
      } else {
        console.log('✅ [BATCH DELETE] All tasks deleted successfully');
        Alert.alert('Success', `${selectedTasks.size} task(s) deleted successfully`);
      }

      // Clear selection and refresh
      setSelectedTasks(new Set());
      setIsSelectionMode(false);
      await loadEventTasks();
    } catch (error) {
      console.error('❌ [BATCH DELETE] Failed to delete tasks:', error);
      Alert.alert('Error', 'Failed to delete tasks');
    }
  };

  const handleCancelSelection = () => {
    setSelectedTasks(new Set());
    setIsSelectionMode(false);
  };

  const handleSelectAll = () => {
    // Get all task IDs from current view
    const allTaskIds = tasks.map(t => t.id);
    setSelectedTasks(new Set(allTaskIds));
    setIsSelectionMode(true);
  };

  const handleEditTask = async (task: any) => {
    try {
      console.log('👁️ [VIEW] Opening task details:', task);

      // Find the milestone for this task
      const milestone = sections
        .filter(s => s.type === 'milestone')
        .flatMap(s => (s as any).items || [])
        .find(m => m.id === task.milestone_id);
      
      setSelectedTaskForDetail(task);
      setSelectedMilestoneForTask(milestone);
      setShowTaskDetailModal(true);
    } catch (error) {
      console.error('❌ [VIEW] Failed to open task details:', error);
      Alert.alert('Error', 'Failed to open task details');
    }
  };

  const handleTaskClickFromGeneral = (task: any) => {
    try {
      console.log('👆 [GENERAL] Task clicked from General tab:', task);
      
      // Switch to Task tab and expand the milestone
      setActiveTab('Task');
      
      // Find the milestone for this task and expand it
      if (task.milestone_id) {
        const section = sections.find(s => 
          s.type === 'milestone' && 
          (s as any).items?.some((item: any) => item.id === task.milestone_id)
        );
        
        if (section) {
          const milestoneKey = `${section.id}-${task.milestone_id}`;
          setExpandedMilestones(prev => {
            const newSet = new Set(prev);
            newSet.add(milestoneKey);
            return newSet;
          });
          
          // Optional: Show a toast or alert
          setTimeout(() => {
            Alert.alert('Task Opened', `Viewing task in Task tab: ${task.title}`);
          }, 300);
        }
      }
    } catch (error) {
      console.error('❌ [GENERAL] Failed to handle task click:', error);
      Alert.alert('Error', 'Failed to open task details');
    }
  };

  const pickBannerImage = async () => {
    try {
      // Request permission to access media library
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission needed', 'Please grant media library access to upload banner');
        return;
      }

      // Launch image picker with wide aspect ratio for banner
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 1],
        quality: 0.8,
        base64: false,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      const fileName = `banner-${eventId}-${Date.now()}.jpg`;
      const filePath = `banners/${fileName}`;

      // Upload to Supabase storage
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        type: 'image/jpeg',
        name: fileName,
      } as any);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('event-images')
        .upload(filePath, formData);

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('event-images')
        .getPublicUrl(filePath);

      // Update event with new banner URL
      const { error: updateError } = await supabase
        .from('events')
        .update({ banner_image_url: publicUrl })
        .eq('id', eventId);

      if (updateError) {
        throw updateError;
      }

      // Update banner timestamp to refresh the image
      setBannerTimestamp(Date.now());
      
      // Refresh event data to show new banner
      await loadEventData();

      Alert.alert('Success', 'Banner updated successfully!');
    } catch (error) {
      console.error('Failed to upload banner:', error);
      Alert.alert('Error', 'Failed to upload banner. Please try again.');
    }
  };

  const pickLogoImage = async () => {
    try {
      // Request permission to access media library
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission needed', 'Please grant media library access to upload logo');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: false,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      const fileName = `logo-${eventId}-${Date.now()}.jpg`;
      const filePath = `logos/${fileName}`;

      // Upload to Supabase storage
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        type: 'image/jpeg',
        name: fileName,
      } as any);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('event-images')
        .upload(filePath, formData);

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('event-images')
        .getPublicUrl(filePath);

      // Update event with new logo URL
      const { error: updateError } = await supabase
        .from('events')
        .update({ logo_image_url: publicUrl })
        .eq('id', eventId);

      if (updateError) {
        throw updateError;
      }

      // Update logo timestamp to refresh the image
      setLogoTimestamp(Date.now());
      
      // Refresh event data to show new logo
      await loadEventData();

      Alert.alert('Success', 'Logo updated successfully!');
    } catch (error) {
      console.error('Failed to upload logo:', error);
      Alert.alert('Error', 'Failed to upload logo. Please try again.');
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setEditForm(prev => ({ ...prev, start_date: selectedDate }));
    }
  };

  const handleFormChange = (field: string, value: string) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveChanges = async () => {
    if (!eventData?.id) return;

    try {
      setSaving(true);
      await updateEvent(eventData.id, {
        name: editForm.name,
        description: editForm.description,
        start_date: editForm.start_date.toISOString(),
        end_date: editForm.end_date.toISOString(),
        location: editForm.location || null,
        budget: editForm.budget ? parseFloat(editForm.budget) : null,
      });

      // Reload event data
      await loadEventData();
      setIsEditing(false);

      // Show success message (you could add Toast or Alert here)
      Alert.alert('Success', 'Event updated successfully');
    } catch (error) {
      console.error('Failed to update event:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to update event');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (eventData) {
      setEditForm({
        name: eventData.name,
        description: eventData.description || '',
        start_date: eventData.start_date ? new Date(eventData.start_date) : new Date(),
        end_date: eventData.end_date ? new Date(eventData.end_date) : new Date(),
        location: eventData.location || '',
        budget: eventData.budget ? eventData.budget.toString() : '',
      });
    }
  };

  // Render CreateEventDrawer handler
  const renderCreateEventDrawer = () => (
    <CreateEventDrawer
      visible={showCreateEventDrawer}
      onClose={() => setShowCreateEventDrawer(false)}
      onSubmit={async (eventData: any) => {
        try {
          console.log('📝 [DEBUG] Creating event with data:', eventData);
          
          // Validate required fields
          if (!eventData.name || !eventData.startDate || !eventData.endDate) {
            Alert.alert('Error', 'Please fill in all required fields (Name, Start Date, End Date)');
            return;
          }

          // Call createEvent service to save to database
          await createEvent({
            name: eventData.name.trim(),
            description: eventData.description?.trim() || null,
            start_date: eventData.startDate.toISOString(),
            end_date: eventData.endDate.toISOString(),
            location: eventData.location?.trim() || null,
            budget: eventData.budget ? parseFloat(eventData.budget) : null,
            status: 'planning',
          });

          console.log('✅ [DEBUG] Event created successfully');

          // Close the drawer
          setShowCreateEventDrawer(false);

          // Reload events to show the new event
          await loadEventData();

          // Show success message
          Alert.alert('Success', 'Event created successfully!');
        } catch (error) {
          console.error('❌ [DEBUG] Failed to create event:', error);
          const errorMessage = error instanceof Error ? error.message : 'Failed to create event';
          Alert.alert('Error', `Failed to create event: ${errorMessage}`);
        }
      }}
    />
  );

  // Add a helper function to render division tags
  const renderDivisionTags = () => {
    if (!eventData?.divisions || eventData.divisions.length === 0) {
      return <Text style={styles.infoValue}>No divisions</Text>;
    }
    
    return (
      <View style={styles.divisionTagsContainer}>
        {eventData.divisions.map((division: any) => (
          <View key={division.id} style={styles.divisionTag}>
            <Text style={styles.divisionTagText}>{division.name}</Text>
          </View>
        ))}
      </View>
    );
  };

  const [logoError, setLogoError] = useState(false);

  // Loading state
  if (loading) {
    return (
      <>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <Ionicons name="chevron-back" size={24} color={COLORS.textWhite} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Event Detail</Text>
              <TouchableOpacity
                style={styles.optionsButton}
                onPress={() => setShowOptions(!showOptions)}
              >
                <Ionicons name="ellipsis-vertical" size={24} color={COLORS.textWhite} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading event...</Text>
          </View>
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  // Error state
  if (error) {
    return (
      <>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <Ionicons name="chevron-back" size={24} color={COLORS.textWhite} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Event Detail</Text>
              <TouchableOpacity 
                style={styles.optionsButton}
                onPress={() => setShowOptions(!showOptions)}
              >
                <Ionicons name="ellipsis-vertical" size={24} color={COLORS.textWhite} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadEventData}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  // No event state
  if (!eventData) {
    return (
      <>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <Ionicons name="chevron-back" size={24} color={COLORS.textWhite} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Event Detail</Text>
              <TouchableOpacity 
                style={styles.optionsButton}
                onPress={() => setShowOptions(!showOptions)}
              >
                <Ionicons name="ellipsis-vertical" size={24} color={COLORS.textWhite} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
          <View style={styles.noEventContainer}>
            <Image 
              source={require('../../assets/images/ilustrasi-belumaddevent.png')} 
              style={styles.emptyStateImage}
              resizeMode="contain"
            />
            <Text style={styles.noEventTitle}>Event Not Found</Text>
            <Text style={styles.noEventSubtitle}>
              The requested event could not be found
            </Text>
            <TouchableOpacity 
              style={styles.createButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.textWhite} />
              <Text style={styles.createButtonText}>Back to Events</Text>
            </TouchableOpacity>
          </View>
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  return (
    <>
      <View style={[styles.container, { backgroundColor: colors.background }] }>
        <StatusBar barStyle="light-content" />

        {/* HEADER WITH OPTIONS BUTTON */}
        <LinearGradient
          colors={[COLORS.primary, COLORS.primaryLight]}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="chevron-back" size={24} color={COLORS.textWhite} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Event Detail</Text>
            <TouchableOpacity 
              style={styles.optionsButton}
              onPress={() => setShowOptions(!showOptions)}
            >
              <Ionicons name="ellipsis-vertical" size={24} color={COLORS.textWhite} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Options Menu */}
        <Modal visible={showOptions} transparent animationType="fade" onRequestClose={() => setShowOptions(false)}>
          <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowOptions(false)}>
            <View style={styles.optionsMenu}>
              <TouchableOpacity
                style={styles.optionButton}
                onPress={() => {
                  setShowOptions(false);
                  // Navigate to invite screen
                  navigation.navigate('InviteMember', { eventId });
                }}
              >
                <Text style={styles.optionText}>Invite</Text>
              </TouchableOpacity>
              {canEdit && (
                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={() => { setIsEditing(true); setShowOptions(false); }}
                >
                  <Text style={styles.optionText}>Edit Event</Text>
                </TouchableOpacity>
              )}
              {canEdit && (
                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={() => {
                    setShowOptions(false);
                    setTimeout(() => pickBannerImage(), 100);
                  }}
                >
                  <Text style={styles.optionText}>Edit Banner</Text>
                </TouchableOpacity>
              )}
              {isOwner && (
                <TouchableOpacity style={styles.optionButton} onPress={() => { setShowOptions(false); handleDelete(); }}>
                  <Text style={[styles.optionText, { color: COLORS.danger }]}>Delete Event</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.optionButton} onPress={() => setShowOptions(false)}>
                <Text style={styles.optionText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Event Content - Now includes banner and all content inside ScrollView */}
        <ScrollView
          style={styles.eventContent}
          contentContainerStyle={{ paddingBottom: SPACING.xl, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* BANNER WITH HERO-BANNER.PNG AND BOTTOM LEFT INFO */}
          <View style={styles.bannerContainer}>
            {/* Banner Image - Using uploaded banner or default */}
            <Image
              source={
                eventData.banner_image_url
                  ? { uri: `${eventData.banner_image_url}?t=${bannerTimestamp}` }
                  : require('../../assets/images/hero-banner.png')
              }
              style={styles.bannerImage}
              resizeMode="cover"
            />

            {/* Event Logo and Name at Bottom Left */}
            <View style={styles.bannerBottomLeft}>
              <View style={styles.bannerLogoContainer}>
                <View style={styles.bannerLogo}>
                  <Image
                    source={
                      !logoError && eventData.logo_image_url
                        ? { uri: `${eventData.logo_image_url}?t=${logoTimestamp}` }
                        : require('../../assets/images/logo-committee+.png')
                    }
                    style={styles.logoImage}
                    resizeMode="contain"
                    onError={() => {
                      console.log('Logo failed to load, showing placeholder');
                      setLogoError(true);
                    }}
                  />
                </View>
                {isEditing && canEdit && (
                  <TouchableOpacity
                    style={styles.editLogoButton}
                    onPress={pickLogoImage}
                  >
                    <Ionicons name="pencil" size={10} color={COLORS.textWhite} />
                  </TouchableOpacity>
                )}
              </View>
              
              <View style={styles.bannerEventInfo}>
                {isEditing && canEdit ? (
                  <TextInput
                    value={editForm.name}
                    onChangeText={(text) => handleFormChange('name', text)}
                    style={styles.bannerEventNameInput}
                    placeholder="Event Name"
                    placeholderTextColor={COLORS.textWhite}
                  />
                ) : (
                  <Text style={styles.bannerEventName}>{eventData.name}</Text>
                )}
              </View>
            </View>
          </View>

          {/* Tab */}
          <View style={[styles.tabContainerCard, { marginBottom: SPACING.sm }]}>
            {['General', 'Task', 'Team'].map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
                onPress={() => setActiveTab(tab)}
              >
                <Text style={[styles.tabText, activeTab === tab ? styles.tabTextActive : styles.tabTextInactive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'General' && (
            <>
              {/* Description */}
              <View style={styles.descriptionContainer}>
                {isEditing && canEdit ? (
                  <TextInput
                    value={editForm.description}
                    onChangeText={(text) => handleFormChange('description', text)}
                    style={styles.eventDescription}
                    multiline
                    placeholder="Event Description"
                    placeholderTextColor={COLORS.textSecondary}
                  />
                ) : (
                  <Text style={styles.eventDescription}>{eventData.description || 'No description available'}</Text>
                )}
              </View>

              {/* Info List */}
              <View style={styles.infoList}>
                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="information-circle" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>Status</Text>
                  </View>
                  <Text style={styles.infoValue}>
                    {eventData.status === 'completed' ? 'Completed' :
                     eventData.status === 'in_progress' ? 'In Progress' :
                     eventData.status === 'planning' ? 'Planning' :
                     eventData.status === 'cancelled' ? 'Cancelled' : 'Unknown'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="person" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>Leader</Text>
                  </View>
                  <View style={styles.leaderInfoContainer}>
                    {leaderProfileImage ? (
                      <Image 
                        source={{ uri: leaderProfileImage }} 
                        style={styles.leaderAvatar} 
                      />
                    ) : (
                      <View style={styles.leaderAvatarPlaceholder}>
                        <Ionicons name="person" size={16} color={COLORS.textWhite} />
                      </View>
                    )}
                    <Text style={styles.infoValue}>{leaderInfo?.full_name || 'Loading...'}</Text>
                  </View>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="people" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>Team Members</Text>
                  </View>
                  <Text style={styles.infoValue}>{eventData.member_count || 0} members</Text>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="business" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>Divisions</Text>
                  </View>
                  <View style={styles.infoValueContainer}>
                    {renderDivisionTags()}
                  </View>
                </View>

                {/* Event Date Row */}
                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="calendar" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>Start Date</Text>
                  </View>
                  {isEditing && canEdit ? (
                    <TouchableOpacity
                      style={styles.dateButton}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text style={styles.dateButtonText}>
                        {editForm.start_date.toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </Text>
                      <Ionicons name="calendar" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.infoValue}>
                      {eventData.start_date
                        ? new Date(eventData.start_date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })
                        : 'Not set'
                      }
                    </Text>
                  )}
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="calendar" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>End Date</Text>
                  </View>
                  <Text style={styles.infoValue}>
                    {eventData.end_date
                      ? new Date(eventData.end_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'Not set'
                    }
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="location" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>Location</Text>
                  </View>
                  {isEditing && canEdit ? (
                    <TextInput
                      value={editForm.location}
                      onChangeText={(text) => handleFormChange('location', text)}
                      style={styles.infoValueInput}
                      placeholder="e.g., Jakarta Convention Center"
                      placeholderTextColor={COLORS.textSecondary}
                    />
                  ) : (
                    <Text style={styles.infoValue}>
                      {eventData.location || 'Not set'}
                    </Text>
                  )}
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoLabelContainer}>
                    <Ionicons name="cash" size={18} color={COLORS.primary} style={styles.infoIcon} />
                    <Text style={styles.infoLabel}>Budget</Text>
                  </View>
                  {isEditing && canEdit ? (
                    <TextInput
                      value={editForm.budget}
                      onChangeText={(text) => handleFormChange('budget', text)}
                      style={styles.infoValueInput}
                      placeholder="e.g., 50000000"
                      placeholderTextColor={COLORS.textSecondary}
                      keyboardType="numeric"
                    />
                  ) : (
                    <Text style={styles.infoValue}>
                      {eventData.budget 
                        ? `Rp ${parseFloat(eventData.budget.toString()).toLocaleString('id-ID')}` 
                        : 'Not set'
                      }
                    </Text>
                  )}
                </View>

                {/* Save and Cancel Buttons */}
                {isEditing && canEdit && (
                  <View style={styles.saveCancelContainer}>
                    <TouchableOpacity
                      style={[styles.saveButton, { backgroundColor: '#B0B0B0' }]}
                      onPress={handleCancelEdit}
                      disabled={saving}
                    >
                      <Text style={[styles.saveButtonText, { color: COLORS.text }]}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={handleSaveChanges}
                      disabled={saving}
                    >
                      {saving ? (
                        <ActivityIndicator size="small" color={COLORS.textWhite} />
                      ) : (
                        <Text style={styles.saveButtonText}>Save</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Event Sections */}
              <View style={styles.sectionsContainer}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Event Sections</Text>
                  {canEdit && (
                    <TouchableOpacity 
                      style={styles.addSectionButton}
                      activeOpacity={0.7}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => setShowAddSectionModal(true)}
                    >
                      <Ionicons name="add" size={20} color={COLORS.primary} />
                      <Text style={styles.addSectionButtonText}>Add Section</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {sectionsLoading ? (
                  <View style={styles.sectionsLoading}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                    <Text style={styles.sectionsLoadingText}>Loading sections...</Text>
                  </View>
                ) : sections.length === 0 ? (
                  <View style={styles.noSections}>
                    <Ionicons name="folder-open" size={48} color={COLORS.textSecondary} />
                    <Text style={styles.noSectionsText}>No sections yet</Text>
                    <Text style={styles.noSectionsSubtext}>
                      Add sections to organize your event details
                    </Text>
                    {canEdit && (
                      <TouchableOpacity 
                        style={styles.createFirstSectionButton}
                        onPress={() => setShowAddSectionModal(true)}
                      >
                        <Ionicons name="add" size={16} color={COLORS.textWhite} />
                        <Text style={styles.createFirstSectionButtonText}>Create First Section</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <View style={styles.sectionsList}>
                    {sections.map((section) => {
                      console.log('🎨 [GENERAL TAB] Rendering section with tasks:', {
                        sectionId: section.id,
                        sectionTitle: section.title,
                        sectionType: section.type,
                        totalTasks: tasks.length,
                        sampleTasks: tasks.slice(0, 2).map(t => ({
                          id: t.id,
                          title: t.title,
                          milestone_id: t.milestone_id,
                          task_type: t.task_type
                        }))
                      });
                      return (
                        <SectionCard
                          key={section.id}
                          section={section}
                          canEdit={canEdit}
                          canAddTasks={true}
                          userRole={eventMembers.find(m => m.user_id === user?.id)?.role || 'staff'}
                          tasks={tasks}
                          onUpdateSection={handleUpdateSection}
                        onDeleteSection={handleDeleteSection}
                        onAddItem={(sectionId: string) => {
                          const section = sections.find(s => s.id === sectionId);
                          if (!section) {
                            Alert.alert('Error', 'Section not found');
                            return;
                          }

                          setSelectedSectionId(sectionId);

                          // Open appropriate modal based on section type
                          switch (section.type) {
                            case 'milestone':
                              setShowAddMilestoneModal(true);
                              break;
                            case 'timeline':
                              setShowAddTimelineModal(true);
                              break;
                            case 'documents':
                              setShowAddDocumentModal(true);
                              break;
                            case 'notes':
                              setShowAddNotesModal(true);
                              break;
                            default:
                              Alert.alert('Error', `Unsupported section type: ${(section as any).type}`);
                          }
                        }}
                        onAddTask={(milestoneId: string, milestoneTitle: string) => {
                          setMilestoneIdForTask(milestoneId);
                          setMilestoneTitleForTask(milestoneTitle);
                          setShowMilestoneTaskModal(true);
                        }}
                        onTaskClick={handleTaskClickFromGeneral}
                        onUpdateItem={() => {}}
                        onDeleteItem={() => {}}
                      />
                      );
                    })}
                  </View>
                )}
              </View>
            </>
          )}

          {activeTab === 'Task' && (
            <View style={styles.tabContent}>
              {/* Header Section */}
              <View style={styles.taskHeader}>
                <Text style={styles.tabTitle}>Event Tasks</Text>
                <Text style={styles.tabSubtitle}>Manage tasks organized by milestones</Text>
              </View>

              {/* Statistics Cards */}
              <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{tasks.length}</Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: COLORS.success }]}>
                    {tasks.filter(t => t.status === 'completed' || t.status === 'done').length}
                  </Text>
                  <Text style={styles.statLabel}>Done</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: COLORS.warning }]}>
                    {tasks.filter(t => t.status === 'in_progress').length}
                  </Text>
                  <Text style={styles.statLabel}>Progress</Text>
                </View>
              </View>

              {/* Selection Mode Action Bar */}
              {isSelectionMode && (
                <View style={styles.selectionBar}>
                  <View style={styles.selectionInfo}>
                    <Ionicons name="checkbox" size={20} color={COLORS.primary} />
                    <Text style={styles.selectionText}>
                      {selectedTasks.size} task{selectedTasks.size !== 1 ? 's' : ''} selected
                    </Text>
                  </View>
                  <View style={styles.selectionActions}>
                    <TouchableOpacity
                      style={styles.selectionBtn}
                      onPress={handleSelectAll}
                    >
                      <Text style={styles.selectionBtnText}>Select All</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.selectionBtn, styles.deleteBtn]}
                      onPress={handleDeleteSelectedTasks}
                    >
                      <Ionicons name="trash-outline" size={16} color={COLORS.textWhite} />
                      <Text style={[styles.selectionBtnText, { color: COLORS.textWhite }]}>Delete</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.selectionBtn}
                      onPress={handleCancelSelection}
                    >
                      <Text style={styles.selectionBtnText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Loading State */}
              {loadingTasks || sectionsLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.loadingText}>Loading tasks...</Text>
                </View>
              ) : (loadingTasks || sectionsLoading) ? (
                <View style={styles.loadingStateTasks}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.loadingText}>Loading tasks...</Text>
                </View>
              ) : sections.filter(s => s.type === 'milestone').length === 0 ? (
                /* Empty State */
                <View style={styles.emptyState}>
                  <Ionicons name="folder-open-outline" size={80} color={COLORS.textSecondary} />
                  <Text style={styles.emptyTitle}>No Milestones Yet</Text>
                  <Text style={styles.emptySubtitle}>
                    Create milestones in the General tab to organize your tasks
                  </Text>
                  <Text style={styles.debugInfo}>
                    Sections: {sections.length}, Milestone sections: {sections.filter(s => s.type === 'milestone').length}
                  </Text>
                </View>
              ) : (
                /* Milestones List */
                <ScrollView 
                  style={styles.milestonesList} 
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ 
                    paddingBottom: SPACING.xl,
                    paddingHorizontal: SPACING.sm,
                  }}
                >
                  {sections
                    .filter(section => section.type === 'milestone')
                    .map((section) => {
                      const milestoneItems = (section as any).items || [];
                      if (milestoneItems.length === 0) return null;

                      return milestoneItems.map((milestone: any) => {
                        const milestoneTasks = getTasksForMilestone(milestone);
                        const milestoneKey = `${section.id}-${milestone.id}`;
                        const isExpanded = expandedMilestones.has(milestoneKey);
                        
                        const totalTasks = milestoneTasks.length;
                        const completedTasks = milestoneTasks.filter(t => 
                          t.status === 'done' || t.status === 'completed'
                        ).length;
                        const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

                        return (
                          <View key={milestoneKey} style={styles.milestoneCard}>
                            {/* Milestone Header with Title and Meta Info */}
                            <View style={styles.milestoneTop}>
                              <View style={styles.milestoneIconBadge}>
                                <Ionicons name="flag" size={18} color={COLORS.textWhite} />
                              </View>
                              <View style={styles.milestoneTitleSection}>
                                <Text style={styles.milestoneNameText}>{milestone.title}</Text>
                                <View style={styles.milestoneMetaInfo}>
                                  <View style={styles.metaBadge}>
                                    <Ionicons name="calendar-outline" size={12} color={COLORS.textSecondary} />
                                    <Text style={styles.metaText}>
                                      {new Date(milestone.target_date).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric'
                                      })}
                                    </Text>
                                  </View>
                                  <View style={styles.metaBadge}>
                                    <Ionicons name="checkbox-outline" size={12} color={COLORS.textSecondary} />
                                    <Text style={styles.metaText}>
                                      {completedTasks}/{totalTasks} tasks
                                    </Text>
                                  </View>
                                </View>
                              </View>
                            </View>

                            {/* Progress Bar Section */}
                            <View style={styles.progressWrapper}>
                              <View style={styles.progressTrack}>
                                <View 
                                  style={[
                                    styles.progressFill, 
                                    { 
                                      width: `${progressPercent}%`,
                                      backgroundColor: progressPercent === 100 ? '#4ADE80' : COLORS.textWhite
                                    }
                                  ]} 
                                />
                              </View>
                              <Text style={styles.progressText}>{progressPercent}%</Text>
                            </View>

                            {/* Action Buttons Row */}
                            <View style={styles.milestoneButtonRow}>
                              <TouchableOpacity
                                style={styles.showTasksBtn}
                                onPress={() => toggleMilestoneExpansion(milestoneKey)}
                                activeOpacity={0.7}
                              >
                                <Ionicons
                                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                                  size={18}
                                  color={COLORS.primary}
                                />
                                <Text style={styles.showTasksBtnText}>
                                  {isExpanded ? 'Hide' : 'Show'} Tasks
                                </Text>
                              </TouchableOpacity>

                              {(() => {
                                const userRole = eventMembers.find(m => m.user_id === user?.id)?.role;
                                const canAddTask = userRole && ['chair', 'owner', 'admin', 'division_head'].includes(userRole);
                                return canAddTask && (
                                  <TouchableOpacity
                                    style={styles.addTaskBtn}
                                    onPress={() => {
                                      setMilestoneIdForTask(milestone.id);
                                      setMilestoneTitleForTask(milestone.title);
                                      setShowMilestoneTaskModal(true);
                                    }}
                                    activeOpacity={0.7}
                                  >
                                    <Ionicons name="add" size={16} color={COLORS.textWhite} />
                                    <Text style={styles.addTaskBtnText}>Add Task</Text>
                                  </TouchableOpacity>
                                );
                              })()}
                            </View>

                            {/* Tasks List (when expanded) */}
                            {isExpanded && (
                              <View style={styles.tasksSection}>
                                {totalTasks === 0 ? (
                                  <View style={styles.noTasks}>
                                    <Ionicons name="document-text-outline" size={40} color={COLORS.textSecondary} />
                                    <Text style={styles.noTasksText}>No tasks yet</Text>
                                  </View>
                                ) : (
                                  milestoneTasks.map((task) => (
                                    <View
                                      key={task.id}
                                      style={styles.taskItem}
                                    >
                                      {/* Task Header */}
                                      <View style={styles.taskHeader}>
                                        <View style={styles.taskLeft}>
                                          {canDeleteTask(task) && (
                                            <TouchableOpacity
                                              onPress={() => handleToggleTaskSelection(task.id)}
                                              activeOpacity={0.7}
                                              style={styles.taskCheckbox}
                                            >
                                              <Ionicons
                                                name={selectedTasks.has(task.id) ? 'checkbox' : 'square-outline'}
                                                size={22}
                                                color={selectedTasks.has(task.id) ? COLORS.primary : COLORS.textSecondary}
                                              />
                                            </TouchableOpacity>
                                          )}
                                          <View style={styles.taskTextContainer}>
                                            {canEditTask(task) ? (
                                              <TouchableOpacity
                                                onPress={() => handleEditTask(task)}
                                                activeOpacity={0.7}
                                                style={{ flex: 1 }}
                                              >
                                                <Text style={styles.taskTitle}>
                                                  {task.title}
                                                </Text>
                                                {task.description && (
                                                  <Text style={styles.taskDescription} numberOfLines={2}>
                                                    {task.description}
                                                  </Text>
                                                )}
                                              </TouchableOpacity>
                                            ) : (
                                              <View style={{ flex: 1 }}>
                                                <Text style={styles.taskTitle}>
                                                  {task.title}
                                                </Text>
                                                {task.description && (
                                                  <Text style={styles.taskDescription} numberOfLines={2}>
                                                    {task.description}
                                                  </Text>
                                                )}
                                              </View>
                                            )}
                                          </View>
                                        </View>
                                      </View>

                                      {/* Task Meta Info */}
                                      <View style={styles.taskMeta}>
                                        <View style={styles.taskBadges}>
                                          {/* Status Badge */}
                                          <View style={[
                                            styles.badge,
                                            {
                                              backgroundColor:
                                                (task.status === 'todo' || task.status === 'pending') ? '#FFF3E0' :
                                                task.status === 'in_progress' ? '#E3F2FD' :
                                                task.status === 'review' ? '#F3E5F5' : 
                                                (task.status === 'done' || task.status === 'completed') ? '#E8F5E9' :
                                                '#F5F5F5'
                                            }
                                          ]}>
                                            <Text style={[
                                              styles.badgeText,
                                              {
                                                color:
                                                  (task.status === 'todo' || task.status === 'pending') ? '#EF6C00' :
                                                  task.status === 'in_progress' ? '#1565C0' :
                                                  task.status === 'review' ? '#6A1B9A' : 
                                                  (task.status === 'done' || task.status === 'completed') ? '#2E7D32' :
                                                  '#757575'
                                              }
                                            ]}>
                                              {task.status === 'completed' ? 'done' : task.status.replace('_', ' ')}
                                            </Text>
                                          </View>

                                          {/* Priority Badge */}
                                          <View style={[
                                            styles.badge,
                                            {
                                              backgroundColor:
                                                task.priority === 'low' ? '#E8F5E9' :
                                                task.priority === 'medium' ? '#FFF3E0' : '#FFEBEE'
                                            }
                                          ]}>
                                            <Text style={[
                                              styles.badgeText,
                                              {
                                                color:
                                                  task.priority === 'low' ? '#2E7D32' :
                                                  task.priority === 'medium' ? '#EF6C00' : '#C62828'
                                              }
                                            ]}>
                                              {task.priority}
                                            </Text>
                                          </View>
                                        </View>

                                        <View style={styles.taskFooter}>
                                          <View style={styles.taskInfo}>
                                            <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                                            <Text style={styles.taskInfoText}>
                                              {new Date(task.target_date || task.due_date).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric'
                                              })}
                                            </Text>
                                          </View>

                                          <View style={styles.taskActions}>
                                            {canEditTask(task) && (
                                              <TouchableOpacity
                                                onPress={() => handleEditTask(task)}
                                                style={styles.taskActionBtn}
                                              >
                                                <Ionicons name="create-outline" size={20} color={COLORS.primary} />
                                              </TouchableOpacity>
                                            )}
                                            {canDeleteTask(task) && (
                                              <TouchableOpacity
                                                onPress={() => handleDeleteTask(task.id)}
                                                style={styles.taskActionBtn}
                                              >
                                                <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                                              </TouchableOpacity>
                                            )}
                                          </View>
                                        </View>
                                      </View>
                                    </View>
                                  ))
                                )}
                              </View>
                            )}
                          </View>
                        );
                      });
                    })}
                </ScrollView>
              )}
            </View>
          )}

          {activeTab === 'Team' && (
            <RoleTab 
              eventId={eventData.id} 
              eventName={eventData.name} 
              eventData={eventData} 
            />
          )}
        </ScrollView>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={editForm.start_date}
            mode="date"
            display="default"
            onChange={handleDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* Add Section Modal */}
        <AddSectionModal
          visible={showAddSectionModal}
          onClose={() => setShowAddSectionModal(false)}
          onAddSection={handleAddSection}
        />
        <AddMilestoneModal
          visible={showAddMilestoneModal}
          onClose={() => setShowAddMilestoneModal(false)}
          onAddMilestone={handleAddMilestone}
        />
        <AddTimelineItemModal
          visible={showAddTimelineModal}
          onClose={() => setShowAddTimelineModal(false)}
          onAddTimelineItem={handleAddTimelineItem}
        />
        <AddDocumentModal
          visible={showAddDocumentModal}
          onClose={() => setShowAddDocumentModal(false)}
          onAddDocument={handleAddDocument}
        />
        <AddNotesModal
          visible={showAddNotesModal}
          onClose={() => setShowAddNotesModal(false)}
          onAddNotes={handleAddNotes}
        />

        {/* Add Milestone Task Modal */}
        <AddMilestoneTaskModal
          visible={showMilestoneTaskModal}
          onClose={() => {
            setShowMilestoneTaskModal(false);
            setMilestoneIdForTask(null);
            setMilestoneTitleForTask(null);
            setEditingTask(null);
            setTaskTitle('');
            setTaskDescription('');
            setTaskPriority('medium');
            setTaskTargetDate(new Date());
          }}
          eventId={eventId}
          milestoneId={milestoneIdForTask}
          milestoneTitle={milestoneTitleForTask}
          onSave={handleCreateMilestoneTask}
          eventMembers={eventMembers}
          divisions={divisions}
          editingTask={editingTask}
        />

        {/* Task Detail Modal */}
        <TaskDetailModal
          visible={showTaskDetailModal}
          task={selectedTaskForDetail}
          milestone={selectedMilestoneForTask}
          onClose={() => {
            setShowTaskDetailModal(false);
            setSelectedTaskForDetail(null);
            setSelectedMilestoneForTask(null);
          }}
          onTaskUpdated={() => {
            loadEventTasks();
            setShowTaskDetailModal(false);
            setSelectedTaskForDetail(null);
            setSelectedMilestoneForTask(null);
          }}
          eventMembers={eventMembers}
          userRole={eventMembers.find(m => m.user_id === user?.id)?.role || 'staff'}
          userId={user?.id}
        />

      </View>
      {renderCreateEventDrawer()}
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundSecondary },
  
  // HEADER WITH OPTIONS BUTTON
  headerGradient: { paddingTop: SPACING.md, paddingBottom: SPACING.lg },
  header: { 
    paddingHorizontal: SPACING.lg, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between' 
  },
  backButton: { 
    width: 32, 
    height: 32, 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
  },
  headerTitle: { fontSize: FONT_SIZE.xl, fontFamily: FONTS.bold, color: COLORS.textWhite, flex: 1, textAlign: 'center' },
  optionsButton: { 
    width: 32, 
    height: 32, 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
  },
  fabInvite: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: SPACING.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  
  // BANNER CONTAINER - Now inside ScrollView
  bannerContainer: {
    position: 'relative',
    height: 200,
    overflow: 'hidden',
    marginHorizontal: -SPACING.lg, // Extend to screen edges
    marginTop: -SPACING.md, // Remove top padding
    marginBottom: SPACING.sm,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  
  // Bottom Left Logo and Name (overlay on top of banner)
  bannerBottomLeft: {
    position: 'absolute',
    bottom: SPACING.lg,
    left: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '80%',
  },
  bannerLogoContainer: {
    position: 'relative',
    marginRight: SPACING.md,
  },
  bannerLogo: {
    width: 50,
    height: 50,
    borderRadius: 25, // Bulat
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  editLogoButton: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.textWhite,
  },
  placeholderImage: {
    width: 30,
    height: 30,
    tintColor: COLORS.primary
  },
  logoImage: {
    width: 50,
    height: 50,
    resizeMode: 'cover',
    borderRadius: 25,
  },
  bannerEventInfo: {
    flex: 1,
  },
  bannerEventName: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  bannerEventNameInput: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },

  // Content styles - Now contains everything including banner
  eventContent: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    paddingHorizontal: SPACING.lg,
    paddingTop: 0 // Remove top padding since banner extends to top
  },
  
  // Original styles (mostly preserved)
  tabContainerCard: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    backgroundColor: COLORS.textWhite, 
    paddingVertical: SPACING.xs, 
    paddingHorizontal: SPACING.sm, 
    borderRadius: 30, 
    shadowColor: '#000', 
    shadowOpacity: 0.05, 
    shadowOffset: { width: 0, height: 1 }, 
    shadowRadius: 3, 
    elevation: 6, 
    zIndex: 20, 
    marginBottom: SPACING.md 
  },
  tabButton: { 
    flex: 1, 
    paddingVertical: SPACING.sm, 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: 'transparent', 
    borderRadius: 30 
  },
  tabButtonActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.medium },
  tabTextActive: { color: COLORS.textWhite, fontFamily: FONTS.bold },
  tabTextInactive: { color: COLORS.text },
  
  descriptionContainer: { marginBottom: SPACING.lg },
  eventDescription: { 
    fontSize: FONT_SIZE.sm, 
    fontFamily: FONTS.regular, 
    color: COLORS.textSecondary, 
    lineHeight: 20 
  },
  
  infoList: { marginBottom: SPACING.lg },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  infoLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  infoIcon: {
    marginRight: SPACING.sm,
  },
  infoLabel: { 
    fontSize: FONT_SIZE.sm, 
    fontFamily: FONTS.medium, 
    color: COLORS.text, 
    flex: 1 
  },
  infoValue: { 
    fontSize: FONT_SIZE.sm, 
    fontFamily: FONTS.regular, 
    color: COLORS.text, 
    flex: 2, 
    textAlign: 'right' 
  },
  infoValueContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.xs,
    flex: 2,
    textAlign: 'right',
    justifyContent: 'flex-end',
  },
  
  // Leader profile styles
  leaderInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
    justifyContent: 'flex-end',
    gap: SPACING.sm,
  },
  leaderAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.backgroundSecondary,
  },
  leaderAvatarPlaceholder: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Division tag styles
  divisionTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: SPACING.xs,
  },
  divisionTag: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  divisionTagText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.textWhite,
  },

  // Sections styles
  sectionsContainer: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    position: 'relative',
    zIndex: 1,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  addSectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
    position: 'relative',
    zIndex: 2,
  },
  addSectionButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  sectionsLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    gap: SPACING.sm,
  },
  sectionsLoadingText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  noSections: {
    alignItems: 'center',
    paddingVertical: SPACING.xl * 2,
    paddingHorizontal: SPACING.lg,
  },
  noSectionsText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  noSectionsSubtext: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  createFirstSectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  createFirstSectionButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textWhite,
  },
  sectionsList: {
    gap: SPACING.md,
    paddingBottom: SPACING.md,
  },
  
  // Other preserved styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  loadingText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: SPACING.xl,
  },
  errorText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.danger,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.sm,
  },
  retryButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
  },
  noEventContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl * 3,
  },
  noEventTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  noEventSubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  saveCancelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
  },
  saveButton: { 
    flex: 1, 
    backgroundColor: COLORS.primary, 
    paddingVertical: SPACING.md, 
    borderRadius: BORDER_RADIUS.sm, 
    alignItems: 'center', 
    marginHorizontal: SPACING.xs 
  },
  saveButtonText: { 
    color: COLORS.textWhite, 
    fontSize: FONT_SIZE.base, 
    fontFamily: FONTS.bold 
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    flex: 2,
  },
  dateButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    marginRight: SPACING.xs,
  },
  infoValueInput: {
    flex: 2,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    textAlign: 'right',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.3)', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  optionsMenu: { 
    backgroundColor: COLORS.textWhite, 
    borderRadius: BORDER_RADIUS.sm, 
    width: 200, 
    paddingVertical: SPACING.sm 
  },
  optionButton: { 
    paddingVertical: SPACING.md, 
    paddingHorizontal: SPACING.lg 
  },
  optionText: { 
    fontSize: FONT_SIZE.base, 
    color: COLORS.text, 
    fontFamily: FONTS.medium 
  },
  tabContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'stretch',
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.md,
  },
  tabTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  tabSubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.lg,
  },
  emptyStateImage: {
    width: 250,
    height: 250,
    marginBottom: SPACING.md,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.sm,
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  createButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
  },
  // Task Styles
  taskContainer: {
    flex: 1,
    padding: SPACING.lg,
  },
  taskSubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  taskActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskActionText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
  },
  taskEmptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: SPACING.xxl,
  },
  taskEmptyText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  taskList: {
    paddingBottom: SPACING.lg,
  },
  createTaskButton: {
    position: 'absolute',
    bottom: SPACING.lg,
    right: SPACING.lg,
    backgroundColor: COLORS.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  // TASK CARD - COMPLETELY REBUILT
  taskCardNew: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  taskTitleNew: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginBottom: 6,
  },
  taskDescNew: {
    fontSize: 13,
    color: '#666',
    marginBottom: 12,
    lineHeight: 18,
  },
  taskBadgesNew: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  badgeNew: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  badgeTextNew: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  taskBottomNew: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    paddingTop: 12,
  },
  taskInfoRowNew: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  taskInfoTextNew: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  taskButtonsNew: {
    flexDirection: 'row',
    marginLeft: 'auto',
  },
  // FLOATING ACTION BUTTON (FAB)
  fab: {
    position: 'absolute',
    bottom: SPACING.xl + SPACING.md, // 24 + 12 = 36px from bottom
    right: SPACING.xl, // 24px from right
    width: 64,
    height: 64,
    borderRadius: 32,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 1000,
  },
  fabGradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Milestone styles
  milestoneAccordion: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  milestoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  milestoneHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  milestoneTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginLeft: SPACING.sm,
  },
  milestoneHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  milestoneCount: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  addTaskButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tasksContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.backgroundSecondary,
  },
  noTasksInMilestone: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderStyle: 'dashed',
  },
  addFirstTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  addFirstTaskText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textWhite,
  },

  // ===== NEW CLEAN TASK TAB STYLES =====
  
  // Header
  taskHeader: {
    marginBottom: SPACING.md,
  },
  
  // Statistics
  statsContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  statItem: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontSize: 24,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  
  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptySubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.xl,
  },
  
  // Milestones List
  milestonesList: {
    flex: 1,
    width: '100%',
  },
  
  // Milestone Card
  milestoneCard: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    width: '100%',
    alignSelf: 'stretch',
  },
  
  // Milestone Header - NEW CLEAN DESIGN
  milestoneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  milestoneIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  milestoneTitleSection: {
    flex: 1,
    minWidth: 0,
  },
  milestoneNameText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    marginBottom: 4,
    flexShrink: 1,
  },
  milestoneMetaInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: COLORS.textWhite,
  },
  
  // Progress Bar - CLEAN DESIGN
  progressWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    minWidth: 36,
  },
  
  // Milestone Buttons - NEW CLEAN DESIGN
  milestoneButtonRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  showTasksBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.textWhite,
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 0,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  showTasksBtnText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  addTaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 12,
    paddingHorizontal: SPACING.md + 4,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.textWhite,
    gap: 6,
    minWidth: 110,
  },
  addTaskBtnText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  
  // Tasks Section
  tasksSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  noTasks: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  noTasksText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  
  // Task Item
  taskItem: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taskLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  taskTextContainer: {
    flex: 1,
  },
  taskTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: 2,
  },
  taskDone: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
    opacity: 0.7,
  },
  taskDescription: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  
  // Task Meta
  taskMeta: {
    marginTop: SPACING.sm,
  },
  taskBadges: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.xs,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: FONTS.medium,
    textTransform: 'capitalize',
  },
  
  // Task Footer
  taskFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  taskInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  taskInfoText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  taskActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  taskActionBtn: {
    padding: 4,
  },
  
  // Selection Mode Styles
  selectionBar: {
    backgroundColor: COLORS.primary + '15',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    marginHorizontal: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  selectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  selectionText: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  selectionActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  selectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  selectionBtnText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  deleteBtn: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.danger,
  },
  taskCheckbox: {
    marginRight: SPACING.sm,
  },
  loadingStateTasks: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xl * 2,
    gap: SPACING.md,
  },
  debugInfo: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.danger,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
});

export default EventDetailScreen;
