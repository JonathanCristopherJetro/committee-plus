import React, { useMemo, useEffect, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Share, Platform, PermissionsAndroid, Modal, Linking, Animated } from 'react-native';
import { Camera } from 'expo-camera';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { COLORS, FONT_SIZE, SPACING, FONTS } from '../../constants/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createMeetingUrl, joinMeetingUrl, saveMeetingCode } from '../../services/meetingService';

type Props = {
  route: { params: { room: string; displayName?: string; isJoining?: boolean } };
  navigation: any;
};

export const MeetConferenceScreen: React.FC<Props> = ({ route, navigation }) => {
  const { room, displayName, isJoining } = route.params || {};
  const [showPermModal, setShowPermModal] = useState(false);
  const [permState, setPermState] = useState<'checking'|'granted'|'denied'|'blocked'>('checking');
  const [loadingStage, setLoadingStage] = useState<string>('initializing');
  const [meetingReady, setMeetingReady] = useState(false);
  const webContainerRef = useRef<any>(null);
  const jitsiApiRef = useRef<any>(null);
  const [webLibReady, setWebLibReady] = useState(false);
  const [webMeetingStarted, setWebMeetingStarted] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting'|'connected'|'disconnected'|'error'>('connecting');
  const [participantsCount, setParticipantsCount] = useState<number>(0);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [videoEnabled, setVideoEnabled] = useState<boolean>(false);

  // Animated values for loading animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const url = useMemo(() => {
    // Use proper service functions with moderator rights
    const meetUrl = isJoining 
      ? joinMeetingUrl(room || 'meeting', displayName, false)
      : createMeetingUrl(room || 'meeting', displayName, true);
    
    console.log('🚀 Meeting URL Generated:', meetUrl);
    console.log('   Type:', isJoining ? 'JOIN' : 'CREATE');
    console.log('   Room:', room);
    console.log('   DisplayName:', displayName);
    
    // Save meeting code for future reference
    saveMeetingCode(room || 'meeting', meetUrl, displayName);
    
    // CRITICAL FIX: Open in external browser instead of WebView
    // This bypasses all WebRTC/CSP/lobby issues
    if (Platform.OS !== 'web') {
      console.log('🌐 Opening meeting in external browser...');
      Linking.openURL(meetUrl).catch(err => {
        console.error('Failed to open browser:', err);
      });
      // Navigate back after opening browser
      setTimeout(() => {
        navigation.goBack();
      }, 1000);
    }
    
    return meetUrl;
  }, [room, displayName, isJoining, navigation]);

  useEffect(() => {
    const checkAndPrompt = async () => {
      if (Platform.OS === 'web') {
        setShowPermModal(false);
        setPermState('granted');
        return;
      }
      try {
        const cam = await Camera.getCameraPermissionsAsync();
        const mic = await Camera.getMicrophonePermissionsAsync();
        const camGranted = cam.status === 'granted';
        const micGranted = mic.status === 'granted';
        if (camGranted && micGranted) {
          setPermState('granted');
          setShowPermModal(false);
          await AsyncStorage.setItem('meetPermissionsGranted', '1');
        } else {
          setPermState('denied');
          setShowPermModal(true);
        }
      } catch {
        setShowPermModal(true);
      }
    };
    checkAndPrompt();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const script = document.createElement('script');
    script.src = 'https://meet.jit.si/external_api.js';
    script.async = true;
    script.onload = () => {
      try {
        const JitsiMeetExternalAPI = (window as any).JitsiMeetExternalAPI;
        if (JitsiMeetExternalAPI) setWebLibReady(true);
      } catch {}
    };
    document.body.appendChild(script);
    return () => {
      try { jitsiApiRef.current && jitsiApiRef.current.dispose && jitsiApiRef.current.dispose(); } catch {}
      try { document.body.removeChild(script); } catch {}
    };
  }, [room, displayName]);

  // Stage progression logic với realistic timing
  useEffect(() => {
    if (Platform.OS === 'web') return; // Skip di web, jalankan di mobile (ios/android)

    const stageTimeouts = [
      setTimeout(() => setLoadingStage('connecting'), 500),   // 0.5s
      setTimeout(() => setLoadingStage('loading'), 1500),     // 1.5s total
      setTimeout(() => setLoadingStage('ready'), 2500),       // 2.5s total
      setTimeout(() => {
        setMeetingReady(true);  // Switch ke WebView
        // Opsional: Play success sound jika expo-av tersedia
        console.log('Meeting ready - switching to WebView');
      }, 3200),  // 3.2s total - cukup waktu untuk animasi selesai
    ];

    return () => {
      stageTimeouts.forEach(clearTimeout);
    };
  }, [room, displayName]);

  const handleStartWebMeeting = () => {
    try {
      const JitsiMeetExternalAPI = (window as any).JitsiMeetExternalAPI;
      if (!JitsiMeetExternalAPI || !webContainerRef.current) return;
      jitsiApiRef.current = new JitsiMeetExternalAPI('meet.jit.si', {
        roomName: room,
        parentNode: webContainerRef.current,
        userInfo: { displayName: displayName || 'Guest' },
        configOverwrite: {
          prejoinPageEnabled: true,
          disableDeepLinking: true,
          startWithAudioMuted: true,
          startWithVideoMuted: true,
          enableNoAudioDetection: true,
          enableNoisyMicDetection: true,
        },
        interfaceConfigOverwrite: { MOBILE_APP_PROMPTS: false },
      });
      setWebMeetingStarted(true);
    } catch {}
  };

  const handlePermConfirm = async () => {
    try {
      const camReq = await Camera.requestCameraPermissionsAsync();
      const micReq = await Camera.requestMicrophonePermissionsAsync();
      const camGranted = camReq.status === 'granted';
      const micGranted = micReq.status === 'granted';
      if (camGranted && micGranted) {
        setPermState('granted');
        setShowPermModal(false);
        await AsyncStorage.setItem('meetPermissionsGranted', '1');
      } else if (camReq.status === 'denied' || micReq.status === 'denied') {
        setPermState('denied');
      } else {
        setPermState('blocked');
      }
    } catch {
      setPermState('denied');
    }
  };

  const handleOpenSettings = async () => {
    try {
      if (Platform.OS === 'ios') {
        await Linking.openURL('app-settings:');
      } else {
        await Linking.openSettings();
      }
    } catch {}
  };

  // CRITICAL: Auto-click "Log-in" button to bypass moderator waiting
  const injectedJS = `
    (function() {
      console.log('🚀 Auto-login script injected');
      
      function tryAutoLogin() {
        try {
          // Look for "Log-in" button
          var loginButtons = document.querySelectorAll('button');
          for (var i = 0; i < loginButtons.length; i++) {
            var btn = loginButtons[i];
            var text = btn.textContent || btn.innerText || '';
            if (text.toLowerCase().includes('log-in') || text.toLowerCase().includes('login')) {
              console.log('✅ Found Log-in button, clicking...');
              btn.click();
              return true;
            }
          }
          
          // Also try looking for buttons with specific class
          var authButtons = document.querySelectorAll('[class*="auth"], [class*="login"], [data-testid*="login"]');
          if (authButtons.length > 0) {
            console.log('✅ Found auth button, clicking...');
            authButtons[0].click();
            return true;
          }
          
          return false;
        } catch (e) {
          console.error('Auto-login error:', e);
          return false;
        }
      }
      
      // Try immediately
      setTimeout(tryAutoLogin, 1000);
      
      // Keep trying every 2 seconds for 30 seconds
      var attempts = 0;
      var maxAttempts = 15;
      var interval = setInterval(function() {
        attempts++;
        if (tryAutoLogin() || attempts >= maxAttempts) {
          clearInterval(interval);
          if (attempts >= maxAttempts) {
            console.log('❌ Auto-login failed after', attempts, 'attempts');
          }
        }
      }, 2000);
      
      // Watch for the lobby screen appearing
      var observer = new MutationObserver(function(mutations) {
        tryAutoLogin();
      });
      
      if (document.body) {
        observer.observe(document.body, { 
          childList: true, 
          subtree: true 
        });
      }
      
      console.log('✅ Auto-login script ready');
    })();
    true;
  `;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('Message from WebView:', data);
      
      if (data.type === 'status') {
        setConnectionStatus(data.connected ? 'connected' : 'disconnected');
        setParticipantsCount(data.participants || 0);
        setAudioEnabled(data.audioEnabled || false);
        setVideoEnabled(data.videoEnabled || false);
      } else if (data.type === 'ended') {
        navigation.goBack();
      } else if (data.type === 'log') {
        // Forward WebView console logs to React Native
        console.log(`[WebView] ${data.message}`);
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#000000" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Meeting: {room}</Text>
          {!meetingReady && loadingStage !== 'ready' && (
            <Text style={styles.statusText}>
              {loadingStage === 'initializing' ? 'Initializing...' : loadingStage === 'connecting' ? 'Connecting...' : 'Preparing Meeting...'}
            </Text>
          )}
          {meetingReady && (
            <Text style={styles.statusText}>Meeting Active</Text>
          )}
          {loadingStage === 'ready' && !meetingReady && (
            <Text style={styles.statusText}>Meeting Ready</Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.shareBtn}
          onPress={async () => {
            try {
              await Share.share({ message: `Kode rapat: ${room}\nLink: https://meet.jit.si/${room}` });
            } catch (_) {}
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="share-social" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {Platform.OS === 'web' ? (
        webMeetingStarted ? (
          <View ref={webContainerRef} style={{ flex: 1 }} />
        ) : (
          <View style={styles.centerContainer}>
            <Ionicons name="videocam-outline" size={48} color={COLORS.primary} />
            <Text style={styles.meetingStatus}>Creating Meeting...</Text>
            <Text style={styles.meetingDesc}>Please wait while we set up your meeting room</Text>
          </View>
        )
      ) : (
        !meetingReady ? (
          <MeetingLoadingScreen loadingStage={loadingStage} />
        ) : (
          <WebView
            source={{ uri: url }}
            style={{ flex: 1 }}
            originWhitelist={["*", "data:"]}
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            setSupportMultipleWindows={false}
            javaScriptEnabled
            allowsFullscreenVideo
            domStorageEnabled={true}
            mixedContentMode="always"
            allowFileAccess={true}
            allowFileAccessFromFileURLs={true}
            allowUniversalAccessFromFileURLs={true}
            sharedCookiesEnabled={true}
            thirdPartyCookiesEnabled={true}
            cacheEnabled={true}
            incognito={false}
            userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            injectedJavaScript={injectedJS}
            onLoadEnd={() => {
              console.log('✅ WebView onLoadEnd - Jitsi page loaded');
            }}
            onPermissionRequest={(request) => {
              console.log('WebView permission request:', request.resources);
              try {
                // Grant all requested permissions for camera/microphone
                if (request.grant) {
                  request.grant(request.resources || []);
                }
              } catch (e) {
                console.error('Permission grant failed:', e);
              }
            }}
            onShouldStartLoadWithRequest={(req) => {
              const u = req.url || '';
              if (u.startsWith('intent://')) return false;
              if (u.startsWith('org.jitsi.meet://') || u.startsWith('jitsi-meet://')) return false;
              if (u.includes('https://8x8.vc/')) return true;
              if (u.includes('https://meet.jit.si/')) return true;
              if (u === 'about:blank') return true;
              return false;
            }}
            onNavigationStateChange={(navState) => {
              console.log('WebView navigation:', navState.url);
            }}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.error('WebView error:', nativeEvent);
              setConnectionStatus('error');
            }}
            onHttpError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.error('WebView HTTP error:', nativeEvent.statusCode);
              if (nativeEvent.statusCode >= 400) {
                setConnectionStatus('error');
              }
            }}
            onMessage={handleMessage}
          />
        )
      )}

      {/* Status Overlay */}
      {meetingReady && (
        <View style={styles.statusOverlay}>
          <View style={styles.statusContainer}>
            {/* Connection Status */}
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, {
                backgroundColor: connectionStatus === 'connected' ? '#4CAF50' :
                               connectionStatus === 'connecting' ? '#FF9800' :
                               connectionStatus === 'disconnected' ? '#F44336' : '#F44336'
              }]} />
              <Text style={styles.statusText}>
                {connectionStatus === 'connecting' ? 'Connecting...' :
                 connectionStatus === 'connected' ? 'Connected' :
                 connectionStatus === 'disconnected' ? 'Disconnected' : 'Error'}
              </Text>
            </View>

            {/* Participants Count */}
            <View style={styles.statusItem}>
              <Ionicons name="people" size={14} color="#ffffff" />
              <Text style={styles.statusText}>{participantsCount}</Text>
            </View>

            {/* Audio Status */}
            <View style={styles.statusItem}>
              <Ionicons
                name={audioEnabled ? 'mic' : 'mic-off'}
                size={14}
                color={audioEnabled ? '#4CAF50' : '#F44336'}
              />
            </View>

            {/* Video Status */}
            <View style={styles.statusItem}>
              <Ionicons
                name={videoEnabled ? 'videocam' : 'videocam-off'}
                size={14}
                color={videoEnabled ? '#4CAF50' : '#F44336'}
              />
            </View>
          </View>
        </View>
      )}

      <Modal
        visible={showPermModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPermModal(false)}
      >
        <View style={styles.permOverlay}>
          <View style={styles.permContent}>
            <Text style={styles.permTitle}>Izin Kamera & Mikrofon</Text>
            <Text style={styles.permDesc}>Fitur rapat membutuhkan akses kamera dan mikrofon agar Anda dapat melihat dan berbicara di meeting.</Text>
            <View style={styles.permActions}>
              <TouchableOpacity style={styles.permCancel} onPress={() => setShowPermModal(false)}>
                <Text style={styles.permCancelText}>Nanti</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.permConfirm} onPress={handlePermConfirm}>
                <Text style={styles.permConfirmText}>Izinkan</Text>
              </TouchableOpacity>
              {permState === 'blocked' && (
                <TouchableOpacity style={styles.permSettings} onPress={handleOpenSettings}>
                  <Text style={styles.permSettingsText}>Buka Pengaturan</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Meeting Loading Screen Component
const MeetingLoadingScreen: React.FC<{loadingStage: string}> = ({ loadingStage }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();

    return () => {
      pulseAnimation.stop();
    };
  }, [fadeAnim, pulseAnim]);

  const getLoadingContent = (stage: string) => {
    switch (stage) {
      case 'initializing':
        return {
          icon: 'settings-outline',
          title: 'Initializing Meeting',
          description: 'Setting up your meeting environment...',
          color: COLORS.primary
        };
      case 'connecting':
        return {
          icon: 'wifi-outline',
          title: 'Connecting to Service',
          description: 'Establishing secure connection...',
          color: '#4CAF50'
        };
      case 'loading':
        return {
          icon: 'download-outline',
          title: 'Loading Meeting',
          description: 'Preparing Jitsi Meet interface...',
          color: '#FF9800'
        };
      case 'ready':
        return {
          icon: 'checkmark-circle-outline',
          title: 'Meeting Ready',
          description: 'Starting conference...',
          color: '#4CAF50'
        };
      default:
        return {
          icon: 'videocam-outline',
          title: 'Preparing Meeting',
          description: 'Please wait...',
          color: COLORS.primary
        };
    }
  };

  const content = getLoadingContent(loadingStage);

  return (
    <Animated.View style={[stylesLoading.container, { opacity: fadeAnim }]}>
      <Animated.View style={[stylesLoading.iconContainer, { transform: [{ scale: pulseAnim }] }]}>
        <Ionicons name={content.icon as any} size={64} color={content.color} />
      </Animated.View>

      <View style={stylesLoading.textContainer}>
        <Text style={stylesLoading.title}>{content.title}</Text>
        <Text style={stylesLoading.description}>{content.description}</Text>
      </View>

      <View style={stylesLoading.progressContainer}>
        <View style={stylesLoading.progressBar}>
          {loadingStage === 'initializing' && <View style={[stylesLoading.progressFill, { width: '25%', backgroundColor: COLORS.primary }]} />}
          {loadingStage === 'connecting' && <View style={[stylesLoading.progressFill, { width: '50%', backgroundColor: '#4CAF50' }]} />}
          {loadingStage === 'loading' && <View style={[stylesLoading.progressFill, { width: '75%', backgroundColor: '#FF9800' }]} />}
          {loadingStage === 'ready' && <View style={[stylesLoading.progressFill, { width: '100%', backgroundColor: '#4CAF50' }]} />}
        </View>
        <Text style={stylesLoading.status}>
          Stage: {loadingStage === 'initializing' ? 1 : loadingStage === 'connecting' ? 2 : loadingStage === 'loading' ? 3 : 4} of 4
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
    backgroundColor: '#0a0a0a',
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titleContainer: { flex: 1, alignItems: 'center' },
  title: { fontSize: FONT_SIZE.base, fontFamily: FONTS.medium, color: '#ffffff' },
  statusText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: '#cccccc', marginTop: 2 },
  shareBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  meetingStatus: { fontSize: FONT_SIZE.lg, fontFamily: FONTS.bold, color: '#ffffff', marginTop: SPACING.lg, marginBottom: SPACING.sm },
  meetingDesc: { fontSize: FONT_SIZE.base, fontFamily: FONTS.regular, color: '#cccccc', textAlign: 'center' },
  permOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  permContent: { width: '85%', backgroundColor: '#1a1a1a', borderRadius: 16, padding: SPACING.lg },
  permTitle: { fontSize: FONT_SIZE.md, fontFamily: FONTS.bold, color: '#ffffff', marginBottom: SPACING.sm, textAlign: 'center' },
  permDesc: { fontSize: FONT_SIZE.base, fontFamily: FONTS.regular, color: '#cccccc', textAlign: 'center', marginBottom: SPACING.md },
  permActions: { flexDirection: 'row', justifyContent: 'flex-end' },
  permCancel: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: 12, backgroundColor: '#333333' },
  permCancelText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.medium, color: '#ffffff' },
  permConfirm: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: 12, backgroundColor: COLORS.primary, marginLeft: SPACING.sm },
  permConfirmText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.medium, color: '#ffffff' },
  permSettings: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: 12, backgroundColor: '#333333', marginLeft: SPACING.sm },
  permSettingsText: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.medium, color: '#ffffff' },
  statusOverlay: { position: 'absolute', top: 60, left: 10, right: 10, zIndex: 1000 },
  statusContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', padding: 8, borderRadius: 20 },
  statusItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
});

const stylesLoading = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  iconContainer: {
    marginBottom: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: '#ffffff',
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  description: {
    fontSize: FONT_SIZE.md,
    fontFamily: FONTS.regular,
    color: '#cccccc',
    textAlign: 'center',
    lineHeight: 24,
  },
  progressContainer: {
    width: '80%',
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#333333',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  status: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: '#888888',
  },
});

export default MeetConferenceScreen;
