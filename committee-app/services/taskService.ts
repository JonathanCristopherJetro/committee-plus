// ✏️ Task Service - All operations related to tasks
import { supabase } from './supabase';
import { 
  Task, 
  TaskInsert, 
  TaskUpdate,
  TaskWithRelations,
  TaskStatus,
  TaskPriority 
} from '../types/database.types';

/**
 * Get all tasks for an event
 * @param eventId Event UUID
 * @param filters Optional filters (status, priority, assignedToMe)
 * @returns Array of tasks with relations
 */
export const getEventTasks = async (
  eventId: string,
  filters?: {
    status?: TaskStatus;
    priority?: TaskPriority;
    assignedToMe?: boolean;
    divisionId?: string;
  }
): Promise<TaskWithRelations[]> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    let query = supabase
      .from('tasks')
      .select(`
        *,
        task_assignees(
          id,
          user_id,
          division_id,
          profiles(id, full_name, avatar_url),
          divisions(id, name)
        ),
        task_comments(id),
        profiles!tasks_created_by_fkey(id, full_name, avatar_url)
      `)
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.priority) {
      query = query.eq('priority', filters.priority);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching tasks:', error);
      throw error;
    }

    let tasks = data || [];

    // Filter by assigned to me
    if (filters?.assignedToMe) {
      tasks = tasks.filter((task: any) =>
        task.task_assignees?.some((assignee: any) => assignee.user_id === user.id)
      );
    }

    // Filter by division
    if (filters?.divisionId) {
      tasks = tasks.filter((task: any) =>
        task.task_assignees?.some((assignee: any) => assignee.division_id === filters.divisionId)
      );
    }

    // Add counts
    const tasksWithCounts = tasks.map((task: any) => ({
      ...task,
      assignee_count: task.task_assignees?.length || 0,
      comment_count: task.task_comments?.length || 0,
      created_by_user: task.profiles,
    }));

    return tasksWithCounts as TaskWithRelations[];
  } catch (error) {
    console.error('getEventTasks error:', error);
    throw error;
  }
};

/**
 * Get a single task by ID with full details
 * @param taskId Task UUID
 * @returns Task with relations
 */
export const getTaskById = async (taskId: string): Promise<TaskWithRelations> => {
  try {
    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        task_assignees(
          id,
          user_id,
          division_id,
          assigned_at,
          profiles(id, full_name, avatar_url, phone),
          divisions(id, name, description)
        ),
        task_comments(
          id,
          content,
          created_at,
          updated_at,
          profiles(id, full_name, avatar_url)
        ),
        profiles!tasks_created_by_fkey(id, full_name, avatar_url)
      `)
      .eq('id', taskId)
      .single();

    if (error) {
      console.error('Error fetching task:', error);
      throw error;
    }

    return {
      ...data,
      assignee_count: data.task_assignees?.length || 0,
      comment_count: data.task_comments?.length || 0,
      created_by_user: data.profiles,
    } as TaskWithRelations;
  } catch (error) {
    console.error('getTaskById error:', error);
    throw error;
  }
};

/**
 * Create a new task
 * @param taskData Task data to insert
 * @returns Created task
 */
export const createTask = async (taskData: TaskInsert): Promise<Task> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        ...taskData,
        created_by: user.id,
        status: taskData.status || 'todo',
        priority: taskData.priority || 'medium',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating task:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      taskData.event_id,
      user.id,
      'created_task',
      'task',
      data.id,
      { task_title: data.title, priority: data.priority }
    );

    return data as Task;
  } catch (error) {
    console.error('createTask error:', error);
    throw error;
  }
};

/**
 * Update an existing task
 * @param taskId Task UUID
 * @param updates Partial task data to update
 * @returns Updated task
 */
export const updateTask = async (
  taskId: string,
  updates: TaskUpdate
): Promise<Task> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', taskId)
      .select()
      .single();

    if (error) {
      console.error('Error updating task:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      data.event_id,
      user.id,
      'updated_task',
      'task',
      taskId,
      { updates }
    );

    return data as Task;
  } catch (error) {
    console.error('updateTask error:', error);
    throw error;
  }
};

/**
 * Delete a task
 * @param taskId Task UUID
 * @param eventId Event UUID (for logging)
 */
export const deleteTask = async (taskId: string, eventId: string): Promise<void> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    if (error) {
      console.error('Error deleting task:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      eventId,
      user.id,
      'deleted_task',
      'task',
      taskId,
      {}
    );
  } catch (error) {
    console.error('deleteTask error:', error);
    throw error;
  }
};

/**
 * Update task status
 * @param taskId Task UUID
 * @param status New status
 * @returns Updated task
 */
export const updateTaskStatus = async (
  taskId: string,
  status: TaskStatus
): Promise<Task> => {
  return updateTask(taskId, { status });
};

/**
 * Update task priority
 * @param taskId Task UUID
 * @param priority New priority
 * @returns Updated task
 */
export const updateTaskPriority = async (
  taskId: string,
  priority: TaskPriority
): Promise<Task> => {
  return updateTask(taskId, { priority });
};

/**
 * Get tasks assigned to current user
 * @param eventId Optional event filter
 * @returns Array of tasks assigned to user
 */
export const getMyTasks = async (eventId?: string): Promise<TaskWithRelations[]> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    let query = supabase
      .from('tasks')
      .select(`
        *,
        task_assignees!inner(user_id),
        task_comments(id),
        profiles!tasks_created_by_fkey(id, full_name, avatar_url)
      `)
      .eq('task_assignees.user_id', user.id)
      .order('due_date', { ascending: true, nullsFirst: false });

    if (eventId) {
      query = query.eq('event_id', eventId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching my tasks:', error);
      throw error;
    }

    return data as TaskWithRelations[];
  } catch (error) {
    console.error('getMyTasks error:', error);
    throw error;
  }
};

/**
 * Get overdue tasks for an event
 * @param eventId Event UUID
 * @returns Array of overdue tasks
 */
export const getOverdueTasks = async (eventId: string): Promise<TaskWithRelations[]> => {
  try {
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        task_assignees(
          id,
          profiles(id, full_name, avatar_url)
        ),
        profiles!tasks_created_by_fkey(id, full_name, avatar_url)
      `)
      .eq('event_id', eventId)
      .lt('due_date', now)
      .neq('status', 'done')
      .order('due_date', { ascending: true });

    if (error) {
      console.error('Error fetching overdue tasks:', error);
      throw error;
    }

    return data as TaskWithRelations[];
  } catch (error) {
    console.error('getOverdueTasks error:', error);
    throw error;
  }
};

/**
 * Get task statistics for an event
 * @param eventId Event UUID
 * @returns Object with task statistics
 */
export const getTaskStatistics = async (
  eventId: string
): Promise<{
  total: number;
  todo: number;
  in_progress: number;
  review: number;
  done: number;
  overdue: number;
}> => {
  try {
    const { data, error } = await supabase
      .from('tasks')
      .select('status, due_date')
      .eq('event_id', eventId);

    if (error) {
      console.error('Error fetching task statistics:', error);
      throw error;
    }

    const now = new Date().toISOString();
    const stats = {
      total: data.length,
      todo: data.filter(t => t.status === 'todo').length,
      in_progress: data.filter(t => t.status === 'in_progress').length,
      review: data.filter(t => t.status === 'review').length,
      done: data.filter(t => t.status === 'done').length,
      overdue: data.filter(t => t.due_date && t.due_date < now && t.status !== 'done').length,
    };

    return stats;
  } catch (error) {
    console.error('getTaskStatistics error:', error);
    throw error;
  }
};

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
    console.error('Error logging activity:', error);
  }
};
