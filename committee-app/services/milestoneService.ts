import { supabase } from './supabase';
import { UserPermissions } from '../utils/permissions';

/**
 * Helper function to log activity
 */
const logActivity = async (
  eventId: string,
  userId: string,
  action: string,
  entityType: string,
  entityId: string,
  details?: any
): Promise<void> => {
  try {
    await supabase.from('activity_logs').insert({
      event_id: eventId,
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
    });
  } catch (error) {
    // Don't throw error for activity logging failures
    console.error('Error logging activity:', error);
  }
};

// ============================================================================
// MILESTONE SERVICE - Complete CRUD operations for hierarchical milestone system
// ============================================================================

export interface CreateMilestoneData {
  sectionId: string;
  divisionId?: string;
  title: string;
  description?: string;
  targetDate?: Date;
}

export interface UpdateMilestoneData {
  title?: string;
  description?: string;
  targetDate?: Date;
}

export interface CreateSubMilestoneData {
  milestoneId: string;
  title: string;
  description?: string;
  targetDate?: Date;
}

export interface UpdateSubMilestoneData {
  title?: string;
  description?: string;
  targetDate?: Date;
}

export interface CreateTaskData {
  subMilestoneId: string;
  title: string;
  description?: string;
  assignedUserId?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: Date;
  estimatedHours?: number;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  assignedUserId?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: Date;
  estimatedHours?: number;
}

// ============================================================================
// MILESTONE CRUD OPERATIONS
// ============================================================================

/**
 * Get all milestones for an event section
 */
export async function getMilestones(sectionId: string) {
  try {
    const { data, error } = await supabase
      .from('milestone_items')
      .select(`
        id,
        title,
        description,
        target_date,
        progress,
        status,
        position,
        division_id,
        created_by_user_id,
        created_at,
        updated_at,
        event_divisions!inner(name, color)
      `)
      .eq('section_id', sectionId)
      .order('position', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching milestones:', error);
    return [];
  }
}

/**
 * Create a new milestone
 */
export async function createMilestone(data: CreateMilestoneData) {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Not authenticated');

    const milestoneData = {
      section_id: data.sectionId,
      division_id: data.divisionId,
      title: data.title,
      description: data.description,
      target_date: data.targetDate?.toISOString(),
      created_by_user_id: user.user.id,
      updated_by_user_id: user.user.id,
    };

    const { data: result, error } = await supabase
      .from('milestone_items')
      .insert([milestoneData])
      .select(`
        id,
        title,
        description,
        target_date,
        progress,
        status,
        position,
        division_id,
        created_by_user_id,
        created_at,
        updated_at,
        event_divisions(name, color)
      `)
      .single();

    if (error) throw error;
    return result;
  } catch (error) {
    console.error('Error creating milestone:', error);
    throw error;
  }
}

/**
 * Update an existing milestone
 */
export async function updateMilestone(id: string, data: UpdateMilestoneData) {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Not authenticated');

    const updateData = {
      ...data,
      target_date: data.targetDate?.toISOString(),
      updated_by_user_id: user.user.id,
      updated_at: new Date().toISOString(),
    };

    const { data: result, error } = await supabase
      .from('milestone_items')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        title,
        description,
        target_date,
        progress,
        status,
        position,
        division_id,
        created_by_user_id,
        created_at,
        updated_at,
        event_divisions(name, color)
      `)
      .single();

    if (error) throw error;
    return result;
  } catch (error) {
    console.error('Error updating milestone:', error);
    throw error;
  }
}

/**
 * Delete a milestone
 */
export async function deleteMilestone(id: string) {
  try {
    const { error } = await supabase
      .from('milestone_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting milestone:', error);
    throw error;
  }
}

// ============================================================================
// SUB-MILESTONE CRUD OPERATIONS
// ============================================================================

/**
 * Get all sub-milestones for a milestone
 */
export async function getSubMilestones(milestoneId: string) {
  try {
    const { data, error } = await supabase
      .from('milestone_sub_items')
      .select(`
        id,
        title,
        description,
        target_date,
        progress,
        status,
        position,
        created_by_user_id,
        created_at,
        updated_at
      `)
      .eq('milestone_id', milestoneId)
      .order('position', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching sub-milestones:', error);
    return [];
  }
}

/**
 * Create a new sub-milestone
 */
export async function createSubMilestone(data: CreateSubMilestoneData) {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Not authenticated');

    const subMilestoneData = {
      milestone_id: data.milestoneId,
      title: data.title,
      description: data.description,
      target_date: data.targetDate?.toISOString(),
      created_by_user_id: user.user.id,
      updated_by_user_id: user.user.id,
    };

    const { data: result, error } = await supabase
      .from('milestone_sub_items')
      .insert([subMilestoneData])
      .select(`
        id,
        title,
        description,
        target_date,
        progress,
        status,
        position,
        created_by_user_id,
        created_at,
        updated_at
      `)
      .single();

    if (error) throw error;
    return result;
  } catch (error) {
    console.error('Error creating sub-milestone:', error);
    throw error;
  }
}

/**
 * Update a sub-milestone
 */
export async function updateSubMilestone(id: string, data: UpdateSubMilestoneData) {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Not authenticated');

    const updateData = {
      ...data,
      target_date: data.targetDate?.toISOString(),
      updated_by_user_id: user.user.id,
      updated_at: new Date().toISOString(),
    };

    const { data: result, error } = await supabase
      .from('milestone_sub_items')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        title,
        description,
        target_date,
        progress,
        status,
        position,
        created_by_user_id,
        created_at,
        updated_at
      `)
      .single();

    if (error) throw error;
    return result;
  } catch (error) {
    console.error('Error updating sub-milestone:', error);
    throw error;
  }
}

/**
 * Delete a sub-milestone
 */
export async function deleteSubMilestone(id: string) {
  try {
    const { error } = await supabase
      .from('milestone_sub_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting sub-milestone:', error);
    throw error;
  }
}

// ============================================================================
// TASK CRUD OPERATIONS
// ============================================================================

/**
 * Get all tasks for a sub-milestone
 */
export async function getTasks(subMilestoneId: string) {
  try {
    const { data, error } = await supabase
      .from('task_items')
      .select(`
        id,
        title,
        description,
        assigned_user_id,
        status,
        priority,
        position,
        due_date,
        estimated_hours,
        actual_hours,
        completed_at,
        created_by_user_id,
        created_at,
        updated_at
      `)
      .eq('sub_milestone_id', subMilestoneId)
      .order('position', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching tasks:', error);
    return [];
  }
}

/**
 * Create a new task
 */
export async function createTask(data: CreateTaskData) {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Not authenticated');

    const taskData = {
      sub_milestone_id: data.subMilestoneId,
      title: data.title,
      description: data.description,
      assigned_user_id: data.assignedUserId,
      priority: data.priority || 'medium',
      due_date: data.dueDate?.toISOString(),
      estimated_hours: data.estimatedHours,
      created_by_user_id: user.user.id,
      updated_by_user_id: user.user.id,
    };

    const { data: result, error } = await supabase
      .from('task_items')
      .insert([taskData])
      .select(`
        id,
        title,
        description,
        assigned_user_id,
        status,
        priority,
        position,
        due_date,
        estimated_hours,
        actual_hours,
        completed_at,
        created_by_user_id,
        created_at,
        updated_at
      `)
      .single();

    if (error) throw error;
    return result;
  } catch (error) {
    console.error('Error creating task:', error);
    throw error;
  }
}

/**
 * Update a task
 */
export async function updateTask(id: string, data: UpdateTaskData) {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Not authenticated');

    const updateData = {
      ...data,
      due_date: data.dueDate?.toISOString(),
      updated_by_user_id: user.user.id,
      updated_at: new Date().toISOString(),
    };

    const { data: result, error } = await supabase
      .from('task_items')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        title,
        description,
        assigned_user_id,
        status,
        priority,
        position,
        due_date,
        estimated_hours,
        actual_hours,
        completed_at,
        created_by_user_id,
        created_at,
        updated_at
      `)
      .single();

    if (error) throw error;
    return result;
  } catch (error) {
    console.error('Error updating task:', error);
    throw error;
  }
}

/**
 * Update task status (with automatic progress calculation)
 */
export async function updateTaskStatus(id: string, status: 'pending' | 'in_progress' | 'completed' | 'cancelled') {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Not authenticated');

    const updateData: any = {
      status,
      updated_by_user_id: user.user.id,
      updated_at: new Date().toISOString(),
    };

    // Set completed_at if status is completed
    if (status === 'completed') {
      updateData.completed_at = new Date().toISOString();
    }

    // First, get the current task to get sub_milestone_id
    const { data: currentTask } = await supabase
      .from('task_items')
      .select('sub_milestone_id')
      .eq('id', id)
      .single();

    console.log('🔥 [TASK LOG] Current task sub_milestone_id:', currentTask?.sub_milestone_id);

    const { data: result, error } = await supabase
      .from('task_items')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        title,
        description,
        assigned_user_id,
        status,
        priority,
        position,
        due_date,
        estimated_hours,
        actual_hours,
        completed_at,
        created_by_user_id,
        created_at,
        updated_at
      `)
      .single();

    console.log('🔥 [TASK LOG] Update result:', result);

    if (error) throw error;

    // Update parent milestone and sub-milestone progress after task status change
    try {
      console.log('🔄 [PROGRESS] Starting progress calculation for task:', id);

      if (currentTask?.sub_milestone_id) {
        console.log('🔄 [PROGRESS] Task has sub_milestone_id, updating sub-milestone progress');

        // Calculate sub-milestone progress
        const { data: subMilestoneTasks } = await supabase
          .from('task_items')
          .select('status')
          .eq('sub_milestone_id', currentTask.sub_milestone_id);

        if (subMilestoneTasks) {
          const totalTasks = subMilestoneTasks.length;
          const completedTasks = subMilestoneTasks.filter(t => t.status === 'completed').length;
          const subMilestoneProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

          console.log('🔄 [PROGRESS] Sub-milestone progress calculated:', subMilestoneProgress, '(', completedTasks, '/', totalTasks, ')');

          // Update sub-milestone progress and status
          const subMilestoneStatus = subMilestoneProgress === 100 ? 'completed' :
                                   subMilestoneProgress > 0 ? 'in_progress' : 'pending';

          await supabase
            .from('milestone_sub_items')
            .update({
              progress: subMilestoneProgress,
              status: subMilestoneStatus,
              updated_at: new Date().toISOString()
            })
            .eq('id', currentTask.sub_milestone_id);

          // Get milestone ID for parent milestone progress update
          const { data: subMilestone } = await supabase
            .from('milestone_sub_items')
            .select('milestone_id')
            .eq('id', currentTask.sub_milestone_id)
            .single();

          if (subMilestone) {
            console.log('🔄 [PROGRESS] Updating parent milestone:', subMilestone.milestone_id);

            // Calculate milestone progress based on all its sub-milestones
            const { data: allSubMilestones } = await supabase
              .from('milestone_sub_items')
              .select('progress')
              .eq('milestone_id', subMilestone.milestone_id);

            if (allSubMilestones && allSubMilestones.length > 0) {
              const totalSubMilestones = allSubMilestones.length;
              const avgProgress = Math.round(allSubMilestones.reduce((sum, sm) => sum + sm.progress, 0) / totalSubMilestones);
              const milestoneStatus = avgProgress === 100 ? 'completed' :
                                    avgProgress > 0 ? 'in_progress' : 'pending';

              console.log('🔄 [PROGRESS] Milestone progress (sub-milestones):', avgProgress, '(', milestoneStatus, ')');

              await supabase
                .from('milestone_items')
                .update({
                  progress: avgProgress,
                  status: milestoneStatus,
                  updated_at: new Date().toISOString()
                })
                .eq('id', subMilestone.milestone_id);
            }
          }
        }
      } else {
        // DIRECT TASKS IN MILESTONES: Check if task belongs to milestone directly
        // This handles the case where milestones have tasks but no sub-milestones
        console.log('🔄 [PROGRESS] Task has no sub_milestone_id, checking if it belongs to milestone directly');

        // For now, we'll need to find which milestone this task belongs to via a different approach
        // Since tasks might not directly reference milestones in the current schema,
        // we'll implement a function to recalculate progress for ALL milestones that might contain tasks

        // This is a temporary solution - ideally we'd have a milestone_id field in tasks
        console.log('⚠️ [PROGRESS] Direct milestone progress calculation needed - implementing recovery calculation');

        // Since we don't have section_id in the task, we'll use a more comprehensive approach
        // Get ALL milestones and recalculate their progress
        const { data: milestoneData } = await supabase
          .from('milestone_items')
          .select(`
            id,
            section_id,
            milestone_sub_items(
              id,
              task_items(status)
            )
          `);

        console.log('🔄 [PROGRESS] Found all milestone data:', milestoneData?.length || 0);

        // We need to be smarter here. Since we don't know which section this task belongs to,
        // let's just trigger a refresh of progress for the milestone by detecting when tasks change
        // For now, we'll skip this complex calculation and rely on manual refresh later
        console.log('⚠️ [PROGRESS] Skipping milestone progress calculation - need section context');

        // For each milestone, recalculate progress
        if (milestoneData) {
          for (const milestone of milestoneData) {
            let totalTasks = 0;
            let completedTasks = 0;

            if (milestone.milestone_sub_items && milestone.milestone_sub_items.length > 0) {
              // Count tasks in sub-milestones
              for (const subMilestone of milestone.milestone_sub_items) {
                if (subMilestone.task_items) {
                  const subTasks = subMilestone.task_items;
                  totalTasks += subTasks.length;
                  completedTasks += subTasks.filter(t => t.status === 'completed').length;
                }
              }
            }

            // Calculate progress
            const milestoneProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
            const milestoneStatus = milestoneProgress === 100 ? 'completed' :
                                  milestoneProgress > 0 ? 'in_progress' : 'pending';

            console.log('🔄 [PROGRESS] Milestone:', milestone.id, 'progress:', milestoneProgress, '(', completedTasks, '/', totalTasks, ')');

            // Update milestone progress
            await supabase
              .from('milestone_items')
              .update({
                progress: milestoneProgress,
                status: milestoneStatus,
                updated_at: new Date().toISOString()
              })
              .eq('id', milestone.id);
          }
        }
      }
    } catch (progressError) {
      console.error('❌ [PROGRESS] Failed to update milestone progress:', progressError);
      // Don't throw error for progress update failures
    }

    // Log activity if task was marked as completed/done
    if (status === 'completed' && result.status === 'completed') {
      try {
        console.log('🔥 [TASK LOG] Attempting to log task completion:', id, result.title);

        // Get event ID by traversing the relationships step by step
        // Step 1: Get sub-milestone info
        const { data: subMilestone, error: subMilestoneError } = await supabase
          .from('milestone_sub_items')
          .select('milestone_id')
          .eq('id', currentTask.sub_milestone_id)
          .single();

        if (subMilestoneError || !subMilestone) {
          console.log('⚠️ [TASK LOG] Sub-milestone not found (error):', subMilestoneError, 'skipping activity log for task:', id);
          return result;
        }

        console.log('🔥 [TASK LOG] Found sub-milestone milestone_id:', subMilestone.milestone_id);

        // Step 2: Get milestone info
        const { data: milestone, error: milestoneError } = await supabase
          .from('milestone_items')
          .select('section_id')
          .eq('id', subMilestone.milestone_id)
          .single();

        if (milestoneError || !milestone) {
          console.log('⚠️ [TASK LOG] Milestone not found (error):', milestoneError, 'skipping activity log for task:', id);
          return result;
        }

        console.log('🔥 [TASK LOG] Found milestone section_id:', milestone.section_id);

        // Step 3: Get event section info
        const { data: eventSection, error: eventSectionError } = await supabase
          .from('event_sections')
          .select('event_id')
          .eq('id', milestone.section_id)
          .single();

        if (eventSectionError || !eventSection) {
          console.log('⚠️ [TASK LOG] Event section not found (error):', eventSectionError, 'skipping activity log for task:', id);
          return result;
        }

        console.log('🔥 [TASK LOG] Event ID found:', eventSection.event_id);

        // Step 4: Log activity
        await logActivity(eventSection.event_id, user.user.id, 'task_completed', 'task', id, {
          task_title: result.title,
          to_status: status
        });
        console.log('✅ [TASK LOG] Activity logged successfully');
      } catch (logError) {
        console.error('❌ [TASK LOG] Failed to log task completion:', logError);
        // Don't throw error for activity logging failures
      }
    }

    return result;
  } catch (error) {
    console.error('Error updating task status:', error);
    throw error;
  }
}

/**
 * Delete a task
 */
export async function deleteTask(id: string) {
  try {
    const { error } = await supabase
      .from('task_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting task:', error);
    throw error;
  }
}

// ============================================================================
// COMPLEX QUERIES - FULL HIERARCHICAL DATA
// ============================================================================

/**
 * Get complete milestone data with sub-milestones and tasks
 */
export async function getCompleteMilestoneData(sectionId: string) {
  try {
    // Get milestones
    const milestones = await getMilestones(sectionId);

    if (milestones.length === 0) return [];

    // Get sub-milestones and tasks for all milestones
    const milestoneIds = milestones.map(m => m.id);

    const { data: subMilestones, error: subError } = await supabase
      .from('milestone_sub_items')
      .select(`
        id,
        milestone_id,
        title,
        description,
        target_date,
        progress,
        status,
        position
      `)
      .in('milestone_id', milestoneIds)
      .order('position', { ascending: true });

    if (subError) throw subError;

    const { data: tasks, error: taskError } = await supabase
      .from('task_items')
      .select(`
        id,
        sub_milestone_id,
        title,
        description,
        assigned_user_id,
        status,
        priority,
        position,
        due_date,
        estimated_hours,
        actual_hours,
        completed_at
      `)
      .in('sub_milestone_id', subMilestones?.map(sm => sm.id) || [])
      .order('position', { ascending: true });

    if (taskError) throw taskError;

    // Organize data hierarchically
    return milestones.map(milestone => ({
      ...milestone,
      subMilestones: (subMilestones || [])
        .filter(sm => sm.milestone_id === milestone.id)
        .map(subMilestone => ({
          ...subMilestone,
          tasks: (tasks || [])
            .filter(task => task.sub_milestone_id === subMilestone.id)
        }))
    }));

  } catch (error) {
    console.error('Error fetching complete milestone data:', error);
    return [];
  }
}

/**
 * Get tasks assigned to current user (for TodayTasks integration)
 */
export async function getAssignedTasks(userId: string) {
  try {
    const { data, error } = await supabase
      .from('task_items')
      .select(`
        id,
        title,
        description,
        status,
        priority,
        due_date,
        estimated_hours,
        actual_hours,
        completed_at,
        milestone_sub_items(
          title,
          milestone_items(
            title,
            event_sections(
              title,
              events(name)
            )
          )
        )
      `)
      .eq('assigned_user_id', userId)
      .neq('status', 'completed')
      .order('due_date', { ascending: true })
      .limit(50);

    if (error) throw error;

    // Flatten the nested data
    // @ts-ignore - Supabase join types are complex
    return (data || []).map((task: any) => ({
      ...task,
      subMilestoneTitle: task.milestone_sub_items?.title,
      milestoneTitle: task.milestone_sub_items?.milestone_items?.title,
      sectionTitle: task.milestone_sub_items?.milestone_items?.event_sections?.title,
      eventName: task.milestone_sub_items?.milestone_items?.event_sections?.events?.name,
    }));

  } catch (error) {
    console.error('Error fetching assigned tasks:', error);
    return [];
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Reorder milestones
 */
export async function reorderMilestones(sectionId: string, milestoneIds: string[]) {
  try {
    const updates = milestoneIds.map((id, index) =>
      supabase
        .from('milestone_items')
        .update({ position: index + 1 })
        .eq('id', id)
    );

    await Promise.all(updates);
    return true;
  } catch (error) {
    console.error('Error reordering milestones:', error);
    throw error;
  }
}

/**
 * Get milestone statistics for dashboard
 */
export async function getMilestoneStats(sectionId: string) {
  try {
    const { data, error } = await supabase
      .from('milestone_items')
      .select('status, progress')
      .eq('section_id', sectionId);

    if (error) throw error;

    const total = data?.length || 0;
    const completed = data?.filter(m => m.status === 'completed').length || 0;
    const avgProgress = total > 0
      ? Math.round((data?.reduce((sum, m) => sum + m.progress, 0) || 0) / total)
      : 0;

    return {
      total,
      completed,
      inProgress: (data?.filter(m => m.status === 'in_progress').length || 0),
      pending: (data?.filter(m => m.status === 'pending').length || 0),
      averageProgress: avgProgress
    };

  } catch (error) {
    console.error('Error getting milestone stats:', error);
    return {
      total: 0,
      completed: 0,
      inProgress: 0,
      pending: 0,
      averageProgress: 0
    };
  }
}

export default {
  // Milestones
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,

  // Sub-milestones
  getSubMilestones,
  createSubMilestone,
  updateSubMilestone,
  deleteSubMilestone,

  // Tasks
  getTasks,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,

  // Complex queries
  getCompleteMilestoneData,
  getAssignedTasks,

  // Utilities
  reorderMilestones,
  getMilestoneStats,
};
