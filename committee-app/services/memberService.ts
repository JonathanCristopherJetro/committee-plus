// 👥 Member Service - All operations related to event members
import { supabase } from './supabase';
import { 
  EventMember, 
  EventMemberInsert, 
  EventMemberUpdate,
  EventMemberWithProfile 
} from '../types/database.types';

/**
 * Get all members of an event
 * @param eventId Event UUID
 * @param role Optional filter by role
 * @returns Array of members with profile information
 */
export const getEventMembers = async (
  eventId: string,
  role?: 'owner' | 'admin' | 'member'
): Promise<EventMemberWithProfile[]> => {
  try {
    let query = supabase
      .from('event_members')
      .select(`
        *,
        profiles(
          id,
          full_name,
          avatar_url,
          phone,
          bio
        ),
        divisions(
          id,
          name
        )
      `)
      .eq('event_id', eventId)
      .order('joined_at', { ascending: true });

    if (role) {
      query = query.eq('role', role);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching members:', error);
      throw error;
    }

    return data as EventMemberWithProfile[];
  } catch (error) {
    console.error('getEventMembers error:', error);
    throw error;
  }
};

/**
 * Add a new member to event
 * @param memberData Member data to insert
 * @returns Created member
 */
export const addEventMember = async (
  memberData: EventMemberInsert
): Promise<EventMember> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Check if current user has permission (owner or admin)
    const { data: currentMember } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', memberData.event_id)
      .eq('user_id', user.id)
      .single();

    if (!currentMember || (currentMember.role !== 'owner' && currentMember.role !== 'admin')) {
      throw new Error('Unauthorized: Only owner or admin can add members');
    }

    const { data, error } = await supabase
      .from('event_members')
      .insert({
        ...memberData,
        role: memberData.role || 'member',
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding member:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      memberData.event_id,
      user.id,
      'added_member',
      'member',
      data.id,
      { new_member_id: memberData.user_id, role: data.role }
    );

    return data as EventMember;
  } catch (error) {
    console.error('addEventMember error:', error);
    throw error;
  }
};

/**
 * Update member role or division
 * @param memberId Member UUID
 * @param eventId Event UUID
 * @param updates Partial member data to update
 * @returns Updated member
 */
export const updateEventMember = async (
  memberId: string,
  eventId: string,
  updates: EventMemberUpdate
): Promise<EventMember> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Check if current user has permission (owner or admin)
    const { data: currentMember } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (!currentMember || (currentMember.role !== 'owner' && currentMember.role !== 'admin')) {
      throw new Error('Unauthorized: Only owner or admin can update members');
    }

    const { data, error } = await supabase
      .from('event_members')
      .update(updates)
      .eq('id', memberId)
      .select()
      .single();

    if (error) {
      console.error('Error updating member:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      eventId,
      user.id,
      'updated_member',
      'member',
      memberId,
      { updates }
    );

    return data as EventMember;
  } catch (error) {
    console.error('updateEventMember error:', error);
    throw error;
  }
};

/**
 * Remove a member from event
 * @param memberId Member UUID
 * @param eventId Event UUID
 */
export const removeEventMember = async (
  memberId: string,
  eventId: string
): Promise<void> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Get member to be removed
    const { data: memberToRemove } = await supabase
      .from('event_members')
      .select('user_id, role')
      .eq('id', memberId)
      .single();

    if (!memberToRemove) {
      throw new Error('Member not found');
    }

    // Cannot remove owner
    if (memberToRemove.role === 'owner') {
      throw new Error('Cannot remove event owner');
    }

    // Check if current user has permission
    const { data: currentMember } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (!currentMember || (currentMember.role !== 'owner' && currentMember.role !== 'admin')) {
      throw new Error('Unauthorized: Only owner or admin can remove members');
    }

    const { error } = await supabase
      .from('event_members')
      .delete()
      .eq('id', memberId);

    if (error) {
      console.error('Error removing member:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      eventId,
      user.id,
      'removed_member',
      'member',
      memberId,
      { removed_user_id: memberToRemove.user_id }
    );
  } catch (error) {
    console.error('removeEventMember error:', error);
    throw error;
  }
};

/**
 * Leave an event (current user)
 * @param eventId Event UUID
 */
export const leaveEvent = async (eventId: string): Promise<void> => {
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

    if (member?.role === 'owner') {
      throw new Error('Owner cannot leave event. Transfer ownership first or delete the event.');
    }

    const { error } = await supabase
      .from('event_members')
      .delete()
      .eq('event_id', eventId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error leaving event:', error);
      throw error;
    }
  } catch (error) {
    console.error('leaveEvent error:', error);
    throw error;
  }
};

/**
 * Get member count by role
 * @param eventId Event UUID
 * @returns Object with counts for each role
 */
export const getMemberCountByRole = async (
  eventId: string
): Promise<{ owner: number; admin: number; member: number; total: number }> => {
  try {
    const { data, error } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId);

    if (error) {
      console.error('Error fetching member counts:', error);
      throw error;
    }

    const counts = {
      owner: data.filter(m => m.role === 'owner').length,
      admin: data.filter(m => m.role === 'admin').length,
      member: data.filter(m => m.role === 'member').length,
      total: data.length,
    };

    return counts;
  } catch (error) {
    console.error('getMemberCountByRole error:', error);
    throw error;
  }
};

/**
 * Search members by name
 * @param eventId Event UUID
 * @param searchQuery Search string
 * @returns Array of matching members
 */
export const searchMembers = async (
  eventId: string,
  searchQuery: string
): Promise<EventMemberWithProfile[]> => {
  try {
    const { data, error } = await supabase
      .from('event_members')
      .select(`
        *,
        profiles(
          id,
          full_name,
          avatar_url
        )
      `)
      .eq('event_id', eventId)
      .ilike('profiles.full_name', `%${searchQuery}%`);

    if (error) {
      console.error('Error searching members:', error);
      throw error;
    }

    return data as EventMemberWithProfile[];
  } catch (error) {
    console.error('searchMembers error:', error);
    throw error;
  }
};

/**
 * Get current user's membership info for an event
 * @param eventId Event UUID
 * @returns Member info or null
 */
export const getCurrentUserMembership = async (
  eventId: string
): Promise<EventMemberWithProfile | null> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return null;
    }

    const { data, error } = await supabase
      .from('event_members')
      .select(`
        *,
        profiles(
          id,
          full_name,
          avatar_url
        ),
        divisions(
          id,
          name
        )
      `)
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (error) {
      console.error('Error fetching user membership:', error);
      return null;
    }

    return data as EventMemberWithProfile;
  } catch (error) {
    console.error('getCurrentUserMembership error:', error);
    return null;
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
