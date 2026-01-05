import { supabase } from './supabase';

/**
 * Activity Service
 * 
 * Logs user activities to activity_logs table for dashboard activity feed
 */

export interface ActivityLog {
  id: string;
  event_id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: any;
  created_at: string;
}

export type ActivityAction =
  | 'task_created'
  | 'task_assigned'
  | 'task_updated'
  | 'task_deleted'
  | 'task_completed'
  | 'task_status_changed'
  | 'member_added'
  | 'member_removed'
  | 'event_created'
  | 'event_updated'
  | 'section_created'
  | 'section_updated'
  | 'section_deleted';

export type EntityType =
  | 'task'
  | 'milestone'
  | 'event'
  | 'member'
  | 'division'
  | 'section';

/**
 * Log an activity to the activity_logs table
 */
export const logActivity = async (params: {
  event_id: string;
  user_id: string;
  action: ActivityAction;
  entity_type: EntityType;
  entity_id?: string | null;
  details?: any;
}): Promise<{ success: boolean; data?: any; error?: any }> => {
  try {
    console.log('📝 [ActivityService] Logging activity:', params);

    const { data, error } = await supabase
      .from('activity_logs')
      .insert({
        event_id: params.event_id,
        user_id: params.user_id,
        action: params.action,
        entity_type: params.entity_type,
        entity_id: params.entity_id || null,
        details: params.details || {},
      })
      .select()
      .single();

    if (error) {
      console.error('❌ [ActivityService] Error logging activity:', error);
      return { success: false, error };
    }

    console.log('✅ [ActivityService] Activity logged successfully:', data);
    return { success: true, data };
  } catch (err) {
    console.error('❌ [ActivityService] Exception:', err);
    return { success: false, error: err };
  }
};

/**
 * Log task creation activity
 */
export const logTaskCreated = async (params: {
  event_id: string;
  user_id: string;
  task_id: string;
  task_title: string;
  milestone_title?: string;
  assigned_to?: string;
  assigned_to_name?: string;
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'task_created',
    entity_type: 'task',
    entity_id: params.task_id,
    details: {
      task_title: params.task_title,
      milestone_title: params.milestone_title,
      assigned_to: params.assigned_to,
      assigned_to_name: params.assigned_to_name,
    },
  });
};

/**
 * Log task assignment activity
 */
export const logTaskAssigned = async (params: {
  event_id: string;
  user_id: string;
  task_id: string;
  task_title: string;
  assigned_to: string;
  assigned_to_name: string;
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'task_assigned',
    entity_type: 'task',
    entity_id: params.task_id,
    details: {
      task_title: params.task_title,
      assigned_to: params.assigned_to,
      assigned_to_name: params.assigned_to_name,
    },
  });
};

/**
 * Log task status change activity
 */
export const logTaskStatusChanged = async (params: {
  event_id: string;
  user_id: string;
  task_id: string;
  task_title: string;
  old_status: string;
  new_status: string;
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'task_status_changed',
    entity_type: 'task',
    entity_id: params.task_id,
    details: {
      task_title: params.task_title,
      old_status: params.old_status,
      new_status: params.new_status,
    },
  });
};

/**
 * Log task completion activity
 */
export const logTaskCompleted = async (params: {
  event_id: string;
  user_id: string;
  task_id: string;
  task_title: string;
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'task_completed',
    entity_type: 'task',
    entity_id: params.task_id,
    details: {
      task_title: params.task_title,
    },
  });
};

/**
 * Log task deletion activity
 */
export const logTaskDeleted = async (params: {
  event_id: string;
  user_id: string;
  task_id: string;
  task_title: string;
  milestone_title?: string;
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'task_deleted',
    entity_type: 'task',
    entity_id: params.task_id,
    details: {
      task_title: params.task_title,
      milestone_title: params.milestone_title,
    },
  });
};

/**
 * Log event section creation activity
 */
export const logSectionCreated = async (params: {
  event_id: string;
  user_id: string;
  section_id: string;
  section_title: string;
  section_type: string;
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'section_created',
    entity_type: 'section',
    entity_id: params.section_id,
    details: {
      section_title: params.section_title,
      section_type: params.section_type,
    },
  });
};

/**
 * Get recent activity logs for an event
 */
export const getEventActivityLogs = async (
  event_id: string,
  limit: number = 20
): Promise<ActivityLog[]> => {
  try {
    const { data, error } = await supabase
      .from('activity_logs')
      .select(`
        *,
        profiles:user_id (
          full_name,
          avatar_url
        )
      `)
      .eq('event_id', event_id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('❌ [ActivityService] Error fetching activity logs:', error);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error('❌ [ActivityService] Exception:', err);
    return [];
  }
};
