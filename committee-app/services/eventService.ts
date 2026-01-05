// 🎯 Event Service - All operations related to events
import { supabase } from './supabase';
import { getEventsToShowOnDashboard } from './dashboardPreferencesService';
import { 
  Event, 
  EventInsert, 
  EventUpdate, 
  EventWithRelations 
} from '../types/database.types';

/**
 * Get all events that the current user is a member of
 * @param status Optional filter by event status
 * @returns Array of events with member count and task statistics
 */
export const getAllEvents = async (status?: string): Promise<EventWithRelations[]> => {
  try {
    console.log('🔍 [DEBUG] Starting getAllEvents...');

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      console.error('❌ [ERROR] User not authenticated:', userError);
      return [] as EventWithRelations[];
    }

    console.log('✅ [DEBUG] User authenticated:', user.id);

    // Get events where user is either creator OR an active/accepted member
    // Accept members who:
    // 1. Have invite_status = 'accepted' (invited members who accepted)
    // 2. Have status = 'active' (members who joined via code and got approved)
    const { data: memberEvents } = await supabase
      .from('event_members')
      .select('event_id')
      .eq('user_id', user.id)
      .or('invite_status.eq.accepted,status.eq.active');
    
    const memberEventIds = memberEvents?.map(m => m.event_id) || [];
    console.log('👥 [DEBUG] User is member of', memberEventIds.length, 'events');

    // Get events where user is the creator (simpler approach, no RLS recursion)
    let query = supabase
      .from('events')
      .select(`
        *,
        divisions(id)
      `);
    
    // Filter: user created the event OR user is a member
    if (memberEventIds.length > 0) {
      query = query.or(`created_by.eq.${user.id},id.in.(${memberEventIds.join(',')})`);
    } else {
      query = query.eq('created_by', user.id);
    }
    
    query = query.order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data: eventsData, error: eventsError } = await query;

    if (eventsError) {
      console.error('❌ [ERROR] Failed to get events data:', eventsError);
      return [] as EventWithRelations[];
    }

    console.log('✅ [DEBUG] Found events:', eventsData?.length || 0);

    // Get member counts and task statistics for all events
    const eventIds = eventsData?.map((e: any) => e.id) || [];
    let memberCounts: Record<string, number> = {};
    let taskStats: Record<string, { total: number; completed: number }> = {};

    if (eventIds.length > 0) {
      // Get member counts (include both invited members and code-joined members)
      const { data: membersData } = await supabase
        .from('event_members')
        .select('event_id')
        .in('event_id', eventIds)
        .or('invite_status.eq.accepted,status.eq.active');

      // Count members per event
      membersData?.forEach((m: any) => {
        memberCounts[m.event_id] = (memberCounts[m.event_id] || 0) + 1;
      });

      // Get task statistics for each event from task_items table
      for (const eventId of eventIds) {
        try {
          // Get event sections for this event
          const { data: sections } = await supabase
            .from('event_sections')
            .select('id')
            .eq('event_id', eventId);

          if (sections && sections.length > 0) {
            const sectionIds = sections.map(s => s.id);

            // Get milestones
            const { data: milestones } = await supabase
              .from('milestone_items')
              .select('id')
              .in('section_id', sectionIds);

            if (milestones && milestones.length > 0) {
              const milestoneIds = milestones.map(m => m.id);

              // Get sub-milestones
              const { data: subMilestones } = await supabase
                .from('milestone_sub_items')
                .select('id')
                .in('milestone_id', milestoneIds);

              if (subMilestones && subMilestones.length > 0) {
                const subMilestoneIds = subMilestones.map(s => s.id);

                // Count total tasks and completed tasks
                const { data: totalTasksData } = await supabase
                  .from('task_items')
                  .select('id', { count: 'exact' })
                  .in('sub_milestone_id', subMilestoneIds);

                const { data: completedTasksData } = await supabase
                  .from('task_items')
                  .select('id', { count: 'exact' })
                  .in('sub_milestone_id', subMilestoneIds)
                  .in('status', ['completed', 'done']);

                taskStats[eventId] = {
                  total: totalTasksData?.length || 0,
                  completed: completedTasksData?.length || 0,
                };
              } else {
                taskStats[eventId] = { total: 0, completed: 0 };
              }
            } else {
              taskStats[eventId] = { total: 0, completed: 0 };
            }
          } else {
            taskStats[eventId] = { total: 0, completed: 0 };
          }
        } catch (error) {
          console.error(`Error getting task stats for event ${eventId}:`, error);
          taskStats[eventId] = { total: 0, completed: 0 };
        }
      }
    }
    
    // Fetch creator profiles for all events (two-step approach)
    const creatorIds = eventsData?.map((e: any) => e.created_by).filter(Boolean) || [];
    let creatorProfiles: Record<string, any> = {};
    
    console.log('🔍 [DEBUG] Creator IDs to fetch:', creatorIds);
    
    if (creatorIds.length > 0) {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', creatorIds);
      
      if (profilesError) {
        console.error('❌ [ERROR] Failed to fetch creator profiles:', profilesError);
      } else {
        console.log('✅ [DEBUG] Profiles data:', profiles);
        // Map profiles by user ID for easy lookup
        profiles?.forEach((profile: any) => {
          creatorProfiles[profile.id] = profile;
        });
        console.log('✅ [DEBUG] Fetched', profiles?.length || 0, 'creator profiles');
      }
    } else {
      console.log('⚠️ [DEBUG] No creator IDs found in events');
    }

    const eventsWithCounts = (eventsData || []).map((event: any) => {
      const eventTaskStats = taskStats[event.id] || { total: 0, completed: 0 };
      return {
        ...event,
        creator: creatorProfiles[event.created_by] || null, // Add creator profile
        member_count: memberCounts[event.id] || 0, // Count from event_members table
        task_count: eventTaskStats.total,
        completed_task_count: eventTaskStats.completed,
      };
    });

    return eventsWithCounts as EventWithRelations[];
  } catch (error) {
    console.error('❌ [ERROR] getAllEvents failed:', error);
    // Always return empty array to ensure empty state works
    return [] as EventWithRelations[];
  }
};

/**
 * Get a single event by ID with full details
 * @param eventId Event UUID
 * @returns Event with relations (members, divisions, tasks)
 */
export const getEventById = async (eventId: string): Promise<EventWithRelations> => {
  try {
    // First, get the event with basic relations (without nested profiles)
    const { data: eventData, error: eventError } = await supabase
      .from('events')
      .select(`
        *,
        logo_url,
        banner_url,
        event_members(
          id,
          user_id,
          role,
          division_id,
          joined_at
        ),
        divisions(
          id,
          name,
          description,
          head_id
        ),
        tasks(
          id,
          title,
          status,
          priority,
          due_date
        )
      `)
      .eq('id', eventId)
      .single();

    if (eventError) {
      console.error('Error fetching event:', eventError);
      throw eventError;
    }

    // Count active members (include both invited members and code-joined members)
    const { count: memberCount } = await supabase
      .from('event_members')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .or('invite_status.eq.accepted,status.eq.active');

    console.log('📊 [DEBUG] Member count for event:', memberCount);

    // Then, fetch profiles for event members separately
    if (eventData.event_members && eventData.event_members.length > 0) {
      const userIds = eventData.event_members.map((member: any) => member.user_id);
      const { data: memberProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      if (profilesError) {
        console.error('Error fetching member profiles:', profilesError);
        // Continue without profiles rather than failing completely
      } else {
        // Map profiles to members
        eventData.event_members = eventData.event_members.map((member: any) => {
          const profile = memberProfiles?.find((p: any) => p.id === member.user_id);
          return {
            ...member,
            profiles: profile || null
          };
        });
      }
    }

    // Fetch profiles for division heads separately
    if (eventData.divisions && eventData.divisions.length > 0) {
      const headIds = eventData.divisions
        .map((division: any) => division.head_id)
        .filter((id: string | null) => id !== null);
      
      if (headIds.length > 0) {
        const { data: headProfiles, error: headProfilesError } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', headIds);

        if (headProfilesError) {
          console.error('Error fetching division head profiles:', headProfilesError);
          // Continue without profiles rather than failing completely
        } else {
          // Map profiles to divisions
          eventData.divisions = eventData.divisions.map((division: any) => {
            const profile = headProfiles?.find((p: any) => p.id === division.head_id);
            return {
              ...division,
              profiles: profile || null
            };
          });
        }
      }
    }

    // Add member_count to the returned data
    return {
      ...eventData,
      member_count: memberCount || 0,
    } as EventWithRelations;
  } catch (error) {
    console.error('getEventById error:', error);
    throw error;
  }
};

/**
 * Create a new event and automatically add creator as owner
 * @param eventData Event data to insert
 * @returns Created event
 */
export const createEvent = async (eventData: EventInsert): Promise<Event> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Insert event
    const { data: event, error: eventError } = await supabase
      .from('events')
      .insert({
        ...eventData,
        created_by: user.id,
        status: eventData.status || 'planning',
      })
      .select()
      .single();

    if (eventError) {
      console.error('Error creating event:', eventError);
      throw eventError;
    }

    // Automatically add creator as owner in event_members
    // Use upsert to handle case where trigger already added the owner
    const { error: memberError } = await supabase
      .from('event_members')
      .upsert({
        event_id: event.id,
        user_id: user.id,
        role: 'owner', // Event creator is 'owner'
        status: 'active', // Owner is automatically active
      }, {
        onConflict: 'event_id,user_id', // Upsert based on unique constraint
        ignoreDuplicates: false // Allow upsert to update if needed
      });

    if (memberError) {
      console.error('Error adding owner to event:', memberError);
      // Rollback: delete the event
      await supabase.from('events').delete().eq('id', event.id);
      throw memberError;
    }

    console.log('✅ Event created successfully with owner as member');

    // Log activity
    await logActivity(event.id, user.id, 'created_event', 'event', event.id, {
      event_name: event.name,
    });

    return event as Event;
  } catch (error) {
    console.error('createEvent error:', error);
    throw error;
  }
};

/**
 * Update an existing event (owner/admin only)
 * @param eventId Event UUID
 * @param updates Partial event data to update
 * @returns Updated event
 */
export const updateEvent = async (
  eventId: string, 
  updates: EventUpdate
): Promise<Event> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Check if user is owner or admin
    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      throw new Error('Unauthorized: Only owner or admin can update event');
    }

    const { data, error } = await supabase
      .from('events')
      .update(updates)
      .eq('id', eventId)
      .select()
      .single();

    if (error) {
      console.error('Error updating event:', error);
      throw error;
    }

    // Log activity
    await logActivity(eventId, user.id, 'updated_event', 'event', eventId, {
      updates,
    });

    return data as Event;
  } catch (error) {
    console.error('updateEvent error:', error);
    throw error;
  }
};

/**
 * Delete an event (owner only)
 * @param eventId Event UUID
 */
export const deleteEvent = async (eventId: string): Promise<void> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Check if user is owner
    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (!member || member.role !== 'owner') {
      throw new Error('Unauthorized: Only owner can delete event');
    }

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', eventId);

    if (error) {
      console.error('Error deleting event:', error);
      throw error;
    }
  } catch (error) {
    console.error('deleteEvent error:', error);
    throw error;
  }
};

/**
 * Update event status
 * @param eventId Event UUID
 * @param status New status
 * @returns Updated event
 */
export const updateEventStatus = async (
  eventId: string,
  status: 'planning' | 'in_progress' | 'completed' | 'cancelled'
): Promise<Event> => {
  return updateEvent(eventId, { status });
};

/**
 * Check if current user has permission to edit event
 * @param eventId Event UUID
 * @returns Boolean indicating if user can edit
 */
export const canEditEvent = async (eventId: string): Promise<boolean> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.log('❌ [canEditEvent] User not authenticated');
      return false;
    }

    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    const canEdit = member && (
      member.role === 'owner' || 
      member.role === 'admin' || 
      member.role === 'chair'  // Chairman can also edit
    );

    console.log('🔐 [canEditEvent] User role:', member?.role, 'Can edit:', canEdit);
    
    return canEdit;
  } catch (error) {
    console.error('❌ [canEditEvent] Error:', error);
    return false;
  }
};

/**
 * Check if current user is owner of event
 * @param eventId Event UUID
 * @returns Boolean indicating if user is owner
 */
export const isEventOwner = async (eventId: string): Promise<boolean> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return false;
    }

    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    return member?.role === 'owner';
  } catch (error) {
    console.error('isEventOwner error:', error);
    return false;
  }
};

/**
 * Get events for dashboard display (filtered by user preferences)
 * @returns Array of events that should be shown on dashboard
 */
export const getEventsForDashboard = async (): Promise<EventWithRelations[]> => {
  try {
    console.log('🔍 [DEBUG] Starting getEventsForDashboard...');

    // Get all user events first
    const allEvents = await getAllEvents();

    // Get event IDs that should be shown on dashboard
    const eventIdsToShow = await getEventsToShowOnDashboard();

    console.log('📊 [DEBUG] Events to show on dashboard:', eventIdsToShow);
    console.log('🎯 [DEBUG] Total events user has:', allEvents.length);

    // Filter events based on dashboard preferences
    const dashboardEvents = allEvents.filter(event =>
      eventIdsToShow.includes(event.id)
    );

    console.log('✅ [DEBUG] Filtered dashboard events:', dashboardEvents.length);

    return dashboardEvents;
  } catch (error) {
    console.error('❌ [ERROR] getEventsForDashboard failed:', error);
    return [];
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
    // Don't throw error for activity logging failures
    console.error('Error logging activity:', error);
  }
};
