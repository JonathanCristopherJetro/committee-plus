import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, ScrollView, TextInput, Modal, Alert, ActivityIndicator, Dimensions, Platform, Image, AppState, AppStateStatus } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import CustomBottomNavigation from '../../components/common/CustomBottomNavigation';
import { CreateEventDrawer } from '../../components/specific/CreateEventDrawer';
import { EventCard } from '../../components/specific/EventCard';
import { EventListCard } from '../../components/specific/EventListCard';
import { JoinEventModal } from '../../components/specific/JoinEventModal';
import { supabase } from '../../services/supabase';
import { getAllEvents, createEvent, updateEvent, deleteEvent } from '../../services/eventService';
import { createDivision } from '../../services/divisionService';
import { getEventDashboardPreference } from '../../services/dashboardPreferencesService';
import { EventWithRelations } from '../../types/database.types';

export const EventsListScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { palette, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('All');
  const [events, setEvents] = useState<EventWithRelations[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<EventWithRelations[]>([]);
  const [dashboardPrefs, setDashboardPrefs] = useState<Map<string, boolean>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateEventDrawer, setShowCreateEventDrawer] = useState(false);
  const [showJoinEventModal, setShowJoinEventModal] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const [layoutRecalc, setLayoutRecalc] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>();

  // FIXED: Enhanced responsive dimensions with app state awareness
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
  const headerHeight = Platform.OS === 'ios' ? 110 : 90;
  const blueBackgroundHeight = Math.min(screenHeight * 0.4, 350);
  const bottomNavHeight = 70;
  
  // FIXED: Enhanced safe area handling with fallback
  const safeAreaBottom = Math.max(insets.bottom, 20);
  const safeAreaTop = Math.max(insets.top, 0);

  // FIXED: App State Change Handler
  const handleAppStateChange = useCallback((nextAppState: AppStateStatus) => {
    console.log('🔄 [EventsListScreen] App state changed:', appState, '->', nextAppState);
    setAppState(nextAppState);
    
    if (nextAppState === 'active') {
      console.log('🔄 [EventsListScreen] App resumed, triggering layout recalculation');
      // Force layout recalculation
      setLayoutRecalc(true);
      setTimeout(() => setLayoutRecalc(false), 300);
      
      // Reload events to ensure fresh data
      loadEvents();
    }
  }, [appState]);

  useEffect(() => {
    // Add AppState listener
    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      appStateSubscription?.remove();
    };
  }, [handleAppStateChange]);

  useEffect(() => {
    loadEvents();
  }, []);

  // Handle refresh parameter from navigation (e.g., after event deletion)
  useEffect(() => {
    if (route.params?.refresh) {
      console.log('🔄 [EventsListScreen] Received refresh parameter, reloading events');
      loadEvents();
      // Clear the refresh parameter after processing
      navigation.setParams({ refresh: false });
    }
  }, [route.params?.refresh]);

  // Get current user ID for presence tracking
  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const { data: session } = await supabase.auth.getSession();
        setCurrentUserId(session.session?.user?.id);
      } catch (error) {
        console.error('Error getting current user:', error);
      }
    };

    getCurrentUser();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const eventsData = await getAllEvents();
      setEvents(eventsData || []);

      // Load dashboard preferences for all events
      if (eventsData && eventsData.length > 0) {
        const prefsMap = new Map<string, boolean>();
        await Promise.all(
          eventsData.map(async (event) => {
            try {
              const pref = await getEventDashboardPreference(event.id);
              prefsMap.set(event.id, pref?.show_on_dashboard ?? true);
            } catch (error) {
              console.error('Error loading pref for event:', event.id, error);
              prefsMap.set(event.id, true); // Default true
            }
          })
        );
        setDashboardPrefs(prefsMap);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  // Effect to filter events when activeTab or dashboardPrefs change
  useEffect(() => {
    // Filter events instantly using cached preferences (no async operations)
    switch (activeTab) {
      case 'Active':
        // Show only events with dashboard preference set to true
        const activeEvents = events.filter(event =>
          dashboardPrefs.get(event.id) ?? true // Default true if not found
        );
        setFilteredEvents(activeEvents);
        break;
      case 'Draft':
        setFilteredEvents(events.filter(event => event.status === 'planning'));
        break;
      default:
        setFilteredEvents(events); // All
        break;
    }
  }, [activeTab, events, dashboardPrefs]);

  const handleEventPress = (eventId: string) => {
    navigation.navigate('EventDetail', { eventId });
  };

  // Callback to update dashboard preferences locally (for instant UI feedback)
  const updateDashboardPreference = (eventId: string, showOnDashboard: boolean) => {
    setDashboardPrefs(prevPrefs => {
      const newPrefs = new Map(prevPrefs);
      newPrefs.set(eventId, showOnDashboard);
      return newPrefs;
    });
  };

  const renderEventCard = (event: EventWithRelations) => {
    const progress = event.task_count > 0
      ? (event.completed_task_count / event.task_count) * 100
      : 0;

    // Get initial toggle state from cached preferences to avoid animation
    const initialToggleState = dashboardPrefs.get(event.id) ?? true;

    return (
      <EventListCard
        key={event.id}
        eventId={event.id}
        eventName={event.name}
        category={event.status === 'completed' ? 'Completed' :
                 event.status === 'in_progress' ? 'In Progress' :
                 event.status === 'planning' ? 'Planning' :
                 event.status === 'cancelled' ? 'Cancelled' : 'Unknown'}
        progress={progress}
        date={event.end_date
          ? new Date(event.end_date).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })
          : 'No date'}
        memberCount={event.member_count || 0}
        taskCount={event.task_count || 0}
        completedTaskCount={event.completed_task_count || 0}
        imageUrl={event.logo_image_url}
        onPress={() => handleEventPress(event.id)}
        isActiveTab={activeTab === 'Active'}
        eventStatus={event.status}
        initialToggleState={initialToggleState}
        onPreferenceChange={updateDashboardPreference}
        currentUserId={currentUserId}
      />
    );
  };

  // Render CreateEventDrawer handler
  const renderCreateEventDrawer = () => (
    <CreateEventDrawer
      visible={showCreateEventDrawer}
      onClose={() => setShowCreateEventDrawer(false)}
      onSubmit={async (eventData: any) => {
        try {
          console.log('📝 [DEBUG] Creating event with data:', eventData);
        
        // Validate required fields
        if (!eventData.name || !eventData.startDate || !eventData.endDate) {
          Alert.alert('Error', 'Please fill in all required fields (Name, Start Date, End Date)');
          return;
        }

        // Call createEvent service to save to database
        const createdEvent = await createEvent({
          name: eventData.name.trim(),
          description: eventData.description?.trim() || null,
          start_date: eventData.startDate.toISOString(),
          end_date: eventData.endDate.toISOString(),
          location: eventData.location?.trim() || null,
          budget: eventData.budget ? parseFloat(eventData.budget) : null,
          status: 'planning',
        });

        // Create divisions if provided
        if (eventData.divisions && eventData.divisions.length > 0) {
          try {
            const divisionPromises = eventData.divisions.map((divisionName: string) => 
              createDivision({
                event_id: createdEvent.id,
                name: divisionName.trim(),
                description: null,
              })
            );
            await Promise.all(divisionPromises);
            console.log('✅ [DEBUG] Divisions created successfully');
          } catch (divisionError) {
            console.error('❌ [DEBUG] Failed to create divisions:', divisionError);
            // Don't fail the whole event creation if divisions fail
            Alert.alert('Warning', 'Event created successfully, but some divisions could not be created. Please try adding them manually.');
          }
        }

        console.log('✅ [DEBUG] Event created successfully');

        // Close the drawer
        setShowCreateEventDrawer(false);

        // Reload events to show the new event
        await loadEvents();

        // Show success message
        Alert.alert('Success', 'Event created successfully!');
      } catch (error) {
        console.error('❌ [DEBUG] Failed to create event:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to create event';
        Alert.alert('Error', `Failed to create event: ${errorMessage}`);
      }
    }}
    />
  );

  // Loading state
  if (loading) {
    return (
      <>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          

          {/* Header */}
          <View style={[styles.header, { 
            paddingBottom: headerHeight - 60,
            zIndex: 10,
            elevation: 10,
            paddingTop: safeAreaTop + SPACING.md // Account for safe area
          }]}>
            <Text style={styles.headerTitle}>Events</Text>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => setShowJoinEventModal(true)}
              >
                <Ionicons name="person-add" size={22} color={COLORS.textWhite} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => setShowCreateEventDrawer(true)}
              >
                <Ionicons name="add-circle" size={22} color={COLORS.textWhite} />
              </TouchableOpacity>
            </View>
          </View>

          {/* FIXED: Tab Container - positioned to overlap with blue background */}
          <View style={[styles.tabContainerWrapper, { 
            top: headerHeight - 40 + safeAreaTop, // Account for safe area
            zIndex: 20
          }]}>
            <View style={styles.tabContainer}>
              {['All', 'Active', 'Draft'].map(tab => (
                <TouchableOpacity
                  key={tab}
                  style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text style={[styles.tabText, activeTab === tab ? styles.tabTextActive : styles.tabTextInactive]}>
                    {tab}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          {/* Loading container with proper bottom padding */}
          <View style={[styles.loadingContainer, { 
            paddingBottom: bottomNavHeight + safeAreaBottom,
            marginTop: blueBackgroundHeight * 0.5, // Start loading content after overlap
            paddingTop: layoutRecalc ? safeAreaTop : 0
          }]}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading events...</Text>
          </View>
          
          {/* CustomBottomNavigation with wrapper */}
          <View style={[styles.bottomNavWrapper, { zIndex: 999 }]}>
            <CustomBottomNavigation />
          </View>
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  
  // Error state
  if (error) {
    return (
      <>
        <View style={[styles.container, { backgroundColor: palette.backgroundSecondary }]}>
          <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={isDark ? palette.bottomBar : COLORS.primary} />


          {/* Header */}
          <View style={[styles.header, { 
            paddingBottom: headerHeight - 60,
            zIndex: 10,
            elevation: 10,
            paddingTop: safeAreaTop + SPACING.md
          }]}>
            <Text style={styles.headerTitle}>Events</Text>
            <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => setShowJoinEventModal(true)}
            >
              <Ionicons name="person-add" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => setShowCreateEventDrawer(true)}
            >
              <Ionicons name="add-circle" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
          </View>
          </View>

          {/* FIXED: Tab Container - positioned to overlap with blue background */}
          <View style={[styles.tabContainerWrapper, { 
            top: headerHeight - 40 + safeAreaTop,
            zIndex: 20
          }]}>
            <View style={styles.tabContainer}>
              {['All', 'Active', 'Draft'].map(tab => (
                <TouchableOpacity
                  key={tab}
                  style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text style={[styles.tabText, activeTab === tab ? styles.tabTextActive : styles.tabTextInactive]}>
                    {tab}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          {/* Error container with proper bottom padding */}
          <View style={[styles.errorContainer, { 
            paddingBottom: bottomNavHeight + safeAreaBottom,
            marginTop: blueBackgroundHeight * 0.5,
            paddingTop: layoutRecalc ? safeAreaTop : 0
          }]}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadEvents}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
          
          {/* CustomBottomNavigation with wrapper */}
          <View style={[styles.bottomNavWrapper, { zIndex: 999 }]}>
            <CustomBottomNavigation />
          </View>
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  return (
    <>
      <View style={[styles.container, { backgroundColor: palette.backgroundSecondary }]}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={isDark ? palette.bottomBar : COLORS.primary} />

       

        {/* Header */}
        <View style={[styles.header, {
          paddingBottom: headerHeight - 60,
          zIndex: 10,
          elevation: 10,
          paddingTop: safeAreaTop + SPACING.md,
          backgroundColor: isDark ? palette.bottomBar : COLORS.primary
        }]}>
          <Text style={styles.headerTitle}>Events</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => setShowJoinEventModal(true)}
            >
              <Ionicons name="person-add" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => setShowCreateEventDrawer(true)}
            >
              <Ionicons name="add-circle" size={22} color={COLORS.textWhite} />
            </TouchableOpacity>
          </View>
        </View>

        {/* FIXED: Tab Container - positioned to overlap with blue background */}
        <View style={[styles.tabContainerWrapper, { 
          top: headerHeight - 40 + safeAreaTop, // Account for safe area
          zIndex: 20
        }]}>
          <View style={styles.tabContainer}>
            {['All', 'Active', 'Draft'].map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
                onPress={() => setActiveTab(tab)}
              >
                <Text style={[styles.tabText, activeTab === tab ? styles.tabTextActive : styles.tabTextInactive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* FIXED: Background card - improved rounded corners with app state awareness */}
        <View style={[styles.backgroundCard, {
          marginTop: Platform.select({
            ios: -80, // Adjusted for iOS
            android: -90, // Adjusted for Android
            default: -100, // Browser fallback
          }),
          paddingBottom: bottomNavHeight + safeAreaBottom,
          borderTopLeftRadius: BORDER_RADIUS.xl, // Use consistent border radius
          borderTopRightRadius: BORDER_RADIUS.xl,
          paddingTop: SPACING.lg, // Fixed padding top
          backgroundColor: palette.backgroundCard
        }]}>
          {/* Event List */}
          <ScrollView
            style={styles.eventList}
            contentContainerStyle={{
              paddingTop: 110, // Reduced padding to prevent cutting event cards at bottom
              paddingBottom: SPACING.xl * 2, // Reduced bottom padding to prevent cutting
              paddingHorizontal: SPACING.md
            }}
            showsVerticalScrollIndicator={false}
          >
            {filteredEvents.length > 0 ? (
              filteredEvents.map(event => renderEventCard(event))
            ) : (
              <View style={styles.emptyStateContainer}>
                <View style={styles.emptyState}>
                  <Image
                    source={require('../../assets/images/ilustrasi-belumaddevent.png')}
                    style={styles.emptyStateImage}
                    resizeMode="contain"
                  />
                  <Text style={styles.emptyStateTitle}>
                    {activeTab === 'All' ? 'Belum Ada Event' :
                     activeTab === 'Active' ? 'Belum Ada Event' :
                     'Tidak Ada Draft Event'}
                  </Text>
                  <Text style={styles.emptyStateSubtext}>
                    {activeTab === 'All' ? 'Buat event pertama Anda untuk mulai mengelola acara dengan mudah' :
                     activeTab === 'Active' ? 'Buat event pertama Anda untuk mulai mengelola aktifitas dashboard' :
                     'Tidak ada draft event yang tersimpan'}
                  </Text>
                  {activeTab === 'All' && (
                    <TouchableOpacity
                      style={styles.createFirstEventButton}
                      onPress={() => setShowCreateEventDrawer(true)}
                    >
                      <Ionicons name="add" size={20} color={COLORS.textWhite} />
                      <Text style={styles.createFirstEventButtonText}>Buat Event Pertama</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          </ScrollView>
        </View>

        {/* CustomBottomNavigation with wrapper */}
        <View style={[styles.bottomNavWrapper, { zIndex: 999 }]}>
          <CustomBottomNavigation />
        </View>
      </View>
      {renderCreateEventDrawer()}
      <JoinEventModal
        visible={showJoinEventModal}
        onClose={() => setShowJoinEventModal(false)}
        onJoinSuccess={() => {
          console.log('Join request sent successfully');
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: COLORS.backgroundSecondary 
  },
  header: { 
    paddingTop: SPACING.md, 
    paddingBottom: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: COLORS.textWhite + '20' },
  headerTitle: { fontSize: FONT_SIZE.xl, fontFamily: FONTS.bold, color: COLORS.textWhite },
  



  // FIXED: Tab container wrapper - overlap with blue background
  tabContainerWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    elevation: 15,
    
  },

  // Tab container styling
  tabContainer: { 
    flexDirection: 'row', 
    backgroundColor: COLORS.textWhite, 
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    marginBottom: SPACING.lg,
    borderRadius: 30, 
    paddingVertical: SPACING.xs, 
    paddingHorizontal: SPACING.sm,
    shadowColor: '#000', 
    shadowOpacity: 0.15, 
    shadowOffset: { width: 0, height: 3 }, 
    shadowRadius: 10, 
    elevation: 12, 
    zIndex: 30 
  },
  tabButton: { 
    flex: 1, 
    paddingVertical: SPACING.sm, 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: 'transparent', 
    borderRadius: 30 
  },
  tabButtonActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.medium },
  tabTextActive: { color: COLORS.textWhite, fontFamily: FONTS.bold },
  tabTextInactive: { color: COLORS.text },

  // FIXED: Background card - improved rounded corners for mobile
  backgroundCard: {
    flex: 1,
    backgroundColor: COLORS.cardbg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    zIndex: 1,
    // Prevent clipping on mobile
    overflow: 'visible',
  },

  // Event list styling - optimized for mobile
  eventList: {
    flex: 1,
    zIndex: 2,
    elevation: 2,
  },

  // Loading dan error states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  loadingText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  errorText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.danger,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.sm,
  },
  retryButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
  },
  
  // Enhanced empty state
  emptyStateContainer: {
    flex: 1,
    minHeight: 400,
  },
  emptyState: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xl * 3,
    paddingHorizontal: SPACING.lg,
  },
  emptyStateImage: {
    width: 120,
    height: 120,
    marginBottom: SPACING.lg,
    opacity: 0.8,
  },
  emptyStateTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  emptyStateSubtext: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.md,
  },
  createFirstEventButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  createFirstEventButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    marginLeft: SPACING.xs,
  },

  // Bottom navigation wrapper with proper z-index
  bottomNavWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});

export default EventsListScreen;
