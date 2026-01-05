import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONT_SIZE, FONTS, SPACING } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';

interface HelpTopic {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const HelpCenterScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const insets = useSafeAreaInsets();

  const helpTopics: HelpTopic[] = [
    {
      id: 'getting_started',
      title: 'Getting Started',
      description: 'Learn the basics of using Committee+ to manage your events effectively.',
      icon: 'rocket-outline'
    },
    {
      id: 'creating_events',
      title: 'Creating Events',
      description: 'Step-by-step guide on how to create and set up new events successfully.',
      icon: 'calendar-outline'
    },
    {
      id: 'managing_team',
      title: 'Managing Team Members',
      description: 'Invite, assign roles, and manage team members in your events.',
      icon: 'people-outline'
    },
    {
      id: 'tasks_milestones',
      title: 'Tasks & Milestones',
      description: 'Create, assign, and track tasks and milestones for your events.',
      icon: 'checkmark-circle-outline'
    },
    {
      id: 'communication',
      title: 'Communication Tools',
      description: 'Use chat, meetings, and notifications to stay connected with your team.',
      icon: 'chatbubble-outline'
    },
    {
      id: 'profile_settings',
      title: 'Profile & Settings',
      description: 'Customize your profile and manage your application settings.',
      icon: 'person-outline'
    },
  ];

  const renderHelpTopic = (topic: HelpTopic) => (
    <TouchableOpacity
      key={topic.id}
      style={styles.topicCard}
      onPress={() => {
        let helpContent = '';

        switch (topic.id) {
          case 'getting_started':
            helpContent =
              'Committee+ helps you manage events efficiently. Tap Dashboard to view your events, create new ones, track tasks, and communicate with your team.\n\n' +
              '• Use the bottom navigation to switch between Dashboard, Tasks, Events, Chat, and Profile\n' +
              '• Dashboard shows your latest activities and upcoming deadlines\n' +
              '• Join existing events using invitation codes or create your own events';
            break;

          case 'creating_events':
            helpContent =
              'To create an event:\n\n' +
              '1. Go to Events tab and tap "Create Event"\n' +
              '2. Fill in event details: name, description, dates, location\n' +
              '3. Set event preferences and permissions\n' +
              '4. Add team members by sending invitations\n' +
              '5. Create task sections and assign responsibilities\n\n' +
              'Pro tip: Use clear descriptions to help your team understand the event goals.';
            break;

          case 'managing_team':
            helpContent =
              'Manage your team effectively:\n\n' +
              '• Send invitations using codes or emails\n' +
              '• Assign roles: Owner, Admin, Member, Chair, etc.\n' +
              '• Monitor member activity in the Team section\n' +
              '• Remove inactive members through team management\n' +
              '• Set division-specific roles for large events\n\n' +
              'Use the Dashboard to see who needs attention in your team.';
            break;

          case 'tasks_milestones':
            helpContent =
              'Track progress with tasks and milestones:\n\n' +
              '• Break down your event into manageable sections\n' +
              '• Create milestones with target dates\n' +
              '• Assign tasks to specific team members\n' +
              '• Use subtasks for complex deliverables\n' +
              '• Mark tasks as complete when finished\n\n' +
              'Check your Dashboard for upcoming deadlines and overdue tasks.';
            break;

          case 'communication':
            helpContent =
              'Stay connected with your team:\n\n' +
              '• Use Chat tab for real-time communication\n' +
              '• Create event-specific chat rooms\n' +
              '• Set up video meetings with integrated tools\n' +
              '• Send notifications for important updates\n' +
              '• Follow up on tasks through chat\n\n' +
              'Keep discussions organized by topic and event section.';
            break;

          case 'profile_settings':
            helpContent =
              'Customize your experience:\n\n' +
              '• Update your profile photo and information in Profile\n' +
              '• Switch between light and dark themes\n' +
              '• View your event participation history\n' +
              '• Access help and support resources\n' +
              '• Rate the app and send feedback\n\n' +
              'Your profile helps other team members identify you in events.';
            break;
        }

        Alert.alert(
          topic.title,
          helpContent,
          [{ text: 'Got it!', style: 'default' }]
        );
      }}
    >
      <View style={styles.topicIconContainer}>
        <Ionicons name={topic.icon as any} size={24} color={COLORS.primary} />
      </View>
      <View style={styles.topicContent}>
        <Text style={styles.topicTitle}>{topic.title}</Text>
        <Text style={styles.topicDescription}>{topic.description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.textWhite} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help Center</Text>
      </View>

      <ScrollView
        style={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentInset={{ bottom: insets.bottom }}
      >
        <View style={styles.welcomeSection}>
          <View style={styles.welcomeIconContainer}>
            <Ionicons name="help-circle-outline" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.welcomeTitle}>How can we help you?</Text>
          <Text style={styles.welcomeDescription}>
            Find answers to common questions and get the help you need to make the most out of Committee+.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Quick Help</Text>
        {helpTopics.map(renderHelpTopic)}

        <View style={styles.contactSection}>
          <Text style={styles.contactTitle}>Still need help?</Text>
          <Text style={styles.contactDescription}>
            If you can't find what you're looking for, our support team is here to help.
          </Text>

          <TouchableOpacity style={styles.contactButton}>
            <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
            <Text style={styles.contactButtonText}>Contact Support</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.contactButton, styles.feedbackButton]}>
            <Ionicons name="star-outline" size={20} color={COLORS.primary} />
            <Text style={styles.contactButtonText}>Send Feedback</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backButton: {
    marginRight: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.textWhite,
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  welcomeSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  welcomeIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  welcomeTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  welcomeDescription: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  topicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.sm,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  topicIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  topicContent: {
    flex: 1,
  },
  topicTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs / 2,
  },
  topicDescription: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  contactSection: {
    marginTop: SPACING.xl,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'center',
  },
  contactTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  contactDescription: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary + '05',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    marginVertical: SPACING.xs,
    minWidth: 200,
  },
  feedbackButton: {
    backgroundColor: COLORS.primary,
  },
  contactButtonText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    marginLeft: SPACING.sm,
  },
});

export default HelpCenterScreen;
