import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
// import Icon from './Icon';
// import Button from '../common/Button';
import { COLORS } from '../../constants/theme';
import * as milestoneService from '../../services/milestoneService';

interface MilestoneSectionProps {
  sectionId: string;
  eventId: string;
}

export default function MilestoneSection({ sectionId, eventId }: MilestoneSectionProps) {
  const [milestones, setMilestones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandingMilestone, setExpandingMilestone] = useState<string | null>(null);

  useEffect(() => {
    loadMilestones();
  }, [sectionId]);

  // Add a reload function to force refresh
  const reloadMilestones = async () => {
    console.log('🔄 [MILESTONES] Manual reload triggered for section:', sectionId);
    await loadMilestones();
  };

  // Expose reload function via ref for parent components to call

  const loadMilestones = async () => {
    try {
      setLoading(true);
      console.log('🔍 [MILESTONES] Fetching milestones for section:', sectionId);
      const data = await milestoneService.getCompleteMilestoneData(sectionId);
      console.log('📊 [MILESTONES] Loaded milestones data:', data?.length || 0, 'milestones');
      console.log('📈 [MILESTONES] Sample milestone data:', data?.[0] ? {
        title: data[0].title,
        progress: data[0].progress,
        status: data[0].status
      } : 'NO DATA');

      // Log summary stats that should be displayed
      const completed = data?.filter(m => m.status === 'completed').length || 0;
      const total = data?.length || 0;
      console.log(`🎯 [MILESTONES] Summary: ${completed}/${total} completed milestones`);

      setMilestones(data);
    } catch (error) {
      console.error('❌ [MILESTONES] Error loading milestones:', error);
      Alert.alert('Error', 'Failed to load milestones');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpansion = (milestoneId: string) => {
    setExpandingMilestone(expandingMilestone === milestoneId ? null : milestoneId);
  };

  const createSampleMilestone = async () => {
    try {
      await milestoneService.createMilestone({
        sectionId,
        title: 'Sample Milestone',
        description: 'This is a sample milestone',
        targetDate: new Date(),
      });

      Alert.alert('Success', 'Sample milestone created');
      loadMilestones();
    } catch (error) {
      Alert.alert('Error', 'Failed to create milestone');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return COLORS.success;
      case 'in_progress': return '#3B82F6';
      case 'pending': return COLORS.warning;
      default: return '#6B7280';
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ marginTop: 16, color: '#6B7280' }}>Loading milestones...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: 'white' }}>
      {/* Header */}
      <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold' }}>Milestones</Text>
          <TouchableOpacity
            onPress={createSampleMilestone}
            style={{ backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 }}
          >
            <Text style={{ color: 'white', fontWeight: 'bold' }}>Add Sample</Text>
          </TouchableOpacity>
        </View>

        {/* Statistics */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 24, fontWeight: 'bold', color: COLORS.primary }}>
              {milestones.length}
            </Text>
            <Text style={{ fontSize: 12, color: '#6B7280' }}>Total</Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#10B981' }}>
              {milestones.filter(m => m.status === 'completed').length}
            </Text>
            <Text style={{ fontSize: 12, color: '#6B7280' }}>Done</Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 24, fontWeight: 'bold', color: COLORS.primary }}>
              {milestones.filter(m => m.status === 'in_progress').length}
            </Text>
            <Text style={{ fontSize: 12, color: '#6B7280' }}>In Progress</Text>
          </View>
        </View>
      </View>

      {/* Milestones List */}
      {milestones.length === 0 ? (
        <View style={{ padding: 32, alignItems: 'center' }}>
          <Text style={{ fontSize: 48, color: '#D1D5DB' }}>📋</Text>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#374151', marginTop: 16 }}>
            No milestones yet
          </Text>
          <Text style={{ fontSize: 14, color: '#6B7280', textAlign: 'center', marginTop: 8 }}>
            Create your first milestone to start organizing your event tasks.
          </Text>
          <TouchableOpacity
            onPress={createSampleMilestone}
            style={{ marginTop: 16, backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 }}
          >
            <Text style={{ color: 'white', fontWeight: 'bold' }}>Create Sample Milestone</Text>
          </TouchableOpacity>
        </View>
      ) : (
        milestones.map((milestone) => (
          <View key={milestone.id} style={{ borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
            {/* Milestone Header */}
            <TouchableOpacity
              style={{ padding: 16, backgroundColor: 'white' }}
              onPress={() => toggleExpansion(milestone.id)}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Text style={{ fontSize: 16, color: '#6B7280', marginRight: 8 }}>
                    {expandingMilestone === milestone.id ? '▼' : '▶'}
                  </Text>
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 18, fontWeight: '600', flex: 1 }}>
                        {milestone.title}
                      </Text>
                      {milestone.event_divisions && (
                        <View style={{
                          marginLeft: 8,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 12,
                          backgroundColor: milestone.event_divisions.color + '20'
                        }}>
                          <Text style={{
                            fontSize: 10,
                            fontWeight: '500',
                            color: milestone.event_divisions.color
                          }}>
                            {milestone.event_divisions.name}
                          </Text>
                        </View>
                      )}
                    </View>

                    {milestone.description && (
                      <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 4 }}>
                        {milestone.description}
                      </Text>
                    )}

                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View
                          style={{
                            height: 8,
                            borderRadius: 4,
                            flex: 1,
                            minWidth: 100,
                            marginRight: 8,
                            backgroundColor: getStatusColor(milestone.status) + '30',
                          }}
                        >
                          <View
                            style={{
                              height: 8,
                              borderRadius: 4,
                              width: `${milestone.progress}%`,
                              backgroundColor: getStatusColor(milestone.status),
                            }}
                          />
                        </View>
                        <Text style={{ fontSize: 12, fontWeight: '500' }}>
                          {milestone.progress}%
                        </Text>
                      </View>

                      <View
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 12,
                          backgroundColor: getStatusColor(milestone.status) + '20'
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '500',
                            color: getStatusColor(milestone.status)
                          }}
                        >
                          {milestone.status.replace('_', ' ')}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            {/* Expanded Content */}
            {expandingMilestone === milestone.id && (
              <View style={{ backgroundColor: '#F9FAFB', paddingHorizontal: 16 }}>
                {/* Sub-Milestones */}
                {milestone.subMilestones?.map((subMilestone: any) => (
                  <View key={subMilestone.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB', marginLeft: 32 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 16, fontWeight: '500', flex: 1 }}>
                        {subMilestone.title}
                      </Text>
                      <View
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 12,
                          backgroundColor: getStatusColor(subMilestone.status) + '20'
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '500',
                            color: getStatusColor(subMilestone.status)
                          }}
                        >
                          {subMilestone.status.replace('_', ' ')}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: getStatusColor(subMilestone.status) + '30',
                        marginTop: 4,
                      }}
                    >
                      <View
                        style={{
                          height: 6,
                          borderRadius: 3,
                          width: `${subMilestone.progress}%`,
                          backgroundColor: getStatusColor(subMilestone.status),
                        }}
                      />
                    </View>

                    {/* Tasks */}
                    {subMilestone.tasks?.map((task: any) => (
                      <View
                        key={task.id}
                        style={{
                          marginTop: 8,
                          marginLeft: 16,
                          padding: 12,
                          backgroundColor: 'white',
                          borderRadius: 8,
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.1,
                          shadowRadius: 2,
                          elevation: 2,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: '500', fontSize: 14 }}>{task.title}</Text>
                            <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                              {task.status.replace('_', ' ')} • {task.priority}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}
