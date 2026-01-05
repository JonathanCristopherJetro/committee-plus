import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';
import { 
  createDivisionChatRoom, 
  addMemberToDivisionChatRoom,
  addChairmanToAllDivisionChatRooms 
} from '../../services/chatService';

interface DivisionSelectionScreenProps {
  navigation: any;
  route: {
    params: {
      divisions: Array<{
        id: string;
        name: string;
        description: string;
      }>;
      memberId: string;
      eventId: string;
      selectedRole?: string; // For assigning role along with division
      onMemberUpdate?: (memberId: string, updates: any) => void; // Callback for parent update
    };
  };
}

export const DivisionSelectionScreen: React.FC<DivisionSelectionScreenProps> = ({ navigation, route }) => {
  const { divisions, memberId, eventId, selectedRole } = route.params;

  const handleSelectDivision = async (divisionId: string) => {
    try {
      const updateData: any = { division_id: divisionId };

      // If role is specified, include it in update
      if (selectedRole) {
        updateData.role = selectedRole;
      }

      const { data: updatedMember, error } = await supabase
        .from('event_members')
        .update(updateData)
        .eq('id', memberId)
        .select('user_id')
        .single();

      if (error) throw error;

      // Get division name for chat room creation
      const selectedDivision = divisions.find(d => d.id === divisionId);

      // Handle division chat room logic
      if (selectedRole === 'division_head' && updatedMember && selectedDivision) {
        // Create division chat room when division head is assigned
        console.log('🚀 Creating division chat room for division head');
        await createDivisionChatRoom(
          divisionId,
          selectedDivision.name,
          eventId,
          updatedMember.user_id
        );
      } else if (selectedRole === 'chair' && updatedMember) {
        // Add chairman to all division chat rooms
        console.log('👑 Adding chairman to all division chat rooms');
        await addChairmanToAllDivisionChatRooms(eventId, updatedMember.user_id);
      } else if (updatedMember && selectedDivision) {
        // Add member to existing division chat room
        console.log('👥 Adding member to division chat room');
        await addMemberToDivisionChatRoom(divisionId, updatedMember.user_id);
      }

      // Try to update parent state immediately using Redux or callback
      // This helps with immediate UI feedback
      if (navigation.canGoBack()) {
        // Send update signal to parent if possible
        navigation.setParams({
          memberUpdated: true,
          updatedRole: selectedRole,
          updatedDivision: divisionId,
        });
      }

      const roleText = selectedRole ? ` assigned as ${selectedRole}` : 'division assigned';
      Alert.alert('Success', `Member ${roleText} successfully`, [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error('Error updating member:', error);
      Alert.alert('Error', 'Failed to update member');
    }
  };

  const getSubtitleText = () => {
    if (selectedRole) {
      // When called from role change
      if (selectedRole === 'staff') return 'Choose a division for this staff member';
      if (selectedRole === 'division_head') return 'Choose a division for this division head';
      if (selectedRole === 'chair') return 'Choose a division for this chairman';
      return `Choose a division for this ${selectedRole}`;
    } else {
      // When called from existing member edit (no role change)
      return 'Assign a division to this member';
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Division</Text>
      </View>

      <Text style={styles.subtitle}>{getSubtitleText()}</Text>

      <View style={styles.divisionsList}>
        {divisions.map((division) => (
          <TouchableOpacity 
            key={division.id}
            style={styles.divisionItem}
            onPress={() => handleSelectDivision(division.id)}
          >
            <View style={styles.divisionInfo}>
              <Ionicons name="business" size={20} color={COLORS.primary} />
              <Text style={styles.divisionName}>{division.name}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        ))}
      </View>

      {divisions.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="business" size={48} color={COLORS.textSecondary} />
          <Text style={styles.emptyStateTitle}>No Divisions</Text>
          <Text style={styles.emptyStateSubtitle}>Please create divisions first before assigning division heads.</Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  contentContainer: {
    padding: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  backButton: {
    padding: SPACING.sm,
    marginRight: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  subtitle: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  divisionsList: {
    backgroundColor: COLORS.textWhite,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  divisionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.backgroundSecondary,
  },
  divisionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  divisionName: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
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
});

export default DivisionSelectionScreen;
