import { supabase } from './supabase';
import { getEventsToShowOnDashboard } from './dashboardPreferencesService';

/**
 * Get all milestone tasks assigned to the current user
 * All tasks are milestone tasks (task_items table)
 */
export const getUserTasks = async () => {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return [];

    // Get event IDs where user is a member
    const { data: memberEvents, error: memberError } = await supabase
      .from('event_members')
      .select('event_id')
      .eq('user_id', user.user.id);

    if (memberError) throw memberError;
    const memberEventIds = (memberEvents || []).map(em => em.event_id);

    if (memberEventIds.length === 0) {
      return [];
    }

    // Query for milestone tasks assigned to current user
    // First get all event sections for member events
    const { data: eventSections } = await supabase
      .from('event_sections')
      .select('id')
      .in('event_id', memberEventIds);

    if (!eventSections || eventSections.length === 0) {
      return [];
    }

    // Get milestone items for these sections
    const { data: milestoneItems } = await supabase
      .from('milestone_items')
      .select('id, title, section_id')
      .in('section_id', eventSections.map(s => s.id));

    if (!milestoneItems || milestoneItems.length === 0) {
      return [];
    }

    // Get sub-milestones
    const { data: subMilestones } = await supabase
      .from('milestone_sub_items')
      .select('id, title, milestone_id')
      .in('milestone_id', milestoneItems.map(m => m.id));

    if (!subMilestones || subMilestones.length === 0) {
      return [];
    }

    // Get milestone task items assigned to current user
    const { data: milestoneTaskItems, error: milestoneError } = await supabase
      .from('task_items')
      .select(`
        id,
        title,
        description,
        status,
        priority,
        due_date,
        created_at,
        sub_milestone_id,
        assigned_user_id
      `)
      .eq('assigned_user_id', user.user.id)
      .in('sub_milestone_id', subMilestones.map(s => s.id))
      .order('due_date', { ascending: false });

    if (milestoneError) throw milestoneError;
    if (!milestoneTaskItems || milestoneTaskItems.length === 0) {
      return [];
    }

    // Enrich milestone tasks with milestone and event info
    const enrichedTasks = milestoneTaskItems.map(task => {
      const subMilestone = subMilestones.find(sm => sm.id === task.sub_milestone_id);
      const milestone = milestoneItems.find(m => m.id === subMilestone?.milestone_id);
      const eventSection = eventSections.find(s => s.id === milestone?.section_id);

      return {
        ...task,
        task_type: 'milestone',
        milestone_title: milestone?.title || '',
        milestone_id: milestone?.id || '',
        event_name: milestone?.title || 'Unknown Milestone', // Event name is milestone title
        event_id: eventSection?.id || '',
      };
    });

    return enrichedTasks;
  } catch (err) {
    console.error('getUserTasks error:', err);
    return [];
  }
};

/**
 * Get milestone tasks that are due today and assigned to the current user
 * All tasks are milestone tasks from member's events
 */
export const getTodayTasks = async () => {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return [];

    // Get event IDs where user is a member
    const { data: memberEvents, error: memberError } = await supabase
      .from('event_members')
      .select('event_id')
      .eq('user_id', user.user.id);

    if (memberError) throw memberError;
    const memberEventIds = (memberEvents || []).map(em => em.event_id);

    if (memberEventIds.length === 0) {
      return [];
    }

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    // Get today's milestone tasks assigned to current user
    // First get all event sections for member events
    const { data: eventSections } = await supabase
      .from('event_sections')
      .select('id')
      .in('event_id', memberEventIds);

    if (!eventSections || eventSections.length === 0) {
      return [];
    }

    // Get milestone items for these sections
    const { data: milestoneItems } = await supabase
      .from('milestone_items')
      .select('id, title, section_id')
      .in('section_id', eventSections.map(s => s.id));

    if (!milestoneItems || milestoneItems.length === 0) {
      return [];
    }

    // Get sub-milestones
    const { data: subMilestones } = await supabase
      .from('milestone_sub_items')
      .select('id, title, milestone_id')
      .in('milestone_id', milestoneItems.map(m => m.id));

    if (!subMilestones || subMilestones.length === 0) {
      return [];
    }

    // Get milestone task items assigned to current user and due today
    const { data: milestoneTaskItems, error: milestoneError } = await supabase
      .from('task_items')
      .select(`
        id,
        title,
        status,
        priority,
        due_date,
        sub_milestone_id
      `)
      .eq('assigned_user_id', user.user.id)
      .gte('due_date', start.toISOString())
      .lte('due_date', end.toISOString())
      .in('sub_milestone_id', subMilestones.map(s => s.id))
      .order('due_date', { ascending: true });

    if (milestoneError) throw milestoneError;
    if (!milestoneTaskItems || milestoneTaskItems.length === 0) {
      return [];
    }

    // Enrich milestone tasks with milestone info
    const enrichedTodayTasks = milestoneTaskItems.map(task => {
      const subMilestone = subMilestones.find(sm => sm.id === task.sub_milestone_id);
      const milestone = milestoneItems.find(m => m.id === subMilestone?.milestone_id);
      const eventSection = eventSections.find(s => s.id === milestone?.section_id);

      return {
        id: task.id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        due_date: task.due_date,
        event: { id: eventSection?.id, name: milestone?.title }, // Use milestone title as event name
        event_name: milestone?.title || 'Unknown Milestone',
        task_type: 'milestone',
      };
    });

    return enrichedTodayTasks;
  } catch (err) {
    console.error('getTodayTasks error:', err);
    return [];
  }
};

/**
 * Get recent task completion activity logs from event members
 * Only shows activities when members complete tasks (mark as done)
 * Filtered by events where current user is a member
 */
export const getRecentActivityLogs = async (limit = 10) => {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return [];

    // Get all event IDs where user is a member
    const { data: memberEvents, error: memberError } = await supabase
      .from('event_members')
      .select('event_id')
      .eq('user_id', user.user.id);

    if (memberError) throw memberError;

    const memberEventIds = (memberEvents || []).map(em => em.event_id);

    // If user is not a member of any event, return empty array
    if (memberEventIds.length === 0) {
      console.log('🔥 [ACTIVITY LOGS] User is not a member of any event');
      return [];
    }

    // Get only task completion activities from events where user is a member
    console.log('🔥 [ACTIVITY LOGS] Fetching task completion logs for user\'s events:', memberEventIds);

    const { data: logs, error } = await supabase
      .from('activity_logs')
      .select('id, action, details, created_at, user_id, event_id')
      .in('event_id', memberEventIds)  // Filter by events where user is a member
      .in('action', ['task_completed', 'task_done', 'completed_task', 'mark_task_done'])
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('❌ [ACTIVITY LOGS] Error fetching logs:', error);
      throw error;
    }

    console.log('🔥 [ACTIVITY LOGS] Found logs:', logs?.length || 0);

    // Get user profiles for activity log users
    const userIds = (logs || []).map((l: any) => l.user_id).filter(Boolean);
    let profileMap: Record<string, any> = {};

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      (profiles || []).forEach((p: any) => {
        profileMap[p.id] = p;
      });
    }

    // Get event names for activity logs
    const eventIdsInLogs = (logs || []).map((l: any) => l.event_id).filter(Boolean);
    let eventMap: Record<string, any> = {};

    if (eventIdsInLogs.length > 0) {
      const { data: events } = await supabase
        .from('events')
        .select('id, name')
        .in('id', eventIdsInLogs);

      (events || []).forEach((e: any) => {
        eventMap[e.id] = e;
      });
    }

    return (logs || []).map((l: any) => ({
      ...l,
      profiles: profileMap[l.user_id] || null,
      event: eventMap[l.event_id] || null,
    }));
  } catch (err) {
    console.error('getRecentActivityLogs error:', err);
    return [];
  }
};

/**
 * Get pending invitations for the current user, formatted as notifications
 */
export const getPendingInvitationNotifications = async () => {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return [];

    const { data, error } = await supabase
      .from('event_editors')
      .select(`
        id,
        event_id,
        role,
        invited_at,
        events!event_editors_event_id_fkey(name)
      `)
      .eq('user_id', user.user.id)
      .eq('status', 'pending')
      .order('invited_at', { ascending: false });

    if (error) throw error;

    // Format as notifications
    return (data || []).map(invitation => ({
      id: `invitation-${invitation.id}`,
      title: `Event Invitation`,
      message: `You have been invited to join "${(invitation.events as any)?.name || 'Unknown Event'}" as ${invitation.role}`,
      timestamp: invitation.invited_at ? new Date(invitation.invited_at).toLocaleString() : 'Recently',
      type: 'info' as const, // Using info for invitations
      read: false,
      // Additional data for handling the invitation
      invitationId: invitation.id,
      eventId: invitation.event_id,
      role: invitation.role,
    }));
  } catch (err) {
    console.error('getPendingInvitationNotifications error:', err);
    return [];
  }
};

/**
 * Get all events where the user is a member (for activity logs filtering)
 */
export const getUserEvents = async () => {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return [];

    const { data: events, error } = await supabase
      .from('event_members')
      .select(`
        event_id,
        events!fk_event_members_event(
          id,
          name,
          description,
          banner_url,
          banner_image_url
        )
      `)
      .eq('user_id', user.user.id);

    if (error) throw error;

    return (events || [])
      .filter(e => e.events)
      .map(e => ({
        id: (e.events as any).id,
        name: (e.events as any).name,
        description: (e.events as any).description,
        banner_image: (e.events as any).banner_url || (e.events as any).banner_image_url,
      }));
  } catch (err) {
    console.error('getUserEvents error:', err);
    return [];
  }
};

/**
 * Get activity logs with filters (date, event, division, role)
 */
export const getActivityLogsWithFilter = async (
  limit = 25,
  eventIds?: string[],
  dateFilter?: 'today' | 'yesterday' | 'week' | 'month',
  divisionIds?: string[],
  roles?: string[]
) => {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return [];

    // Get all events user is part of
    const { data: userEventMembers } = await supabase
      .from('event_members')
      .select('event_id')
      .eq('user_id', user.user.id);

    const userEventIds = (userEventMembers || []).map(m => m.event_id);

    if (userEventIds.length === 0) {
      return [];
    }

    // Use filtered event IDs if provided, otherwise use all user's events
    const eventIdsToFilter = eventIds && eventIds.length > 0 ? eventIds : userEventIds;

    console.log('🔥 [ACTIVITY LOGS FILTER] Fetching logs for events:', eventIdsToFilter);

    // Build query
    let query = supabase
      .from('activity_logs')
      .select('id, action, details, created_at, user_id, event_id')
      .in('event_id', eventIdsToFilter)
      .in('action', [
        'task_completed', 'task_done', 'completed_task', 'mark_task_done',
        'task_created', 'task_updated', 'task_deleted', 'milestone_completed',
        'milestone_created', 'comment_added', 'meeting_created', 'event_updated',
        'member_joined', 'section_created'
      ])
      .order('created_at', { ascending: false });

    // Apply date filter
    if (dateFilter) {
      const now = new Date();

      if (dateFilter === 'today') {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        const end = new Date(now);
        end.setHours(23, 59, 59, 999);
        query = query.gte('created_at', start.toISOString()).lte('created_at', end.toISOString());
      } else if (dateFilter === 'yesterday') {
        const start = new Date(now);
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        const end = new Date(now);
        end.setDate(end.getDate() - 1);
        end.setHours(23, 59, 59, 999);
        query = query.gte('created_at', start.toISOString()).lte('created_at', end.toISOString());
      } else if (dateFilter === 'week') {
        const start = new Date(now);
        start.setDate(start.getDate() - 7);
        query = query.gte('created_at', start.toISOString());
      } else if (dateFilter === 'month') {
        const start = new Date(now);
        start.setMonth(start.getMonth() - 1);
        query = query.gte('created_at', start.toISOString());
      }
    }

    // Apply limit
    query = query.limit(limit);

    const { data: logs, error } = await query;

    if (error) {
      console.error('❌ [ACTIVITY LOGS FILTER] Error fetching logs:', error);
      throw error;
    }

    console.log('🔥 [ACTIVITY LOGS FILTER] Found logs:', logs?.length || 0);

    // Get user profiles with role and division information
    const userIds = (logs || []).map((l: any) => l.user_id).filter(Boolean);
    let profileMap: Record<string, any> = {};
    let userRolesMap: Record<string, { role: string, division_id?: string }> = {};

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      (profiles || []).forEach((p: any) => {
        profileMap[p.id] = p;
      });

      // Get user roles and divisions from event_members table for each event
      const memberQueries = eventIdsToFilter.map(eventId =>
        supabase
          .from('event_members')
          .select('user_id, role, division_id')
          .eq('event_id', eventId)
          .in('user_id', userIds)
      );

      const memberResults = await Promise.all(memberQueries);
      memberResults.forEach(result => {
        if (result.data) {
          result.data.forEach(member => {
            userRolesMap[member.user_id] = {
              role: member.role,
              division_id: member.division_id || undefined
            };
          });
        }
      });
    }

    // Get event names
    const eventIdsInLogs = (logs || []).map((l: any) => l.event_id).filter(Boolean);
    let eventMap: Record<string, any> = {};

    if (eventIdsInLogs.length > 0) {
      const { data: events } = await supabase
        .from('events')
        .select('id, name')
        .in('id', eventIdsInLogs);

      (events || []).forEach((e: any) => {
        eventMap[e.id] = e;
      });
    }

    // Get division names
    const divisionIdsInLogs = Object.values(userRolesMap)
      .map(user => user.division_id)
      .filter(Boolean) as string[];
    let divisionMap: Record<string, any> = {};

    if (divisionIdsInLogs.length > 0) {
      const { data: divisions } = await supabase
        .from('event_divisions')
        .select('id, name')
        .in('id', divisionIdsInLogs);

      (divisions || []).forEach((d: any) => {
        divisionMap[d.id] = d;
      });
    }

    // Filter logs based on division and role criteria
    let filteredLogs = (logs || []).map((l: any) => ({
      ...l,
      profiles: profileMap[l.user_id] || null,
      event: eventMap[l.event_id] || null,
      userRole: userRolesMap[l.user_id] || null,
      userDivision: userRolesMap[l.user_id]?.division_id ? divisionMap[userRolesMap[l.user_id].division_id] : null,
    }));

    // Apply division filter
    if (divisionIds && divisionIds.length > 0) {
      filteredLogs = filteredLogs.filter(log =>
        log.userRole?.division_id && divisionIds.includes(log.userRole.division_id)
      );
    }

    // Apply role filter
    if (roles && roles.length > 0) {
      filteredLogs = filteredLogs.filter(log =>
        log.userRole?.role && roles.includes(log.userRole.role)
      );
    }

    return filteredLogs;
  } catch (err) {
    console.error('getActivityLogsWithFilter error:', err);
    return [];
  }
};
