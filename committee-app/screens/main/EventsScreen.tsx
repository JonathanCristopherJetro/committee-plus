import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, StatusBar, TouchableOpacity, ScrollView, Text, Modal, Image, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useRoute, useNavigation } from '@react-navigation/native';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import CustomBottomNavigation from '../../components/common/CustomBottomNavigation';
import { CreateEventDrawer } from '../../components/specific/CreateEventDrawer';
import { RoleTab } from '../../components/specific/RoleTab';
import { getAllEvents, createEvent, updateEvent, deleteEvent, canEditEvent, isEventOwner } from '../../services/eventService';
import { createDivision } from '../../services/divisionService';
import { EventWithRelations } from '../../types/database.types';

export const EventsScreen = () => {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState('General');
  const [eventData, setEventData] = useState<EventWithRelations | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [originalEventData, setOriginalEventData] = useState<EventWithRelations | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [showCreateEventDrawer, setShowCreateEventDrawer] = useState(false);

  // For editing state (using EventWithRelations fields)
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    start_date: new Date(),
    end_date: new Date(),
    location: '',
    budget: '',
  });

  useEffect(() => {
    loadUserEvents();
  }, []);

  const loadUserEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔥 [DEBUG] Starting loadUserEvents...');
      const events = await getAllEvents();
      console.log('🔥 [DEBUG] Raw events result:', events);
      console.log('🔥 [DEBUG] Events array length:', events?.length || 'undefined/null');

      if (events && events.length > 0) {
        console.log('🔥 [DEBUG] Found events, showing first event:', events[0].name);
        // Use the first event as the default displayed event
        const currentEvent = events[0];
        setEventData(currentEvent);
        setOriginalEventData(currentEvent);

        // Check permissions
        if (currentEvent.id) {
          const editPerm = await canEditEvent(currentEvent.id);
          const ownerPerm = await isEventOwner(currentEvent.id);
          setCanEdit(editPerm);
          setIsOwner(ownerPerm);

          // Initialize edit form
          setEditForm({
            name: currentEvent.name,
            description: currentEvent.description || '',
            start_date: currentEvent.start_date ? new Date(currentEvent.start_date) : new Date(),
            end_date: currentEvent.end_date ? new Date(currentEvent.end_date) : new Date(),
            location: currentEvent.location || '',
            budget: currentEvent.budget ? String(currentEvent.budget) : '',
          });
        }
      } else {
        console.log('🔥 [DEBUG] No events found, triggering empty state');
        // No events found - this is not an error, just empty state
        setEventData(null);
        setError(null); // Clear any previous errors
      }
    } catch (err) {
      console.error('🔥 [DEBUG] Error in loadUserEvents:', err);
      console.error('🔥 [DEBUG] Error type:', typeof err);
      console.error('🔥 [DEBUG] Error message:', err instanceof Error ? err.message : 'Unknown error');
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!eventData?.id) return;

    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Delete Event',
        `Are you sure you want to delete "${eventData.name}"? This action cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
        ]
      );
    });

    if (!confirmed) return;

    try {
      await deleteEvent(eventData.id);
      navigation.navigate('Dashboard'); // Navigate back to dashboard since the event is deleted
      Alert.alert('Success', 'Event deleted successfully');
    } catch (error) {
      console.error('Failed to delete event:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to delete event');
    }
  };

  const pickLogoImage = async () => {
    // TODO: Implement image upload for events in Phase 5
    Alert.alert('Coming soon', 'Event logo upload will be implemented in Phase 5: Supabase Storage Integration');
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setEditForm(prev => ({ ...prev, start_date: selectedDate }));
    }
  };

  const handleFormChange = (field: string, value: string) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveChanges = async () => {
    if (!eventData?.id) return;

    try {
      setSaving(true);
      await updateEvent(eventData.id, {
        name: editForm.name,
        description: editForm.description,
        start_date: editForm.start_date.toISOString(),
        end_date: editForm.end_date.toISOString(),
      });

      // Reload event data
      await loadUserEvents();
      setIsEditing(false);

      // Show success message (you could add Toast or Alert here)
      Alert.alert('Success', 'Event updated successfully');
    } catch (error) {
      console.error('Failed to update event:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to update event');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (eventData) {
      setEditForm({
        name: eventData.name,
        description: eventData.description || '',
        start_date: eventData.start_date ? new Date(eventData.start_date) : new Date(),
        end_date: eventData.end_date ? new Date(eventData.end_date) : new Date(),
        location: eventData.location || '',
        budget: eventData.budget ? String(eventData.budget) : '',
      });
    }
  };

  // Render CreateEventDrawer handler
  const renderCreateEventDrawer = () => (
    <CreateEventDrawer
      visible={showCreateEventDrawer}
      onClose={() => setShowCreateEventDrawer(false)}
      onSubmit={async (eventData: any) => {
        try {
          console.log('📝 [DEBUG] onSubmit called - Creating event with data:', eventData);
          
          // Validate required fields
          if (!eventData.name || !eventData.startDate || !eventData.endDate) {
            console.log('❌ [DEBUG] Validation failed - missing required fields');
            Alert.alert('Error', 'Please fill in all required fields (Name, Start Date, End Date)');
            return;
          }

          console.log('✅ [DEBUG] Validation passed, calling createEvent service...');
          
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

          console.log('✅ [DEBUG] Event created in database:', createdEvent);

          // Create divisions if provided
          if (eventData.divisions && eventData.divisions.length > 0) {
            console.log('📋 [DEBUG] Creating divisions:', eventData.divisions);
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

          // Reload events and close drawer
          await loadUserEvents();
          setShowCreateEventDrawer(false);
          
          // Show success message
          Alert.alert('Success', `Event "${eventData.name}" has been created successfully!`);
        } catch (error) {
          console.error('Failed to create event:', error);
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
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <Text style={styles.headerTitle}>My Event</Text>
            </View>
          </LinearGradient>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading event...</Text>
          </View>
          <CustomBottomNavigation />
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  // Error state
  if (error) {
    return (
      <>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <Text style={styles.headerTitle}>My Event</Text>
            </View>
          </LinearGradient>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadUserEvents}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
          <CustomBottomNavigation />
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  // No event state
  if (!eventData) {
    return (
      <>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <Text style={styles.headerTitle}>My Event</Text>
              <View style={styles.headerActions}>
                <TouchableOpacity 
                  style={styles.headerButton}
                  onPress={() => setShowCreateEventDrawer(true)}
                >
                  <Ionicons name="add-circle" size={24} color={COLORS.textWhite} />
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
          <View style={styles.noEventContainer}>
            <Image 
              source={require('../../assets/images/ilustrasi-belumaddevent.png')} 
              style={styles.emptyStateImage}
              resizeMode="contain"
            />
            <Text style={styles.noEventTitle}>Belum Ada Acara</Text>
            <Text style={styles.noEventSubtitle}>
              Anda belum memiliki acara yang terdaftar
            </Text>
            <TouchableOpacity 
              style={styles.createButton}
              onPress={() => setShowCreateEventDrawer(true)}
            >
              <Ionicons name="add-circle" size={24} color={COLORS.textWhite} />
              <Text style={styles.createButtonText}>Buat Event Baru</Text>
            </TouchableOpacity>
          </View>
          <CustomBottomNavigation />
        </View>
        {renderCreateEventDrawer()}
      </>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Header */}
        <LinearGradient
          colors={[COLORS.primary, COLORS.primaryLight]}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>My Event</Text>
            <View style={styles.headerActions}>
              {canEdit && (
                <TouchableOpacity style={styles.headerButton} onPress={() => setShowOptions(true)}>
                  <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.textWhite} />
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="swap-horizontal-outline" size={20} color={COLORS.textWhite} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton} onPress={() => setShowCreateEventDrawer(true)}>
                <Ionicons name="add-circle" size={24} color={COLORS.textWhite} />
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        {/* Options Modal */}
        <Modal visible={showOptions} transparent animationType="fade" onRequestClose={() => setShowOptions(false)}>
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowOptions(false)}>
          <View style={styles.optionsMenu}>
            {canEdit && (
              <TouchableOpacity
                style={styles.optionButton}
                onPress={() => { setIsEditing(true); setShowOptions(false); }}
              >
                <Text style={styles.optionText}>Edit Event</Text>
              </TouchableOpacity>
            )}
            {isOwner && (
              <TouchableOpacity style={styles.optionButton} onPress={() => { setShowOptions(false); handleDelete(); }}>
                <Text style={[styles.optionText, { color: COLORS.danger }]}>Delete Event</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.optionButton} onPress={() => setShowOptions(false)}>
              <Text style={styles.optionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Event Card */}
      <ScrollView style={styles.eventCard} contentContainerStyle={{ paddingBottom: SPACING.xl }}>
        {/* Tab */}
        <View style={[styles.tabContainerCard, { marginBottom: SPACING.sm }]}>
          {['General', 'Task', 'Team'].map(tab => (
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

        {activeTab === 'General' && (
          <>
            {/* Header with Logo */}
            <View style={styles.eventHeader}>
              <View style={styles.eventIconContainer}>
                <View style={styles.eventIcon}>
                  <Image
                    source={require('../../assets/images/logo-committee+.png')}
                    style={styles.placeholderImage}
                    resizeMode="contain"
                  />
                </View>
                {isEditing && canEdit && (
                  <TouchableOpacity
                    style={styles.editIconContainer}
                    onPress={pickLogoImage}
                  >
                    <Ionicons name="pencil" size={16} color={COLORS.textWhite} />
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.eventInfo}>
                {isEditing && canEdit ? (
                  <TextInput
                    value={editForm.name}
                    onChangeText={(text) => handleFormChange('name', text)}
                    style={styles.eventName}
                    placeholder="Event Name"
                    placeholderTextColor={COLORS.textSecondary}
                  />
                ) : (
                  <Text style={styles.eventName}>{eventData.name}</Text>
                )}
              </View>
            </View>

            {/* Description */}
            <View style={styles.descriptionContainer}>
              {isEditing && canEdit ? (
                <TextInput
                  value={editForm.description}
                  onChangeText={(text) => handleFormChange('description', text)}
                  style={styles.eventDescription}
                  multiline
                  placeholder="Event Description"
                  placeholderTextColor={COLORS.textSecondary}
                />
              ) : (
                <Text style={styles.eventDescription}>{eventData.description || 'No description available'}</Text>
              )}
            </View>

            {/* Info List */}
            <View style={styles.infoList}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  <Ionicons name="information-circle" size={16} color={COLORS.textSecondary} /> Status
                </Text>
                <Text style={styles.infoValue}>
                  {eventData.status === 'completed' ? 'Completed' :
                   eventData.status === 'in_progress' ? 'In Progress' :
                   eventData.status === 'planning' ? 'Planning' :
                   eventData.status === 'cancelled' ? 'Cancelled' : 'Unknown'}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  <Ionicons name="people" size={16} color={COLORS.textSecondary} /> Team Members
                </Text>
                <Text style={styles.infoValue}>{eventData.member_count || 0} members</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  <Ionicons name="people" size={16} color={COLORS.textSecondary} /> Divisions
                </Text>
                <View style={styles.infoValueContainer}>
                  {eventData.divisions && eventData.divisions.length > 0 ? (
                    eventData.divisions.map((division: any, index: number) => (
                      <Text key={division.id} style={styles.infoValue}>
                        {division.name}{index < eventData.divisions.length - 1 ? ', ' : ''}
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.infoValue}>No divisions</Text>
                  )}
                </View>
              </View>

              {/* Event Date Row */}
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  <Ionicons name="calendar" size={16} color={COLORS.textSecondary} /> Start Date
                </Text>
                {isEditing && canEdit ? (
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Text style={styles.dateButtonText}>
                      {editForm.start_date.toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </Text>
                    <Ionicons name="calendar" size={20} color={COLORS.primary} />
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.infoValue}>
                    {eventData.start_date
                      ? new Date(eventData.start_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'Not set'
                    }
                  </Text>
                )}
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  <Ionicons name="calendar" size={16} color={COLORS.textSecondary} /> End Date
                </Text>
                <Text style={styles.infoValue}>
                  {eventData.end_date
                    ? new Date(eventData.end_date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })
                    : 'Not set'
                  }
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  <Ionicons name="location" size={16} color={COLORS.textSecondary} /> Location
                </Text>
                {isEditing && canEdit ? (
                  <TextInput
                    value={editForm.location}
                    onChangeText={(text) => handleFormChange('location', text)}
                    style={styles.infoValueInput}
                    placeholder="e.g., Jakarta Convention Center"
                    placeholderTextColor={COLORS.textSecondary}
                  />
                ) : (
                  <Text style={styles.infoValue}>
                    {eventData.location || 'Not set'}
                  </Text>
                )}
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  <Ionicons name="cash" size={16} color={COLORS.textSecondary} /> Budget
                </Text>
                {isEditing && canEdit ? (
                  <TextInput
                    value={editForm.budget}
                    onChangeText={(text) => handleFormChange('budget', text)}
                    style={styles.infoValueInput}
                    placeholder="e.g., 50000000"
                    placeholderTextColor={COLORS.textSecondary}
                    keyboardType="numeric"
                  />
                ) : (
                  <Text style={styles.infoValue}>
                    {eventData.budget 
                      ? `Rp ${parseFloat(eventData.budget.toString()).toLocaleString('id-ID')}` 
                      : 'Not set'
                    }
                  </Text>
                )}
              </View>

            </View>
          </>
        )}

        {activeTab === 'Task' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Tasks</Text>
            <Text style={styles.tabSubtitle}>Task management will be implemented here</Text>
          </View>
        )}

        {activeTab === 'Team' && eventData?.id && (
          <RoleTab
            eventId={eventData.id}
            eventName={eventData.name}
            eventData={eventData}
          />
        )}
      </ScrollView>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={editForm.start_date}
          mode="date"
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* Save and Cancel Buttons */}
      {isEditing && canEdit && (
        <View style={styles.saveCancelContainer}>
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: '#B0B0B0' }]}
            onPress={handleCancelEdit}
            disabled={saving}
          >
            <Text style={[styles.saveButtonText, { color: COLORS.text }]}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveChanges}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={COLORS.textWhite} />
            ) : (
              <Text style={styles.saveButtonText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <CustomBottomNavigation />
      </View>

      {renderCreateEventDrawer()}
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundSecondary },
  headerGradient: { paddingTop: 50, paddingBottom: SPACING.xl, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  header: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  headerButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FONT_SIZE.xl, fontFamily: FONTS.bold, color: COLORS.textWhite },
  tabContainerCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.textWhite, paddingVertical: SPACING.xs, paddingHorizontal: SPACING.sm, borderRadius: 30, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 1 }, shadowRadius: 3, elevation: 6, zIndex: 20, marginTop: -18 },
  tabButton: { flex: 1, paddingVertical: SPACING.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderRadius: 30 },
  tabButtonActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: FONT_SIZE.base, fontFamily: FONTS.medium },
  tabTextActive: { color: COLORS.textWhite, fontFamily: FONTS.bold },
  tabTextInactive: { color: COLORS.text },
  eventCard: { flex: 1, marginTop: -30, borderTopLeftRadius: 25, borderTopRightRadius: 25, backgroundColor: COLORS.card, paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl },
  eventHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg },
  eventIconContainer: { position: 'relative', marginRight: SPACING.md },
  eventIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  eventLogo: { width: 60, height: 60, borderRadius: 30, resizeMode: 'cover' },
  placeholderImage: { width: 40, height: 40, tintColor: COLORS.primary },
  editIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.card,
  },
  eventInfo: { flex: 1 },
  eventName: { fontSize: FONT_SIZE.base, fontFamily: FONTS.bold, color: COLORS.text, padding: 0, margin: 0 },
  descriptionContainer: { marginBottom: SPACING.lg },
  eventDescription: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.textSecondary, lineHeight: 20, padding: 0, margin: 0 },
  infoList: { marginBottom: SPACING.lg },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  infoLabel: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.medium, color: COLORS.text, flex: 1 },
  infoValue: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.text, flex: 2, textAlign: 'right', padding: 0, margin: 0 },
  infoValueContainer: { 
    flexDirection: 'row', 
    flexWrap: 'wrap',
    flex: 2,
    textAlign: 'right',
    justifyContent: 'flex-end',
  },
  infoValueInput: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    flex: 2,
    textAlign: 'right',
    padding: 0,
    margin: 0,
  },
  fileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.backgroundSecondary, borderRadius: BORDER_RADIUS.sm, paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs, flex: 2, justifyContent: 'flex-end' },
  fileIcon: { marginRight: SPACING.sm },
  fileText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.regular, color: COLORS.primary, flexShrink: 1, padding: 0, margin: 0 },
  fileDownloadButton: { marginLeft: SPACING.sm, padding: SPACING.xs },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  optionsMenu: { backgroundColor: COLORS.textWhite, borderRadius: BORDER_RADIUS.sm, width: 200, paddingVertical: SPACING.sm },
  optionButton: { paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg },
  optionText: { fontSize: FONT_SIZE.base, color: COLORS.text, fontFamily: FONTS.medium },
  saveButton: { flex: 1, backgroundColor: COLORS.primary, paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.sm, alignItems: 'center', marginHorizontal: SPACING.xs },
  saveButtonText: { color: COLORS.textWhite, fontSize: FONT_SIZE.base, fontFamily: FONTS.bold },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    flex: 2,
  },
  dateButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    marginRight: SPACING.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    marginTop: -30,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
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
    backgroundColor: COLORS.card,
    marginTop: -30,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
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
  noEventContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    marginTop: -30,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl * 3,
  },
  noEventTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  noEventSubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  saveCancelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
  },
  tabContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  tabTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  tabSubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.lg,
  },
  emptyStateImage: {
    width: 250,
    height: 250,
    marginBottom: SPACING.md,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.sm,
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  createButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
  },
});

export default EventsScreen;
