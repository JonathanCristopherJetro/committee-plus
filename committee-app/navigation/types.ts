export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ResetPassword: undefined;
};

export type MainStackParamList = {
  Dashboard: undefined;
  Tasks: undefined;
  Events: undefined;
  Chat: undefined;
  ChatRoom: { roomId: string; roomName: string };
  ChatRoomDetail: { roomId: string; roomType: 'event' | 'division' | 'direct' | 'group' };
  Profile: undefined;
  History: undefined;
  HelpCenter: undefined;
  ActivityLogs: undefined;
  CreateEvent: undefined;
  EventDetail: { eventId: string };
  EditEventImages: {
    eventId: string;
    eventName: string;
    currentLogo?: string;
    currentBanner?: string;
    onImagesUpdated?: (logo: string, banner: string) => void;
  };
  InviteMember: { eventId: string };
  InvitationDetail: { invitationId: string; eventId: string };
  AddTeam: { eventId: string };
  TeamMemberDetail: {
    member: any;
    isChair: boolean;
    divisions: any[];
    onChangeRole?: (memberId: string, newRole: string, divisionId?: string) => void
  };
  DivisionSelection: {
    divisions: any[];
    onSelect: (divisionId: string) => void;
  };
  MeetConference: { room: string; displayName?: string };
};
