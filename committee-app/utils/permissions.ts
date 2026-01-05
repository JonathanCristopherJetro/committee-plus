import { supabase } from '../services/supabase';

// ============================================================================
// PERMISSION HOOKS AND UTILITIES
// ============================================================================

export type UserRole = 'owner' | 'chair' | 'division_head' | 'staff';

export interface UserPermissions {
  role: UserRole;
  divisionId?: string;
  eventId: string;
  canEditEvent: boolean;
  canManageMilestones: boolean;
  canManageSubMilestones: boolean;
  canManageTasks: boolean;
  canDeleteItems: boolean;
  divisionName?: string;
}

export interface EventPermissions {
  isOwner: boolean;
  isEditor: boolean;
  role: UserRole | null;
  canInvite: boolean;
  canEditSettings: boolean;
}

// ============================================================================
// EVENT PERMISSIONS
// ============================================================================

/**
 * Get user permissions for a specific event
 */
export async function getEventPermissions(eventId: string): Promise<EventPermissions> {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) {
      return {
        isOwner: false,
        isEditor: false,
        role: null,
        canInvite: false,
        canEditSettings: false,
      };
    }

    // Check if user is event owner
    const { data: event } = await supabase
      .from('events')
      .select('owner_user_id')
      .eq('id', eventId)
      .single();

    const isOwner = event?.owner_user_id === user.user.id;

    console.log('🔍 [getEventPermissions] User ID:', user.user.id);
    console.log('🔍 [getEventPermissions] Event ID:', eventId);
    console.log('🔍 [getEventPermissions] Is Owner:', isOwner);

    // Check user role in event_members (primary table)
    const { data: member } = await supabase
      .from('event_members')
      .select('role, status')
      .eq('event_id', eventId)
      .eq('user_id', user.user.id)
      .eq('status', 'active')
      .single();

    console.log('🔍 [getEventPermissions] Member data:', member);

    // Fallback to event_editors for backward compatibility
    const { data: editor } = await supabase
      .from('event_editors')
      .select('role, status')
      .eq('event_id', eventId)
      .eq('user_id', user.user.id)
      .eq('status', 'active')
      .single();

    console.log('🔍 [getEventPermissions] Editor data:', editor);

    const role = (member?.role || editor?.role || null) as UserRole;
    const isEditor = !!(member || editor);

    console.log('🔍 [getEventPermissions] Final role:', role);
    console.log('🔍 [getEventPermissions] Can invite:', isOwner || role === 'chair' || role === 'owner');

    return {
      isOwner,
      isEditor,
      role: role,
      canInvite: (isOwner || role === 'chair' || role === 'owner'),
      canEditSettings: isOwner || role === 'chair' || role === 'owner',
    };
  } catch (error) {
    console.error('Error getting event permissions:', error);
    return {
      isOwner: false,
      isEditor: false,
      role: null,
      canInvite: false,
      canEditSettings: false,
    };
  }
}

// ============================================================================
// MILESTONE & TASK PERMISSIONS
// ============================================================================

/**
 * Get detailed user permissions for milestone section within an event
 */
export async function getMilestonePermissions(eventId: string, eventSectionId?: string): Promise<UserPermissions | null> {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return null;

    // Get user role and division from event_members (primary table)
    const { data: member } = await supabase
      .from('event_members')
      .select(`
        role,
        division_id,
        divisions(name)
      `)
      .eq('event_id', eventId)
      .eq('user_id', user.user.id)
      .eq('status', 'active')
      .single();

    // Fallback to event_editors for backward compatibility
    if (!member) {
      const { data: editor } = await supabase
        .from('event_editors')
        .select(`
          role,
          division_id,
          event_divisions(name)
        `)
        .eq('event_id', eventId)
        .eq('user_id', user.user.id)
        .eq('status', 'active')
        .single();

      if (!editor) return null;

      const role = editor.role as UserRole;
      const divisionId = editor.division_id;
      const divisionName = (editor.event_divisions as any)?.name || (editor.event_divisions as any)?.[0]?.name;

      // Calculate permissions for editor (same logic as below)
      const editorPermissions: UserPermissions = {
        role,
        divisionId: divisionId || undefined,
        eventId,
        divisionName,
        canEditEvent: role === 'owner' || role === 'chair',
        canManageMilestones: role === 'owner' || role === 'chair' || role === 'division_head',
        canManageSubMilestones: role === 'owner' || role === 'chair' || role === 'division_head',
        canManageTasks: role === 'owner' || role === 'chair' || role === 'division_head',
        canDeleteItems: role === 'owner' || role === 'chair',
      };

      if (role === 'staff') {
        editorPermissions.canEditEvent = false;
        editorPermissions.canManageMilestones = false;
        editorPermissions.canManageSubMilestones = false;
        editorPermissions.canManageTasks = false;
        editorPermissions.canDeleteItems = false;
      }

      if (role === 'division_head' && !divisionId) {
        return null;
      }

      return editorPermissions;
    }

    const role = member.role as UserRole;
    const divisionId = member.division_id;
    const divisionName = (member.divisions as any)?.name || (member.divisions as any)?.[0]?.name;

    // Calculate permissions based on role
    const permissions: UserPermissions = {
      role,
      divisionId: divisionId || undefined,
      eventId,
      divisionName,

      // Owner and Chair can do everything
      canEditEvent: role === 'owner' || role === 'chair',
      canManageMilestones: role === 'owner' || role === 'chair' || role === 'division_head',
      canManageSubMilestones: role === 'owner' || role === 'chair' || role === 'division_head',
      canManageTasks: role === 'owner' || role === 'chair' || role === 'division_head',
      canDeleteItems: role === 'owner' || role === 'chair',
    };

    // Staff have limited permissions
    if (role === 'staff') {
      permissions.canEditEvent = false;
      permissions.canManageMilestones = false;
      permissions.canManageSubMilestones = false;
      permissions.canManageTasks = false; // Can only update their assigned tasks
      permissions.canDeleteItems = false;
    }

    // Division heads can only manage their own division items
    if (role === 'division_head' && !divisionId) {
      return null; // Invalid state - division head should have division_id
    }

    return permissions;
  } catch (error) {
    console.error('Error getting milestone permissions:', error);
    return null;
  }
}

/**
 * Check if user can manage a specific milestone item
 */
export async function canManageMilestone(milestoneId: string, userId: string): Promise<boolean> {
  try {
    const { data: milestone } = await supabase
      .from('milestone_items')
      .select(`
        section_id,
        division_id,
        event_sections!inner(event_id)
      `)
      .eq('id', milestoneId)
      .single();

    if (!milestone) return false;

    const permissions = await getMilestonePermissions((milestone.event_sections as any).event_id);
    if (!permissions) return false;

    // Chair can manage all milestones
    if (permissions.role === 'chair') return true;

    // Division head can manage milestones in their division
    if (permissions.role === 'division_head' && permissions.divisionId === milestone.division_id) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking milestone permissions:', error);
    return false;
  }
}

/**
 * Check if user can manage a specific sub-milestone
 */
export async function canManageSubMilestone(subMilestoneId: string, userId: string): Promise<boolean> {
  try {
    const { data: subMilestone } = await supabase
      .from('milestone_sub_items')
      .select(`
        milestone_id,
        milestone_items!inner(
          section_id,
          division_id,
          event_sections!inner(event_id)
        )
      `)
      .eq('id', subMilestoneId)
      .single();

    if (!subMilestone) return false;

    // @ts-ignore - Supabase join types are complex
    const milestone = (subMilestone as any).milestone_items;
    // @ts-ignore - Supabase join types are complex
    const permissions = await getMilestonePermissions(milestone.event_sections.event_id);

    if (!permissions) return false;

    // Chair can manage all sub-milestones
    if (permissions.role === 'chair') return true;

    // Division head can manage sub-milestones in their division
    if (permissions.role === 'division_head' && permissions.divisionId === milestone.division_id) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking sub-milestone permissions:', error);
    return false;
  }
}

/**
 * Check if user can manage/update a specific task
 */
export async function canManageTask(taskId: string, userId: string): Promise<boolean> {
  try {
    const { data: task } = await supabase
      .from('task_items')
      .select(`
        assigned_user_id,
        sub_milestone_id,
        milestone_sub_items!inner(
          milestone_id,
          milestone_items!inner(
            section_id,
            division_id,
            event_sections!inner(event_id)
          )
        )
      `)
      .eq('id', taskId)
      .single();

    if (!task) return false;

    // @ts-ignore - Supabase join types are complex
    const milestone = task.milestone_sub_items.milestone_items as any;
    const permissions = await getMilestonePermissions(milestone.event_sections.event_id);

    if (!permissions) return false;

    // Chair can manage all tasks
    if (permissions.role === 'chair') return true;

    // Task is assigned to current user (staff permission)
    if (task.assigned_user_id === userId) return true;

    // Division head can manage tasks in their division
    if (permissions.role === 'division_head' && permissions.divisionId === milestone.division_id) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking task permissions:', error);
    return false;
  }
}

// ============================================================================
// REACT HOOKS FOR PERMISSIONS
// ============================================================================

export async function useEventPermissions(eventId: string): Promise<EventPermissions> {
  return await getEventPermissions(eventId);
}

export async function useMilestonePermissions(eventId: string): Promise<UserPermissions | null> {
  return await getMilestonePermissions(eventId);
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get all active editors for an event
 */
export async function getEventEditors(eventId: string) {
  try {
    const { data, error } = await supabase
      .from('event_editors')
      .select(`
        id,
        role,
        status,
        invited_at,
        event_divisions(name),
        profiles:invited_by_user_id(full_name),
        user:user_id(email, raw_user_meta_data)
      `)
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting event editors:', error);
    return [];
  }
}

/**
 * Get divisions for an event
 */
export async function getEventDivisions(eventId: string) {
  try {
    const { data, error } = await supabase
      .from('event_divisions')
      .select(`
        id,
        name,
        description,
        color,
        head_user_id,
        profiles:head_user_id(full_name)
      `)
      .eq('event_id', eventId)
      .order('name');

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting event divisions:', error);
    return [];
  }
}

/**
 * Invite user to event with specific role
 */
export async function inviteEditor(
  eventId: string,
  email: string,
  role: UserRole,
  divisionId?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) {
      return { success: false, message: 'Not authenticated' };
    }

    // Check if inviter has chair permissions
    const permissions = await getEventPermissions(eventId);
    if (!permissions.canInvite) {
      return { success: false, message: 'Insufficient permissions to invite users' };
    }

    // Look up user id by email via RPC (avoids direct auth.users query)
    console.log('🔍 [inviteEditor] Checking RPC function existence for email:', email);
    let { data: userId, error: rpcError } = await supabase.rpc('get_user_id_by_email', { p_email: email });

    console.log('🔍 [inviteEditor] RPC userId result:', userId);
    console.log('🔍 [inviteEditor] RPC error:', rpcError);

    if (rpcError) {
      console.error('❌ [inviteEditor] RPC function error:', rpcError);
      return {
        success: false,
        message: `RPC function error: ${rpcError.message}. Make sure get_user_id_by_email function exists in database.`
      };
    }

    if (!userId) {
      console.warn('⚠️ [inviteEditor] User not found for email:', email);
      return { success: false, message: 'User not found. Make sure they have registered first.' };
    }

    console.log('✅ [inviteEditor] Found user ID:', userId);

    // Check if already invited/member in event_members (primary table)
    const { data: existingMember } = await supabase
      .from('event_members')
      .select('id, status')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .in('status', ['pending', 'active'])
      .single();

    // Also check in event_editors for backward compatibility
    const { data: existingInvite } = await supabase
      .from('event_editors')
      .select('id, status')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .in('status', ['pending', 'active'])
      .single();

    if (existingMember) {
      const statusMessage = existingMember.status === 'active' ? 'already a member' : 'already invited';
      return { success: false, message: `User is ${statusMessage} of this event` };
    }
    
    if (existingInvite) {
      const statusMessage = existingInvite.status === 'active' ? 'already a member' : 'already invited';
      return { success: false, message: `User is ${statusMessage} of this event` };
    }

    // For proper invitation flow: only create invitation entry
    // User will be added to event_members only after they accept the invitation

    // Create invitation entry only in event_editors table
    const inviteData: any = {
      event_id: eventId,
      user_id: userId,
      role,
      invited_by_user_id: user.user.id,
      status: 'pending',
      invited_at: new Date().toISOString(),
    };

    // Include division_id for all roles if provided (optional for invitations)
    console.log('🔍 [inviteEditor] Division ID received:', divisionId, 'for role:', role);

    if (divisionId) {
      inviteData.division_id = divisionId;
    }

    const { error: inviteError } = await supabase
      .from('event_editors')
      .insert(inviteData);

    if (inviteError) throw inviteError;

    return { success: true, message: 'Invitation sent successfully' };
  } catch (error) {
    console.error('Error inviting editor:', error);
    return { success: false, message: 'Failed to send invitation' };
  }
}

export default {
  getEventPermissions,
  getMilestonePermissions,
  canManageMilestone,
  canManageSubMilestone,
  canManageTask,
  getEventEditors,
  getEventDivisions,
  inviteEditor,
  async acceptInvitation(invitationId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;
      const { data, error } = await supabase.rpc('accept_event_invitation', { p_invitation_id: invitationId, p_user_id: user.id });
      if (error) return false;
      return data === true;
    } catch {
      return false;
    }
  },
  async declineInvitation(invitationId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;
      const { data, error } = await supabase.rpc('decline_event_invitation', { p_invitation_id: invitationId, p_user_id: user.id });
      if (error) return false;
      return data === true;
    } catch {
      return false;
    }
  },
  async removeMember(memberId: string, eventId: string): Promise<{ success: boolean; message: string }> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user?.user) {
        return { success: false, message: 'Not authenticated' };
      }

      // Check permissions first
      const permissions = await getEventPermissions(eventId);
      if (!permissions.canEditSettings) {
        return { success: false, message: 'Insufficient permissions to remove members' };
      }

      const { data, error } = await supabase.rpc('remove_event_member', {
        p_member_id: memberId,
        p_remover_id: user.user.id
      });

      if (error) throw error;

      if (data === true) {
        return { success: true, message: 'Member removed successfully' };
      } else {
        return { success: false, message: 'Failed to remove member' };
      }
    } catch (error) {
      console.error('Error removing member:', error);
      return { success: false, message: 'Failed to remove member' };
    }
  },
};
