import { supabase } from './supabase';

export interface DashboardPreference {
  id: string;
  user_id: string;
  event_id: string;
  show_on_dashboard: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Get all dashboard preferences for the current user
 */
export const getDashboardPreferences = async (): Promise<DashboardPreference[]> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('dashboard_preferences')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('getDashboardPreferences error:', error);
    throw error;
  }
};

/**
 * Get dashboard preference for a specific event
 */
export const getEventDashboardPreference = async (eventId: string): Promise<DashboardPreference | null> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('dashboard_preferences')
      .select('*')
      .eq('user_id', user.id)
      .eq('event_id', eventId)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "not found"
    return data || null;
  } catch (error) {
    console.error('getEventDashboardPreference error:', error);
    throw error;
  }
};

/**
 * Set dashboard preference for an event (create or update)
 */
export const setEventDashboardPreference = async (
  eventId: string,
  showOnDashboard: boolean
): Promise<DashboardPreference> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('User not authenticated');

    // First check if preference already exists
    const existingPreference = await getEventDashboardPreference(eventId);

    if (existingPreference) {
      // Update existing preference
      const { data, error } = await supabase
        .from('dashboard_preferences')
        .update({
          show_on_dashboard: showOnDashboard,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('event_id', eventId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Create new preference
      const { data, error } = await supabase
        .from('dashboard_preferences')
        .insert({
          user_id: user.id,
          event_id: eventId,
          show_on_dashboard: showOnDashboard
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (error) {
    console.error('setEventDashboardPreference error:', error);
    throw error;
  }
};

/**
 * Delete dashboard preference for an event (will default to showing on dashboard)
 */
export const deleteEventDashboardPreference = async (eventId: string): Promise<void> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('dashboard_preferences')
      .delete()
      .eq('user_id', user.id)
      .eq('event_id', eventId);

    if (error) throw error;
  } catch (error) {
    console.error('deleteEventDashboardPreference error:', error);
    throw error;
  }
};

/**
 * Get event IDs that should be shown on dashboard
 * Default behavior: If no preference exists for an event, show it on dashboard
 */
export const getEventsToShowOnDashboard = async (): Promise<string[]> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('User not authenticated');

    // Get all events user is a member of
    const { data: userEvents, error: eventsError } = await supabase
      .from('event_members')
      .select('event_id')
      .eq('user_id', user.id);

    if (eventsError) throw eventsError;

    const allUserEventIds = (userEvents || []).map(e => e.event_id);

    // Get dashboard preferences
    const preferences = await getDashboardPreferences();
    
    // Create a map of preferences
    const preferenceMap = new Map<string, boolean>();
    preferences.forEach(pref => {
      preferenceMap.set(pref.event_id, pref.show_on_dashboard);
    });

    // Filter events: show if no preference exists OR if preference is true
    const eventIdsToShow = allUserEventIds.filter(eventId => {
      const preference = preferenceMap.get(eventId);
      // If no preference exists, default to true (show on dashboard)
      return preference === undefined || preference === true;
    });

    console.log('📊 [Dashboard Preferences] Total user events:', allUserEventIds.length);
    console.log('📊 [Dashboard Preferences] Events to show:', eventIdsToShow.length);
    console.log('📊 [Dashboard Preferences] Event IDs:', eventIdsToShow);

    return eventIdsToShow;
  } catch (error) {
    console.error('getEventsToShowOnDashboard error:', error);
    // On error, try to show all user events as fallback
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: userEvents } = await supabase
        .from('event_members')
        .select('event_id')
        .eq('user_id', user.id);

      return (userEvents || []).map(e => e.event_id);
    } catch (fallbackError) {
      console.error('Fallback also failed:', fallbackError);
      return [];
    }
  }
};
