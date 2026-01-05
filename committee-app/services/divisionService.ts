// 🗂️ Division Service - All operations related to divisions
import { supabase } from './supabase';
import { 
  Division, 
  DivisionInsert, 
  DivisionUpdate,
  DivisionWithRelations 
} from '../types/database.types';

/**
 * Get all divisions for an event
 * @param eventId Event UUID
 * @returns Array of divisions with member count
 */
export const getEventDivisions = async (
  eventId: string
): Promise<DivisionWithRelations[]> => {
  try {
    const { data, error } = await supabase
      .from('divisions')
      .select(`
        *,
        profiles!divisions_head_id_fkey(
          id,
          full_name,
          avatar_url
        ),
        event_members(id)
      `)
      .eq('event_id', eventId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching divisions:', error);
      throw error;
    }

    // Add member count
    const divisionsWithCounts = data?.map((division: any) => ({
      ...division,
      head: division.profiles,
      member_count: division.event_members?.length || 0,
    })) || [];

    return divisionsWithCounts as DivisionWithRelations[];
  } catch (error) {
    console.error('getEventDivisions error:', error);
    throw error;
  }
};

/**
 * Get a single division by ID
 * @param divisionId Division UUID
 * @returns Division with relations
 */
export const getDivisionById = async (
  divisionId: string
): Promise<DivisionWithRelations> => {
  try {
    const { data, error } = await supabase
      .from('divisions')
      .select(`
        *,
        profiles!divisions_head_id_fkey(
          id,
          full_name,
          avatar_url,
          phone
        ),
        event_members(
          id,
          user_id,
          role,
          joined_at,
          profiles(id, full_name, avatar_url)
        )
      `)
      .eq('id', divisionId)
      .single();

    if (error) {
      console.error('Error fetching division:', error);
      throw error;
    }

    return {
      ...data,
      head: data.profiles,
      member_count: data.event_members?.length || 0,
    } as DivisionWithRelations;
  } catch (error) {
    console.error('getDivisionById error:', error);
    throw error;
  }
};

/**
 * Create a new division
 * @param divisionData Division data to insert
 * @returns Created division
 */
export const createDivision = async (
  divisionData: DivisionInsert
): Promise<Division> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Check if user has permission (owner or admin)
    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', divisionData.event_id)
      .eq('user_id', user.id)
      .single();

    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      throw new Error('Unauthorized: Only owner or admin can create divisions');
    }

    const { data, error } = await supabase
      .from('divisions')
      .insert(divisionData)
      .select()
      .single();

    if (error) {
      console.error('Error creating division:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      divisionData.event_id,
      user.id,
      'created_division',
      'division',
      data.id,
      { division_name: data.name }
    );

    return data as Division;
  } catch (error) {
    console.error('createDivision error:', error);
    throw error;
  }
};

/**
 * Update a division
 * @param divisionId Division UUID
 * @param eventId Event UUID
 * @param updates Partial division data to update
 * @returns Updated division
 */
export const updateDivision = async (
  divisionId: string,
  eventId: string,
  updates: DivisionUpdate
): Promise<Division> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Check if user has permission
    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      throw new Error('Unauthorized: Only owner or admin can update divisions');
    }

    const { data, error } = await supabase
      .from('divisions')
      .update(updates)
      .eq('id', divisionId)
      .select()
      .single();

    if (error) {
      console.error('Error updating division:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      eventId,
      user.id,
      'updated_division',
      'division',
      divisionId,
      { updates }
    );

    return data as Division;
  } catch (error) {
    console.error('updateDivision error:', error);
    throw error;
  }
};

/**
 * Delete a division
 * @param divisionId Division UUID
 * @param eventId Event UUID
 */
export const deleteDivision = async (
  divisionId: string,
  eventId: string
): Promise<void> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Check if user has permission
    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      throw new Error('Unauthorized: Only owner or admin can delete divisions');
    }

    // First, unassign all members from this division
    await supabase
      .from('event_members')
      .update({ division_id: null })
      .eq('division_id', divisionId);

    // Then delete the division
    const { error } = await supabase
      .from('divisions')
      .delete()
      .eq('id', divisionId);

    if (error) {
      console.error('Error deleting division:', error);
      throw error;
    }

    // Log activity
    await logActivity(
      eventId,
      user.id,
      'deleted_division',
      'division',
      divisionId,
      {}
    );
  } catch (error) {
    console.error('deleteDivision error:', error);
    throw error;
  }
};

/**
 * Assign division head
 * @param divisionId Division UUID
 * @param eventId Event UUID
 * @param headId User UUID to assign as head
 * @returns Updated division
 */
export const assignDivisionHead = async (
  divisionId: string,
  eventId: string,
  headId: string | null
): Promise<Division> => {
  return updateDivision(divisionId, eventId, { head_id: headId });
};

/**
 * Get members of a specific division
 * @param divisionId Division UUID
 * @returns Array of members in the division
 */
export const getDivisionMembers = async (divisionId: string) => {
  try {
    const { data, error } = await supabase
      .from('event_members')
      .select(`
        *,
        profiles(
          id,
          full_name,
          avatar_url,
          phone
        )
      `)
      .eq('division_id', divisionId);

    if (error) {
      console.error('Error fetching division members:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('getDivisionMembers error:', error);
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
