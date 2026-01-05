import AsyncStorage from '@react-native-async-storage/async-storage';

const MEETING_STORAGE_KEY = 'recent_meeting_codes';

interface MeetingData {
  room: string;
  url: string;
  timestamp: number;
  displayName?: string;
}

/**
 * Save a meeting code for future reference
 */
export const saveMeetingCode = async (room: string, url: string, displayName?: string): Promise<void> => {
  try {
    const meetingData: MeetingData = {
      room,
      url,
      timestamp: Date.now(),
      displayName,
    };

    // Get existing meetings
    const existingMeetingsJson = await AsyncStorage.getItem(MEETING_STORAGE_KEY);
    let existingMeetings: MeetingData[] = [];

    if (existingMeetingsJson) {
      try {
        existingMeetings = JSON.parse(existingMeetingsJson);
      } catch (parseError) {
        console.log('Error parsing existing meetings:', parseError);
        existingMeetings = [];
      }
    }

    // Remove any existing meeting with the same room name
    existingMeetings = existingMeetings.filter(m => m.room !== room);

    // Add the new meeting to the beginning
    existingMeetings.unshift(meetingData);

    // Keep only the last 10 meetings
    if (existingMeetings.length > 10) {
      existingMeetings = existingMeetings.slice(0, 10);
    }

    // Save back to storage
    await AsyncStorage.setItem(MEETING_STORAGE_KEY, JSON.stringify(existingMeetings));
  } catch (error) {
    console.error('Error saving meeting code:', error);
    // Don't throw error to avoid breaking the meeting flow
  }
};

/**
 * Get recently saved meeting codes
 */
export const getRecentMeetingCodes = async (): Promise<MeetingData[]> => {
  try {
    const meetingsJson = await AsyncStorage.getItem(MEETING_STORAGE_KEY);
    if (!meetingsJson) return [];

    const meetings = JSON.parse(meetingsJson);
    // Filter out old meetings (older than 7 days)
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    return meetings.filter((meeting: MeetingData) => meeting.timestamp > sevenDaysAgo);
  } catch (error) {
    console.error('Error getting recent meeting codes:', error);
    return [];
  }
};

/**
 * Clear all saved meeting codes
 */
export const clearMeetingCodes = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(MEETING_STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing meeting codes:', error);
  }
};

/**
 * Generate unique room code for instant meetings
 */
export const generateMeetingRoom = (prefix: string = 'committee'): string => {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `${prefix}-${timestamp}-${randomSuffix}`;
};

/**
 * Validate meeting room name format
 */
export const validateRoomName = (room: string): boolean => {
  // Room name should be alphanumeric, hyphens, underscores only
  // Should not be empty and not too long
  const roomRegex = /^[a-zA-Z0-9_-]+$/;
  return roomRegex.test(room) && room.length > 0 && room.length <= 50;
};

/**
 * Create Jitsi meeting URL for creating/hosting a meeting (adds timestamp)
 */
export const createMeetingUrl = (
  room: string,
  displayName?: string,
  isModerator: boolean = true
): string => {
  const dn = encodeURIComponent(displayName || 'Guest');
  // Use timestamp to make room unique and bypass moderator waiting
  const uniqueRoom = `${room}_${Date.now()}`;

  // BEST SOLUTION: Use meet.jit.si with minimal config
  // User will see lobby screen and just needs to click "Join now" button
  // (NOT "Log-in" - there's usually a "Join now" or "Join anonymously" button)
  
  const finalUrl = `https://meet.jit.si/${uniqueRoom}`;
  
  console.log('🔗 CREATE MEETING URL (meet.jit.si):');
  console.log('   Room:', uniqueRoom);
  console.log('   DisplayName:', displayName);
  console.log('   Full URL:', finalUrl);
  console.log('   💡 Tip: User should click "Join now" or "Join as guest" button');
  
  return finalUrl;
};

/**
 * Join Jitsi meeting URL for joining existing meetings (uses exact room name)
 */
export const joinMeetingUrl = (
  room: string,
  displayName?: string,
  isModerator: boolean = false
): string => {
  const dn = encodeURIComponent(displayName || 'Guest');

  const finalUrl = `https://meet.jit.si/${room}`;
  
  console.log('🔗 JOIN MEETING URL (meet.jit.si):');
  console.log('   Room:', room);
  console.log('   DisplayName:', displayName);
  console.log('   Full URL:', finalUrl);
  console.log('   💡 Tip: If asked, click "Join as guest" button');
  
  return finalUrl;
};

