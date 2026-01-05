import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Animated,
  Image,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { AddMemberDrawer } from './AddMemberDrawer';
import { InvitationCard } from './InvitationCard';
import { TeamMemberListItem } from './TeamMemberListItem';
import { AddActionsDrawer } from './AddActionsDrawer';
import { CreateDivisionModal } from './CreateDivisionModal';
import { EventWithRelations } from '../../types/database.types';

export type UserRole = 'chair' | 'division_head' | 'staff';

export interface EventDivision {
  id: string;
  name: string;
  description: string;
  color?: string;
}

export interface EventEditor {
  id: string;
  event_id: string;
  role: UserRole;
  actual_role?: 'owner' | 'admin' | 'member';
  status: string;
  division_id?: string;
  invited_at: string;
  joined_at: string;
  event_divisions?: EventDivision | { name: string; description: string };
  user?: {
    id: string;
    email: string;
    raw_user_meta_data?: any;
  };
}

interface RoleTabProps {
  eventId: string;
  eventName: string;
  eventData?: EventWithRelations | null;
}

export const RoleTab: React.FC<RoleTabProps> = React.forwardRef(({ eventId, eventName, eventData }, ref) => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isChair, setIsChair] = useState(false);
  const [allTeamMembers, setAllTeamMembers] = useState<EventEditor[]>([]);
  const [divisions, setDivisions] = useState<EventDivision[]>([]);
  const [activeTab, setActiveTab] = useState<'divisions' | 'members' | 'roles'>('members');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDivisionModal, setShowCreateDivisionModal] = useState(false);
  const [editingDivision, setEditingDivision] = useState<EventDivision | null>(null);
  const [pendingRequests, setPendingRequests] = useState<EventEditor[]>([]);

  useEffect(() => {
    loadTeamData();
  }, [eventId]);

  useFocusEffect(
    React.useCallback(() => {
      loadTeamData();
    }, [eventId])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTeamData();
    setRefreshing(false);
  };

  const loadTeamData = async () => {
    try {
      setLoading(true);

      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Check if user is event owner
      const { data: event } = await supabase
        .from('events')
        .select('created_by')
        .eq('id', eventId)
        .single();

      const isEventOwner = event && event.created_by === user.user.id;
      setIsChair(isEventOwner);

      // Get all active team members
      const { data: teamMembers } = await supabase
        .from('event_members')
        .select(`
          id,
          event_id,
          role,
          division_id,
          joined_at,
          user_id,
          divisions(id, name, description)
        `)
        .eq('event_id', eventId)
        .eq('status', 'active')
        .order('joined_at', { ascending: true });

      if (teamMembers && teamMembers.length > 0) {
        const userIds = teamMembers.map(m => m.user_id).filter(Boolean);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', userIds);

        const profilesMap = new Map(
          profiles?.map(p => [p.id, {
            id: p.id,
            email: p.id,
            raw_user_meta_data: {
              full_name: p.full_name,
              avatar_url: p.avatar_url
            }
          }]) || []
        );

        const membersWithProfiles = teamMembers.map(member => {
          let displayRole: 'chair' | 'division_head' | 'staff';

          // Updated role mapping for 4 roles: owner, chairman, division_head, staff
          if (member.role === 'owner') {
            // Owner is automatically chairman
            displayRole = 'chair';
          } else if (member.role === 'chair') {
            // Chairman role (can be multiple)
            displayRole = 'chair';
          } else if (member.role === 'division_head') {
            // Division Head
            displayRole = 'division_head';
          } else {
            // Staff or any other role
            displayRole = 'staff';
          }

          return {
            id: member.id,
            event_id: member.event_id,
            role: displayRole,
            actual_role: member.role,
            status: 'active',
            division_id: member.division_id,
            invited_at: member.joined_at,
            joined_at: member.joined_at,
            event_divisions: member.divisions ? {
              name: (member.divisions as any).name,
              description: (member.divisions as any).description
            } : undefined,
            user: profilesMap.get(member.user_id)
          };
        }) as unknown as EventEditor[];

        setAllTeamMembers(membersWithProfiles);
      }

      // Get divisions
      const { data: eventDivisions } = await supabase
        .from('divisions')
        .select('id, name, description')
        .eq('event_id', eventId)
        .order('name');

      setDivisions(eventDivisions || []);

      // Get pending join requests (only for event chair/owner)
      if (isEventOwner) {
        const { data: pendingMembers } = await supabase
          .from('event_members')
          .select(`
            id,
            event_id,
            role,
            division_id,
            joined_at,
            user_id,
            status,
            divisions(id, name, description)
          `)
          .eq('event_id', eventId)
          .eq('status', 'pending')
          .order('joined_at', { ascending: false });

        if (pendingMembers && pendingMembers.length > 0) {
          const pendingUserIds = pendingMembers.map(m => m.user_id).filter(Boolean);
          const { data: pendingProfiles } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url')
            .in('id', pendingUserIds);

          const pendingProfilesMap = new Map(
            pendingProfiles?.map(p => [p.id, {
              id: p.id,
              email: p.id,
              raw_user_meta_data: {
                full_name: p.full_name,
                avatar_url: p.avatar_url
              }
            }]) || []
          );

          const pendingWithProfiles = pendingMembers.map(member => ({
            id: member.id,
            event_id: member.event_id,
            role: 'staff' as const,
            actual_role: member.role,
            status: member.status,
            division_id: member.division_id,
            invited_at: member.joined_at,
            joined_at: member.joined_at,
            event_divisions: member.divisions ? {
              name: (member.divisions as any).name,
              description: (member.divisions as any).description
            } : undefined,
            user: pendingProfilesMap.get(member.user_id)
          })) as unknown as EventEditor[];

          setPendingRequests(pendingWithProfiles);
        } else {
          setPendingRequests([]);
        }
      }

    } catch (error) {
      console.error('Error loading team data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInviteSent = () => {
    loadTeamData();
  };

  const handleDivisionAction = (divisionData: { name: string; description: string }) => {
    if (editingDivision) {
      handleEditDivision(divisionData);
    } else {
      handleCreateDivision(divisionData);
    }
  };

  // Division CRUD handlers
  const handleCreateDivision = async (divisionData: { name: string; description: string }) => {
    if (!isChair) {
      Alert.alert('Error', 'Only event chair can create divisions');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('divisions')
        .insert([{
          event_id: eventId,
          name: divisionData.name.trim(),
          description: divisionData.description.trim(),
        }])
        .select();

      if (error) throw error;

      Alert.alert('Success', 'Division created successfully');
      loadTeamData();
    } catch (error: any) {
      console.error('Error creating division:', error);
      if (error.code === '23505') {
        Alert.alert('Error', 'Division name already exists');
      } else {
        Alert.alert('Error', 'Failed to create division');
      }
    }
  };

  const handleEditDivision = async (divisionData: { name: string; description: string }) => {
    if (!isChair) {
      Alert.alert('Error', 'Only event chair can edit divisions');
      return;
    }

    if (!editingDivision) return;

    try {
      const { error } = await supabase
        .from('divisions')
        .update({
          name: divisionData.name.trim(),
          description: divisionData.description.trim(),
        })
        .eq('id', editingDivision.id);

      if (error) throw error;

      Alert.alert('Success', 'Division updated successfully');
      setEditingDivision(null);
      loadTeamData();
    } catch (error: any) {
      console.error('Error updating division:', error);
      if (error.code === '23505') {
        Alert.alert('Error', 'Division name already exists');
      } else {
        Alert.alert('Error', 'Failed to update division');
      }
    }
  };

  const handleDeleteDivision = async (divisionId: string) => {
    if (!isChair) {
      Alert.alert('Error', 'Only event chair can delete divisions');
      return;
    }

    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Delete Division',
        'Are you sure you want to delete this division? This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
        ]
      );
    });

    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('divisions')
        .delete()
        .eq('id', divisionId);

      if (error) throw error;

      Alert.alert('Success', 'Division deleted successfully');
      loadTeamData();
    } catch (error) {
      console.error('Error deleting division:', error);
      Alert.alert('Error', 'Failed to delete division');
    }
  };

  // Handle join request approval
  const handleApproveRequest = async (memberId: string) => {
    if (!isChair) {
      Alert.alert('Error', 'Only event chair can approve requests');
      return;
    }

    try {
      const { error } = await supabase
        .from('event_members')
        .update({ status: 'active' })
        .eq('id', memberId);

      if (error) throw error;

      Alert.alert('Success', 'Member request approved');
      loadTeamData();
    } catch (error) {
      console.error('Error approving request:', error);
      Alert.alert('Error', 'Failed to approve request');
    }
  };

  // Handle join request rejection
  const handleRejectRequest = async (memberId: string) => {
    if (!isChair) {
      Alert.alert('Error', 'Only event chair can reject requests');
      return;
    }

    Alert.alert(
      'Reject Request',
      'Are you sure you want to reject this join request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('event_members')
                .delete()
                .eq('id', memberId);

              if (error) throw error;

              Alert.alert('Success', 'Request rejected');
              loadTeamData();
            } catch (error) {
              console.error('Error rejecting request:', error);
              Alert.alert('Error', 'Failed to reject request');
            }
          }
        }
      ]
    );
  };

  // Filter team members based on search query
  const getFilteredMembers = (members: EventEditor[]) => {
    if (!searchQuery.trim()) return members;

    const query = searchQuery.toLowerCase();
    console.log('🔍 [MEMBERS SEARCH] Filtering members with query:', query);
    console.log('🔍 [MEMBERS SEARCH] Total members before filter:', members.length);
    
    const filtered = members.filter(member => {
      const memberName = member.user?.raw_user_meta_data?.full_name?.toLowerCase() || '';
      const divisionName = member.event_divisions?.name?.toLowerCase() || '';
      const roleDisplay = getRoleDisplay(member.role).toLowerCase();
      
      const matchesName = memberName.includes(query);
      const matchesDivision = divisionName.includes(query);
      const matchesRole = roleDisplay.includes(query);
      
      const matches = matchesName || matchesDivision || matchesRole;
      
      if (matches) {
        console.log('✅ [MEMBERS SEARCH] Match found:', {
          name: member.user?.raw_user_meta_data?.full_name,
          division: member.event_divisions?.name,
          role: getRoleDisplay(member.role),
          matchedBy: matchesName ? 'name' : matchesDivision ? 'division' : 'role'
        });
      }
      
      return matches;
    });
    
    console.log('🔍 [MEMBERS SEARCH] Total members after filter:', filtered.length);
    return filtered;
  };

  // Filter divisions based on search query
  const getFilteredDivisions = (divisionsList: EventDivision[]) => {
    if (!searchQuery.trim()) return divisionsList;

    const query = searchQuery.toLowerCase();
    return divisionsList.filter(division => {
      const divisionName = division.name.toLowerCase();
      const divisionDesc = division.description?.toLowerCase() || '';
      return divisionName.includes(query) || divisionDesc.includes(query);
    });
  };

  const getRoleDisplay = (role: UserRole) => {
    switch (role) {
      case 'chair': return 'Chairman';
      case 'division_head': return 'Division Head';
      case 'staff': return 'Staff';
      default: return role;
    }
  };

  const filteredMembers = getFilteredMembers(allTeamMembers);
  const filteredDivisions = getFilteredDivisions(divisions);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading role information...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* MODERN SEARCH BAR */}
        <View style={styles.searchContainer}>
          <LinearGradient
            colors={['rgba(99, 102, 241, 0.05)', 'rgba(168, 85, 247, 0.05)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.searchGradient}
          >
            <View style={styles.searchBar}>
              <Ionicons name="search" size={20} color={COLORS.primary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by name, division, or role..."
                placeholderTextColor={COLORS.textSecondary}
                value={searchQuery}
                onChangeText={(text) => {
                  console.log('🔍 [SEARCH INPUT] Search query changed to:', text);
                  setSearchQuery(text);
                }}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => {
                  console.log('🔍 [SEARCH INPUT] Clearing search query');
                  setSearchQuery('');
                }}>
                  <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
          </LinearGradient>
        </View>

        {/* TABS */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'members' && styles.tabButtonActive]}
            onPress={() => setActiveTab('members')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === 'members' ? styles.tabTextActive : styles.tabTextInactive]}>
              Members
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'divisions' && styles.tabButtonActive]}
            onPress={() => setActiveTab('divisions')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === 'divisions' ? styles.tabTextActive : styles.tabTextInactive]}>
              Divisions
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'roles' && styles.tabButtonActive]}
            onPress={() => setActiveTab('roles')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === 'roles' ? styles.tabTextActive : styles.tabTextInactive]}>
              Roles
            </Text>
          </TouchableOpacity>
        </View>

        {/* TAB CONTENT */}
        {activeTab === 'members' && (
          <View style={styles.mainSection}>
            {allTeamMembers.length === 0 ? (
              <View style={styles.emptyList}>
                <Ionicons name="people-outline" size={64} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>No members yet</Text>
              </View>
            ) : filteredMembers.length === 0 ? (
              <View style={styles.emptyList}>
                <Ionicons name="search-outline" size={64} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>No members found</Text>
                <Text style={styles.emptySubtext}>Try a different search term</Text>
              </View>
            ) : (
              filteredMembers.map((member) => (
                <TeamMemberListItem
                  key={member.id}
                  member={member}
                  onPress={() => (navigation as any).navigate('TeamMemberDetail', {
                    member,
                    isChair,
                    divisions,
                    eventId,
                  })}
                />
              ))
            )}

            {/* PENDING JOIN REQUESTS SECTION */}
            {isChair && pendingRequests.length > 0 && (
              <View style={styles.pendingRequestsSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Pending Join Requests</Text>
                  <View style={styles.sectionBadge}>
                    <Text style={styles.sectionBadgeText}>{pendingRequests.length}</Text>
                  </View>
                </View>
                <Text style={styles.sectionSubtitle}>Review and approve new member requests</Text>

                {pendingRequests.map((request) => (
                  <View key={request.id} style={styles.pendingRequestCard}>
                    <View style={styles.requestHeader}>
                      <View style={styles.userAvatarContainer}>
                        {request.user?.raw_user_meta_data?.avatar_url ? (
                          <Image
                            source={{ uri: request.user.raw_user_meta_data.avatar_url }}
                            style={styles.userAvatar}
                          />
                        ) : (
                          <LinearGradient
                            colors={[COLORS.primary, '#6366F1']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.userAvatar}
                          >
                            <Text style={styles.userAvatarText}>
                              {request.user?.raw_user_meta_data?.full_name?.charAt(0).toUpperCase() || '?'}
                            </Text>
                          </LinearGradient>
                        )}
                      </View>
                      <View style={styles.requestInfo}>
                        <Text style={styles.requestUserName}>
                          {request.user?.raw_user_meta_data?.full_name || 'Unknown User'}
                        </Text>
                        <Text style={styles.requestDate}>
                          Requested {new Date(request.joined_at).toLocaleDateString('id-ID', { 
                            day: 'numeric', 
                            month: 'short', 
                            year: 'numeric' 
                          })}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.requestActions}>
                      <TouchableOpacity
                        style={[styles.requestActionButton, styles.rejectButton]}
                        onPress={() => handleRejectRequest(request.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="close" size={20} color={COLORS.danger} />
                        <Text style={styles.rejectButtonText}>Reject</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.requestActionButton, styles.approveButton]}
                        onPress={() => handleApproveRequest(request.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="checkmark" size={20} color={COLORS.textWhite} />
                        <Text style={styles.approveButtonText}>Approve</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'divisions' && (
          <View style={styles.mainSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Divisions</Text>
              <View style={styles.sectionBadge}>
                <Text style={styles.sectionBadgeText}>{filteredDivisions.length}</Text>
              </View>
            </View>
            <Text style={styles.sectionSubtitle}>All divisions in this event</Text>

            {/* CREATE DIVISION BUTTON - ONLY FOR CHAIR */}
            {isChair && (
              <TouchableOpacity
                style={styles.createDivisionButton}
                onPress={() => {
                  setEditingDivision(null);
                  setShowCreateDivisionModal(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={20} color={COLORS.primary} />
                <Text style={styles.createDivisionButtonText}>Create Division</Text>
              </TouchableOpacity>
            )}

            {divisions.length === 0 ? (
              <View style={styles.emptyList}>
                <Ionicons name="grid-outline" size={64} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>No divisions created yet</Text>
              </View>
            ) : filteredDivisions.length === 0 ? (
              <View style={styles.emptyList}>
                <Ionicons name="search-outline" size={64} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>No divisions found</Text>
                <Text style={styles.emptySubtext}>Try a different search term</Text>
              </View>
            ) : (
              filteredDivisions.map((division) => (
                <View key={division.id} style={styles.divisionCard}>
                  <View style={styles.divisionIconCircle}>
                    <Ionicons name="briefcase" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.divisionTextContainer}>
                    <Text style={styles.divisionName}>
                      {division.name}
                    </Text>
                    <Text style={styles.divisionDescription}>
                      {division.description || 'No description'}
                    </Text>
                  </View>
                  <View style={styles.divisionMemberBadge}>
                    <Text style={styles.divisionMemberCount}>
                      {allTeamMembers.filter(m => m.division_id === division.id).length}
                    </Text>
                    <Text style={styles.divisionMemberLabel}>members</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'roles' && (
          <View style={styles.mainSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Roles</Text>
              <View style={styles.sectionBadge}>
                <Text style={styles.sectionBadgeText}>3</Text>
              </View>
            </View>
            <Text style={styles.sectionSubtitle}>Available roles in this event</Text>

            <View style={[styles.modernRoleCard, { marginTop: SPACING.md }]}>
              <LinearGradient
                colors={['rgba(99, 102, 241, 0.1)', 'rgba(99, 102, 241, 0.05)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.roleCardGradient}
              >
                <View style={styles.roleCardContent}>
                  <View style={styles.roleIconContainer}>
                    <LinearGradient
                      colors={[COLORS.primary, '#6366F1']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.roleIconGradient}
                    >
                      <Ionicons name="star" size={20} color={COLORS.textWhite} />
                    </LinearGradient>
                  </View>
                  <View style={styles.roleInfo}>
                    <Text style={styles.roleTitle}>Chairman</Text>
                    <Text style={styles.roleDescription}>Event leader with full permissions</Text>
                  </View>
                  <LinearGradient
                    colors={[COLORS.primary, '#6366F1']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modernRoleBadge}
                  >
                    <Text style={styles.modernRoleBadgeText}>Chair</Text>
                  </LinearGradient>
                </View>
              </LinearGradient>
            </View>

            <View style={[styles.modernRoleCard, { marginTop: SPACING.sm }]}>
              <LinearGradient
                colors={['rgba(245, 158, 11, 0.1)', 'rgba(245, 158, 11, 0.05)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.roleCardGradient}
              >
                <View style={styles.roleCardContent}>
                  <View style={styles.roleIconContainer}>
                    <LinearGradient
                      colors={[COLORS.warning, '#F59E0B']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.roleIconGradient}
                    >
                      <Ionicons name="people" size={20} color={COLORS.textWhite} />
                    </LinearGradient>
                  </View>
                  <View style={styles.roleInfo}>
                    <Text style={styles.roleTitle}>Division Head</Text>
                    <Text style={styles.roleDescription}>Lead a specific division</Text>
                  </View>
                  <LinearGradient
                    colors={[COLORS.warning, '#F59E0B']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modernRoleBadge}
                  >
                    <Text style={styles.modernRoleBadgeText}>Head</Text>
                  </LinearGradient>
                </View>
              </LinearGradient>
            </View>

            <View style={[styles.modernRoleCard, { marginTop: SPACING.sm }]}>
              <LinearGradient
                colors={['rgba(16, 185, 129, 0.1)', 'rgba(16, 185, 129, 0.05)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.roleCardGradient}
              >
                <View style={styles.roleCardContent}>
                  <View style={styles.roleIconContainer}>
                    <LinearGradient
                      colors={[COLORS.success, '#10B981']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.roleIconGradient}
                    >
                      <Ionicons name="person" size={20} color={COLORS.textWhite} />
                    </LinearGradient>
                  </View>
                  <View style={styles.roleInfo}>
                    <Text style={styles.roleTitle}>Staff</Text>
                    <Text style={styles.roleDescription}>Regular team member</Text>
                  </View>
                  <LinearGradient
                    colors={[COLORS.success, '#10B981']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modernRoleBadge}
                  >
                    <Text style={styles.modernRoleBadgeText}>Staff</Text>
                  </LinearGradient>
                </View>
              </LinearGradient>
            </View>
          </View>
        )}

        {/* EMPTY STATE */}
        {allTeamMembers.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="people" size={48} color={COLORS.textSecondary} />
            <Text style={styles.emptyStateTitle}>
              {isChair ? 'No Team Members Yet' : 'No Team Activity'}
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              {isChair
                ? 'Invite team members to help manage this event'
                : 'You\'re all set! No pending invitations or team updates.'
              }
            </Text>
          </View>
        )}

      </ScrollView>

      {/* CREATE DIVISION MODAL */}
      <CreateDivisionModal
        visible={showCreateDivisionModal}
        onClose={() => setShowCreateDivisionModal(false)}
        onSave={handleDivisionAction}
        editData={editingDivision}
        eventId={eventId}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  loadingText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },

  // SEARCH BAR
  searchContainer: {
    marginBottom: SPACING.lg,
  },
  searchGradient: {
    borderRadius: BORDER_RADIUS.xl,
    padding: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginLeft: SPACING.md,
  },

  // TABS
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.textWhite,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 6,
    marginBottom: SPACING.md,
  },
  tabButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderRadius: 30,
  },
  tabButtonActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
  },
  tabTextActive: {
    color: COLORS.textWhite,
    fontFamily: FONTS.bold,
  },
  tabTextInactive: {
    color: COLORS.text,
  },

  // MAIN SECTIONS
  mainSection: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  sectionBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  sectionBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },

  emptyList: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  emptySubtext: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },

  // DIVISION CARDS
  divisionCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  divisionIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    alignSelf: 'flex-start',
  },
  divisionTextContainer: {
    flex: 1,
    marginBottom: SPACING.md,
  },
  divisionName: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  divisionDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  divisionMemberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '10',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    alignSelf: 'flex-start',
  },
  divisionMemberCount: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    marginRight: SPACING.xs,
  },
  divisionMemberLabel: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },

  // MODERN ROLE CARDS
  modernRoleCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  roleCardGradient: {
    borderRadius: BORDER_RADIUS.xl,
  },
  roleCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  roleIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
  },
  roleIconGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
  },
  roleTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs / 2,
  },
  roleDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  modernRoleBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
  },
  modernRoleBadgeText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },

  // EMPTY STATE
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  emptyStateTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptyStateSubtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // CREATE DIVISION BUTTON
  createDivisionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  createDivisionButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },

  // PENDING REQUESTS SECTION
  pendingRequestsSection: {
    marginTop: SPACING.xl,
    paddingTop: SPACING.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  pendingRequestCard: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.warning + '30',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  requestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  userAvatarContainer: {
    marginRight: SPACING.md,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  userAvatarText: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
  },
  requestInfo: {
    flex: 1,
  },
  requestUserName: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs / 2,
  },
  requestDate: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  requestActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  requestActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  rejectButton: {
    backgroundColor: COLORS.danger + '15',
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  rejectButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.danger,
  },
  approveButton: {
    backgroundColor: COLORS.success,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  approveButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.textWhite,
  },
});
