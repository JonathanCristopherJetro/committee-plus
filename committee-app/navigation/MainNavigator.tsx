import React from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainStackParamList } from './types';
import { DashboardScreen } from '../screens/main/DashboardScreen';
import { TasksScreen } from '../screens/main/TasksScreen';
import { EventsListScreen } from '../screens/main/EventsListScreen';
import { EventDetailScreen } from '../screens/main/EventDetailScreen';
import { EditEventImagesScreen } from '../screens/main/EditEventImagesScreen';
import { TeamMemberDetailScreen } from '../screens/main/TeamMemberDetailScreen';
import { DivisionSelectionScreen } from '../screens/main/DivisionSelectionScreen';
import { ChatScreen } from '../screens/main/ChatScreen';
import { ChatRoomScreen } from '../screens/main/ChatRoomScreen';
import { ChatRoomDetailScreen } from '../screens/main/ChatRoomDetailScreen';
import { ProfileScreen } from '../screens/main/ProfileScreen';
import { HistoryScreen } from '../screens/main/HistoryScreen';
import { HelpCenterScreen } from '../screens/main/HelpCenterScreen';
import { ActivityLogsScreen } from '../screens/main/ActivityLogsScreen';
import { CreateEventScreen } from '../screens/events/CreateEventScreen';
import { AddTeamScreen } from '../screens/main/AddTeamScreen';
import { MeetConferenceScreen } from '../screens/main/MeetConferenceScreen';
import { InviteMemberScreen } from '../screens/main/InviteMemberScreen';
import { InvitationDetailScreen } from '../screens/main/InvitationDetailScreen';
import CustomBottomNavigation from '../components/common/CustomBottomNavigation';

const Stack = createNativeStackNavigator<MainStackParamList>();

// Wrapper component that includes bottom navigation
const ScreenWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <View style={{ flex: 1 }}>
      {children}
      <CustomBottomNavigation />
    </View>
  );
};

export const MainNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
      initialRouteName="Dashboard"
    >
      <Stack.Screen name="Dashboard">
        {() => (
          <ScreenWrapper>
            <DashboardScreen />
          </ScreenWrapper>
        )}
      </Stack.Screen>
      <Stack.Screen name="Tasks">
        {() => (
          <ScreenWrapper>
            <TasksScreen />
          </ScreenWrapper>
        )}
      </Stack.Screen>
      <Stack.Screen name="Events">
        {() => (
          <ScreenWrapper>
            <EventsListScreen />
          </ScreenWrapper>
        )}
      </Stack.Screen>
      <Stack.Screen name="Chat">
        {() => (
          <ScreenWrapper>
            <ChatScreen />
          </ScreenWrapper>
        )}
      </Stack.Screen>
      <Stack.Screen name="Profile">
        {() => (
          <ScreenWrapper>
            <ProfileScreen />
          </ScreenWrapper>
        )}
      </Stack.Screen>
      <Stack.Screen name="History">
        {() => (
          <ScreenWrapper>
            <HistoryScreen />
          </ScreenWrapper>
        )}
      </Stack.Screen>
      <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
      <Stack.Screen name="CreateEvent" component={CreateEventScreen} />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
      <Stack.Screen name="ChatRoomDetail" component={ChatRoomDetailScreen} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen} />
      <Stack.Screen name="EditEventImages" component={EditEventImagesScreen} />
      <Stack.Screen name="TeamMemberDetail" component={TeamMemberDetailScreen} />
      <Stack.Screen name="DivisionSelection" component={DivisionSelectionScreen} />
      <Stack.Screen name="AddTeam" component={AddTeamScreen} />
      <Stack.Screen name="MeetConference" component={MeetConferenceScreen} />
      <Stack.Screen name="InviteMember" component={InviteMemberScreen} />
      <Stack.Screen name="InvitationDetail" component={InvitationDetailScreen} />
      <Stack.Screen name="ActivityLogs" component={ActivityLogsScreen} />
    </Stack.Navigator>
  );
};
