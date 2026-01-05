import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Modal, TextInput, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONT_SIZE, SPACING, FONTS } from '../../constants/theme';
import { CreateEventDrawer, AddSelectionModal, MeetSelectionModal } from '../specific';
import { getCurrentUserProfile } from '../../services/profileService';
import { saveMeetingCode, generateMeetingRoom, createMeetingUrl, joinMeetingUrl } from '../../services/meetingService';
import { useTheme } from '../../navigation/AppNavigator';

interface TabItem {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
}

const tabs: TabItem[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', route: 'Dashboard' },
  { key: 'event', label: 'Event', icon: 'calendar-outline', route: 'Events' },
  { key: 'meet', label: '', icon: 'videocam', route: 'Meet' },
  { key: 'chat', label: 'Chat', icon: 'chatbubble-outline', route: 'Chat' },
  { key: 'profile', label: 'Profile', icon: 'person-outline', route: 'Profile' },
];

export const CustomBottomNavigation = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const [currentTab, setCurrentTab] = useState('home');
  const [showAddSelectionModal, setShowAddSelectionModal] = useState(false);
  const [showCreateEventDrawer, setShowCreateEventDrawer] = useState(false);
  const [showMeetSelectionModal, setShowMeetSelectionModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    // Listen to navigation state changes
    const unsubscribe = navigation.addListener('state', (e) => {
      const state = e.data.state;
      if (state && state.routes && state.routes.length > 0) {
        const currentRoute = state.routes[state.index];
        const tab = tabs.find(tab => tab.route === currentRoute.name);
        if (tab) {
          setCurrentTab(tab.key);
        }
      }
    });

    // Listen to focus events
    const focusUnsubscribe = navigation.addListener('focus', () => {
      const state = navigation.getState();
      if (state && state.routes && state.routes.length > 0) {
        const currentRoute = state.routes[state.index];
        const tab = tabs.find(tab => tab.route === currentRoute.name);
        if (tab) {
          setCurrentTab(tab.key);
        }
      }
    });

    // Set initial state
    const initialState = navigation.getState();
    if (initialState && initialState.routes && initialState.routes.length > 0) {
      const initialRoute = initialState.routes[initialState.index];
      const tab = tabs.find(tab => tab.route === initialRoute.name);
      if (tab) {
        setCurrentTab(tab.key);
      }
    }

    return () => {
      unsubscribe();
      focusUnsubscribe();
    };
  }, [navigation]);

  const handleTabPress = (tab: TabItem) => {
    if (tab.key === 'meet') {
      // Show Meet Selection Modal like before
      setShowMeetSelectionModal(true);
    } else {
      navigation.navigate(tab.route);
    }
  };

  const handleCreateInstantMeeting = async () => {
    setShowMeetSelectionModal(false);
    try {
      const profile = await getCurrentUserProfile();
      const displayName = profile?.full_name || 'Guest';

      // Generate unique room name using meeting service
      const room = generateMeetingRoom();
      const webUrl = createMeetingUrl(room, displayName);

      // Save meeting code for reference
      await saveMeetingCode(room, webUrl, displayName);

      const navigationAny = navigation as any;
      setTimeout(() => {
        navigationAny.navigate('MeetConference', { room, displayName });
      }, 200);
    } catch (e) {
      console.error('Error creating instant meeting:', e);
      Alert.alert('Gagal membuka rapat', 'Coba lagi atau periksa koneksi Anda.');
    }
  };

  const handleJoinMeeting = () => {
    setShowMeetSelectionModal(false);
    setShowJoinModal(true);
  };

  const handleConfirmJoin = async () => {
    const room = joinCode.trim();
    if (!room) {
      Alert.alert('Kode kosong', 'Masukkan kode rapat terlebih dahulu.');
      return;
    }
    setShowJoinModal(false);
    setJoinCode('');
    try {
      const profile = await getCurrentUserProfile();
      const displayName = profile?.full_name || 'Guest';

      // Use joinMeetingUrl for joining existing meetings (no timestamp added)
      const webUrl = joinMeetingUrl(room, displayName, false);
      await saveMeetingCode(room, webUrl, displayName);

      const navigationAny = navigation as any;
      setTimeout(() => {
        navigationAny.navigate('MeetConference', { room, displayName, isJoining: true });
      }, 200);
    } catch (e) {
      console.error('Error joining meeting:', e);
      Alert.alert('Gagal bergabung', 'Kode rapat tidak valid atau koneksi bermasalah.');
    }
  };

  const renderTab = (tab: TabItem) => {
    const isActive = currentTab === tab.key;
    const isMeetButton = tab.key === 'meet';

    if (isMeetButton) {
      return (
        <TouchableOpacity
          key={tab.key}
          style={styles.meetButtonContainer}
          onPress={() => handleTabPress(tab)}
        >
          <View style={[styles.meetButton, { backgroundColor: COLORS.primary }]}>
            <Ionicons name={tab.icon} size={32} color={palette.textWhite} />
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={tab.key}
        style={styles.tabContainer}
        onPress={() => handleTabPress(tab)}
      >
        {/* Active indicator - blue line above tab */}
        {isActive && <View style={[styles.activeIndicator, { backgroundColor: COLORS.primary }]} />}

        <View style={styles.tabContent}>
          <Ionicons
            name={tab.icon}
            size={20}
            color={isActive ? COLORS.primary : palette.textSecondary}
          />
          <Text
            style={[
              styles.tabLabel,
              isActive && styles.tabLabelActive,
              { color: isActive ? COLORS.primary : palette.textSecondary }
            ]}
          >
            {tab.label}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Background bar with safe area padding */}
      <View style={[styles.backgroundBar, { backgroundColor: palette.bottomBar, paddingBottom: insets.bottom }]} />

      {/* Navigation content */}
      <View style={[styles.navigationContent, { paddingBottom: insets.bottom }]}>
        {tabs.map((tab) => renderTab(tab))}
      </View>

      {/* Meet Selection Modal - Kaset Rounded Layout */}
      <MeetSelectionModal
        visible={showMeetSelectionModal}
        onClose={() => setShowMeetSelectionModal(false)}
        onCreateInstantMeeting={handleCreateInstantMeeting}
        onJoinMeeting={handleJoinMeeting}
      />

      <Modal
        visible={showJoinModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowJoinModal(false)}
      >
        <View style={[styles.joinOverlay, palette && { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          <View style={[styles.joinContent, { backgroundColor: palette.backgroundSecondary }]}>
            <Text style={[styles.joinTitle, { color: palette.text }]}>Masukkan Kode Rapat</Text>
            <TextInput
              style={[styles.joinInput, { backgroundColor: palette.backgroundSecondary, color: palette.text, borderColor: palette.border }]}
              placeholder="contoh: committee-1764932617969-nakfki_1764932618481"
              placeholderTextColor={palette.textSecondary}
              value={joinCode}
              onChangeText={setJoinCode}
              autoCapitalize="none"
            />
            <View style={styles.joinActions}>
              <TouchableOpacity style={[styles.joinCancel, { backgroundColor: palette.border }]} onPress={() => setShowJoinModal(false)}>
                <Text style={[styles.joinCancelText, { color: palette.text }]}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.joinConfirm, { backgroundColor: COLORS.primary }]} onPress={handleConfirmJoin}>
                <Text style={[styles.joinConfirmText, { color: palette.textWhite }]}>Gabung</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
  },
  backgroundBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  navigationContent: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  tabContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xs,
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    width: 30,
    height: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: SPACING.xs,
  },
  tabLabel: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontFamily: FONTS.medium,
  },
  meetButtonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -55,
  },
  meetButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  joinOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinContent: {
    width: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: SPACING.lg,
  },
  joinTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  joinInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  joinActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  joinCancel: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 12,
    backgroundColor: '#F1F3F5',
  },
  joinCancelText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  joinConfirm: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  joinConfirmText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.textWhite,
  },
});

export default CustomBottomNavigation;
