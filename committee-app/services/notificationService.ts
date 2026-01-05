import { supabase } from './supabase';

/**
 * Notification Service
 * 
 * Creates and manages user notifications for task assignments, updates, etc.
 */

export interface Notification {
  id: string;
  user_id: string;
  event_id: string | null;
  task_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  action_url: string | null;
  metadata: any;
  created_at: string;
  read_at: string | null;
}

export type NotificationType =
  | 'task_assigned'
  | 'task_updated'
  | 'task_completed'
  | 'task_due_soon'
  | 'event_invitation'
  | 'mention'
  | 'general';

/**
 * Create a notification for a user
 */
export const createNotification = async (params: {
  user_id: string;
  event_id?: string;
  task_id?: string;
  type: NotificationType;
  title: string;
  message: string;
  action_url?: string;
  metadata?: any;
}): Promise<{ success: boolean; data?: Notification; error?: any }> => {
  try {
    console.log('🔔 [NotificationService] Creating notification:', params);

    // Use RPC function to bypass RLS issues
    const { data, error } = await supabase.rpc('create_notification', {
      p_user_id: params.user_id,
      p_event_id: params.event_id || null,
      p_task_id: params.task_id || null,
      p_type: params.type,
      p_title: params.title,
      p_message: params.message,
      p_action_url: params.action_url || null,
      p_metadata: params.metadata || {},
    });

    if (error) {
      console.error('❌ [NotificationService] Error creating notification:', error);
      return { success: false, error };
    }

    console.log('✅ [NotificationService] Notification created:', data);
    return { success: true, data };
  } catch (err) {
    console.error('❌ [NotificationService] Exception:', err);
    return { success: false, error: err };
  }
};

/**
 * Create notification for task assignment
 */
export const notifyTaskAssigned = async (params: {
  assigned_user_id: string;
  task_id: string;
  task_title: string;
  event_id: string;
  event_title: string;
  assigner_name: string;
}): Promise<{ success: boolean }> => {
  return createNotification({
    user_id: params.assigned_user_id,
    event_id: params.event_id,
    task_id: params.task_id,
    type: 'task_assigned',
    title: 'New Task Assigned',
    message: `${params.assigner_name} assigned you "${params.task_title}" in ${params.event_title}`,
    action_url: `event/${params.event_id}/task/${params.task_id}`,
    metadata: {
      task_title: params.task_title,
      event_title: params.event_title,
      assigner_name: params.assigner_name,
    },
  });
};

/**
 * Create notification for task update
 */
export const notifyTaskUpdated = async (params: {
  assigned_user_id: string;
  task_id: string;
  task_title: string;
  event_id: string;
  event_title: string;
  updater_name: string;
  changes: string;
}): Promise<{ success: boolean }> => {
  return createNotification({
    user_id: params.assigned_user_id,
    event_id: params.event_id,
    task_id: params.task_id,
    type: 'task_updated',
    title: 'Task Updated',
    message: `${params.updater_name} updated "${params.task_title}": ${params.changes}`,
    action_url: `event/${params.event_id}/task/${params.task_id}`,
    metadata: {
      task_title: params.task_title,
      event_title: params.event_title,
      updater_name: params.updater_name,
      changes: params.changes,
    },
  });
};

/**
 * Get all notifications for a user
 */
export const getUserNotifications = async (
  user_id: string,
  limit: number = 50
): Promise<Notification[]> => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user_id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('❌ [NotificationService] Error fetching notifications:', error);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error('❌ [NotificationService] Exception:', err);
    return [];
  }
};

/**
 * Get unread notification count for a user
 */
export const getUnreadCount = async (user_id: string): Promise<number> => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user_id)
      .eq('is_read', false);

    if (error) {
      console.error('❌ [NotificationService] Error getting unread count:', error);
      return 0;
    }

    return (data as any) || 0;
  } catch (err) {
    console.error('❌ [NotificationService] Exception:', err);
    return 0;
  }
};

/**
 * Mark notification as read
 */
export const markAsRead = async (notification_id: string): Promise<{ success: boolean }> => {
  try {
    console.log('✅ [NotificationService] Marking notification as read:', notification_id);

    const { error } = await supabase
      .from('notifications')
      .update({
        is_read: true,
        read_at: new Date().toISOString(),
      })
      .eq('id', notification_id);

    if (error) {
      console.error('❌ [NotificationService] Error marking as read:', error);
      return { success: false };
    }

    return { success: true };
  } catch (err) {
    console.error('❌ [NotificationService] Exception:', err);
    return { success: false };
  }
};

/**
 * Mark all notifications as read for a user
 */
export const markAllAsRead = async (user_id: string): Promise<{ success: boolean }> => {
  try {
    console.log('✅ [NotificationService] Marking all notifications as read for user:', user_id);

    const { error } = await supabase
      .from('notifications')
      .update({
        is_read: true,
        read_at: new Date().toISOString(),
      })
      .eq('user_id', user_id)
      .eq('is_read', false);

    if (error) {
      console.error('❌ [NotificationService] Error marking all as read:', error);
      return { success: false };
    }

    return { success: true };
  } catch (err) {
    console.error('❌ [NotificationService] Exception:', err);
    return { success: false };
  }
};

/**
 * Delete a notification
 */
export const deleteNotification = async (notification_id: string): Promise<{ success: boolean }> => {
  try {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notification_id);

    if (error) {
      console.error('❌ [NotificationService] Error deleting notification:', error);
      return { success: false };
    }

    return { success: true };
  } catch (err) {
    console.error('❌ [NotificationService] Exception:', err);
    return { success: false };
  }
};

/**
 * Delete all read notifications for a user
 */
export const deleteReadNotifications = async (user_id: string): Promise<{ success: boolean }> => {
  try {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('user_id', user_id)
      .eq('is_read', true);

    if (error) {
      console.error('❌ [NotificationService] Error deleting read notifications:', error);
      return { success: false };
    }

    return { success: true };
  } catch (err) {
    console.error('❌ [NotificationService] Exception:', err);
    return { success: false };
  }
};
