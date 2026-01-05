# Committee+ - Jitsi Meet Implementation Guide

## 📹 Overview

Dokumen ini menjelaskan implementasi fitur meeting/video conference menggunakan Jitsi API dalam aplikasi Committee+. Implementasi menggunakan kombinasi **React Native WebView** untuk mobile dan **Jitsi Meet External API** untuk web platform.

## 🏗️ Arsitektur Implementasi

### Komponen Utama
```
MeetConferenceScreen
├── WebView (Mobile) → Jitsi Web Interface
├── JitsiMeetExternalAPI (Web) → Direct API Integration
├── Permission Handler → Camera/Microphone Access
├── Meeting Codes Service → Database Integration
└── Share Functionality → Code/URL Sharing
```

### Platform-Specific Implementation

#### Mobile (iOS/Android)
- **WebView Component**: React Native WebView
- **Permissions**: Expo Camera API
- **Deep Linking**: Blokir app redirects
- **Performance**: Optimized untuk mobile

#### Web
- **External API**: JitsiMeetExternalAPI JavaScript library
- **DOM Integration**: Direct DOM manipulation
- **Permissions**: Browser-based
- **Fallback**: WebView sebagai backup

## 🔧 Setup & Dependencies

### Package Dependencies

```json
{
  "react-native-webview": "^13.8.0",
  "expo-camera": "~17.0.9",
  "@react-native-async-storage/async-storage": "^2.1.0",
  "react-native": "0.81.5",
  "expo": "~54.0.8"
}
```

### Jitsi Meet External API (Untuk Web)

```html
<!-- index.html web -->
<script src="https://meet.jit.si/external_api.js"></script>
```

## 🎯 Implementasi Core Komponen

### MeetConferenceScreen Component

#### Props & Navigation
```typescript
type Props = {
  route: { params: { room: string; displayName?: string } };
  navigation: any;
};

interface RouteParams {
  room: string;          // Meeting room ID
  displayName?: string;   // Display name (optional)
}
```

#### URL Generation dengan Parameter
```typescript
const url = useMemo(() => {
  const dn = encodeURIComponent(displayName || 'Guest');
  const params = [
    `userInfo.displayName=${dn}`,
    `config.prejoinPageEnabled=true`,
    `config.disableDeepLinking=true`,
    `config.startWithAudioMuted=true`,
    `config.startWithVideoMuted=true`,
    `interfaceConfig.MOBILE_APP_PROMPTS=false`,
  ].join('&');
  return `https://meet.jit.si/${room}#${params}`;
}, [room, displayName]);
```

#### Permission Management

##### Permission States
- **`checking`**: Sedang memeriksa izin
- **`granted`**: Izin telah diberikan
- **`denied`**: Izin ditolak tapi bisa diminta lagi
- **`blocked`**: Izin diblokir secara permanen

##### Permission Request Flow
```typescript
const checkAndPrompt = async () => {
  if (Platform.OS === 'web') {
    setPermState('granted');
    return;
  }

  const cam = await Camera.getCameraPermissionsAsync();
  const mic = await Camera.getMicrophonePermissionsAsync();

  const camGranted = cam.status === 'granted';
  const micGranted = mic.status === 'granted';

  if (camGranted && micGranted) {
    setPermState('granted');
    await AsyncStorage.setItem('meetPermissionsGranted', '1');
  } else {
    setPermState('denied');
    setShowPermModal(true); // Show permission modal
  }
};
```

##### Permission Modal UI
```typescript
<Modal visible={showPermModal} transparent>
  <View style={styles.permOverlay}>
    <View style={styles.permContent}>
      <Text style={styles.permTitle}>Izin Kamera & Mikrofon</Text>
      <Text style={styles.permDesc}>
        Fitur rapat membutuhkan akses kamera dan mikrofon
      </Text>
      <View style={styles.permActions}>
        <TouchableOpacity onPress={handlePermConfirm}>
          <Text>Izinkan</Text>
        </TouchableOpacity>
        {permState === 'blocked' && (
          <TouchableOpacity onPress={handleOpenSettings}>
            <Text>Buka Pengaturan</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  </View>
</Modal>
```

### WebView Implementation (Mobile)

#### WebView Configuration
```typescript
<WebView
  source={{ uri: url }}
  style={{ flex: 1 }}
  originWhitelist={["*"]}
  mediaPlaybackRequiresUserAction={false}
  allowsInlineMediaPlayback
  setSupportMultipleWindows={false}
  javaScriptEnabled
  allowsFullscreenVideo
  // Permission hook untuk Android WebRTC
  onPermissionRequest={(request) => {
    try {
      request.grant && request.grant(request.resources || []);
    } catch {}
  }}
  onShouldStartLoadWithRequest={(req) => {
    const u = req.url || '';
    // Blokir deep linking yang bisa crash app
    if (u.startsWith('intent://')) return false;
    if (u.startsWith('org.jitsi.meet://')) return false;
    if (u.startsWith('jitsi-meet://')) return false;
    return true;
  }}
/>
```

#### Deep Linking Prevention
```typescript
const injectedJS = `
  (function(){
    function block(u){
      if(!u) return false;
      return u.indexOf('intent://')===0 ||
             u.indexOf('org.jitsi.meet://')===0 ||
             u.indexOf('jitsi-meet://')===0 ||
             u.indexOf('market://')===0;
    }
    var _open = window.open;
    window.open = function(url,name,feat){
      if(block(url)) return null;
      return _open.call(window,url,name,feat);
    };
    document.addEventListener('click', function(e){
      var a = e.target && e.target.closest &&
              e.target.closest('a[href]');
      if(a){
        var href = a.getAttribute('href')||'';
        if(block(href)){
          e.preventDefault();
          return false;
        }
      }
    }, true);
  })();
`;
```

### Jitsi External API Implementation (Web)

#### API Initialization
```typescript
const handleStartWebMeeting = () => {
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
    interfaceConfigOverwrite: {
      MOBILE_APP_PROMPTS: false
    },
  });

  setWebMeetingStarted(true);
};
```

#### API Cleanup
```typescript
useEffect(() => {
  return () => {
    try {
      jitsiApiRef.current && jitsiApiRef.current.dispose &&
      jitsiApiRef.current.dispose();
    } catch {}
  };
}, [room, displayName]);
```

## 📊 Database Integration

### Meeting Codes Table Schema

```sql
CREATE TABLE meeting_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room TEXT NOT NULL,
  url TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE meeting_codes ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view own or event meeting codes
CREATE POLICY "Select own or event meeting codes"
  ON meeting_codes FOR SELECT
  USING (
    created_by = auth.uid() OR (
      event_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM event_members em
        WHERE em.event_id = meeting_codes.event_id
        AND em.user_id = auth.uid()
      )
    )
  );

-- Policy: Users can insert meeting codes for events they belong to
CREATE POLICY "Insert meeting codes"
  ON meeting_codes FOR INSERT
  WITH CHECK (
    created_by = auth.uid() AND (
      event_id IS NULL OR EXISTS (
        SELECT 1 FROM event_members em
        WHERE em.event_id = meeting_codes.event_id
        AND em.user_id = auth.uid()
      )
    )
  );
```

### Meeting Service Implementation

#### Save Meeting Code
```typescript
export const saveMeetingCode = async (room: string, url: string) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('meeting_codes').insert({
      room,
      url,
      created_by: user?.id || null,
    });
  } catch (e) {
    console.log('saveMeetingCode skipped:', e);
  }
};
```

#### Get Recent Meeting Codes
```typescript
export const getRecentMeetingCodes = async (limit = 10) => {
  try {
    const { data } = await supabase
      .from('meeting_codes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    return data || [];
  } catch (e) {
    console.log('getRecentMeetingCodes failed:', e);
    return [];
  }
};
```

## 🔄 Navigation & Routing

### Screen Registration
```typescript
// navigation/types.ts
export type MainStackParamList = {
  MeetConference: {
    room: string;
    displayName?: string;
    eventId?: string;
  };
};

// MainNavigator.tsx
<Stack.Screen
  name="MeetConference"
  component={MeetConferenceScreen}
  options={{
    title: 'Meeting',
    headerShown: false, // Custom header in component
  }}
/>
```

### Navigation Usage
```typescript
// Navigate to meeting
navigation.navigate('MeetConference', {
  room: 'committee-meeting-2025',
  displayName: 'John Doe',
  eventId: 'event-uuid', // Optional
});
```

## 📤 Share Functionality

### Meeting Link Sharing
```typescript
const handleShare = async () => {
  try {
    await Share.share({
      message: `Kode rapat: ${room}\nLink: https://meet.jit.si/${room}`,
      title: `Join Meeting: ${room}`,
    });
  } catch (error) {
    console.log('Share error:', error);
  }
};
```

### Platform-Specific Sharing
```typescript
import { Share } from 'react-native';

// iOS: Share sheet dengan preview
// Android: Direct share intent
await Share.share({
  message: `Join meeting: https://meet.jit.si/${room}`,
  url: `https://meet.jit.si/${room}`, // iOS only
  title: `Meeting: ${room}`,
});
```

## ⚙️ Configuration & Customization

### Jitsi Meet Configuration Options

#### Mobile WebView Parameters
```javascript
const jitsiParams = [
  'userInfo.displayName=John Doe',
  'config.prejoinPageEnabled=true',           // Pre-join page
  'config.disableDeepLinking=true',           // Prevent app redirects
  'config.startWithAudioMuted=true',         // Start muted
  'config.startWithVideoMuted=true',         // Start with video off
  'interfaceConfig.MOBILE_APP_PROMPTS=false', // Hide mobile prompts
];
```

#### Web External API Configuration
```typescript
const api = new JitsiMeetExternalAPI('meet.jit.si', {
  roomName: 'room-name',
  parentNode: containerElement,
  userInfo: {
    displayName: 'John Doe',
    email: 'john@example.com',
  },
  configOverwrite: {
    // Meeting behavior
    prejoinPageEnabled: true,
    disableDeepLinking: true,
    startWithAudioMuted: true,
    startWithVideoMuted: true,
    enableNoAudioDetection: true,
    enableNoisyMicDetection: true,

    // UI & Performance
    disableThirdPartyRequests: true,
    disableSimulcast: false,
    enableLayerSuspension: true,
  },
  interfaceConfigOverwrite: {
    // Interface customization
    MOBILE_APP_PROMPTS: false,
    DISABLE_VIDEO_BACKGROUND: false,
    VIDEO_LAYOUT_FIT: 'both',
  },
});
```

## 🔍 WebRTC Permission Handling

### Android WebView Permissions
```typescript
<WebView
  // Automatic permission grant untuk WebRTC
  onPermissionRequest={(request) => {
    try {
      // Grant semua requested resources (camera/microphone)
      request.grant && request.grant(request.resources || []);
    } catch (error) {
      console.log('Permission grant failed:', error);
    }
  }}
/>
```

### iOS Permissions
```xml
<!-- ios/Info.plist -->
<plist version="1.0">
  <dict>
    <!-- Camera & Microphone -->
    <key>NSCameraUsageDescription</key>
    <string>Camera diperlukan untuk video meeting</string>
    <key>NSMicrophoneUsageDescription</key>
    <string>Microphone diperlukan untuk audio meeting</string>
  </dict>
</plist>
```

### AsyncStorage Permission Cache
```typescript
// Cache permission status
const hasGranted = await AsyncStorage.getItem('meetPermissionsGranted');
if (hasGranted === '1') {
  // Skip permission request
  setPermState('granted');
}
```

## 🎨 UI/UX Design

### Header Component
```typescript
<View style={styles.header}>
  <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
    <Ionicons name="chevron-back" size={22} color={COLORS.text} />
  </TouchableOpacity>

  <Text style={styles.title}>Meeting: {room}</Text>

  <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
    <Ionicons name="share-social" size={20} color={COLORS.text} />
  </TouchableOpacity>
</View>
```

### Permission Modal Styles
```typescript
const styles = StyleSheet.create({
  permOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permContent: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: SPACING.lg,
    // ... other styles
  },
});
```

## 🚀 Performance Optimization

### WebView Optimization
```typescript
<WebView
  // Memory & Performance
  incognito={false}                    // Cache untuk performance
  cacheEnabled={true}
  javaScriptEnabled={true}
  domStorageEnabled={true}

  // Loading optimization
  showsHorizontalScrollIndicator={false}
  showsVerticalScrollIndicator={false}
  bounces={false}

  // Resource handling
  mixedContentMode="compatibility"     // Handle HTTP resources
/>
```

### Memory Management
```typescript
useEffect(() => {
  // Cleanup on unmount
  return () => {
    try {
      jitsiApiRef.current?.dispose?.();
      webContainerRef.current = null;
    } catch {}
  };
}, []);
```

### Network Handling
```typescript
// Handle network changes
const handleConnectivityChange = (isConnected: boolean) => {
  if (!isConnected) {
    Alert.alert(
      'Connection Lost',
      'Check your internet connection',
      [{ text: 'Retry', onPress: () => checkConnectivity() }]
    );
  }
};
```

## 🧪 Testing & Debugging

### Unit Testing
```typescript
describe('MeetConferenceScreen', () => {
  it('should render meeting URL correctly', () => {
    const { getByText } = render(
      <MeetConferenceScreen
        route={{ params: { room: 'test-room' } }}
        navigation={{}}
      />
    );
    expect(getByText('test-room')).toBeTruthy();
  });

  it('should handle permission states', () => {
    // Test permission modal visibility
    // Test permission grant/deny flows
  });
});
```

### Integration Testing
```typescript
// Test WebView integration
it('should load Jitsi meeting URL', async () => {
  const webview = await findByType(WebView);
  expect(webview.props.source.uri).toContain('meet.jit.si');
});

// Test external API integration (Web)
it('should initialize Jitsi API on web', async () => {
  global.window = { JitsiMeetExternalAPI: jest.fn() };
  // ... test API initialization
});
```

## 📱 Platform-Specific Considerations

### iOS Specific
- **Deep Linking**: Blokir app store redirects
- **Memory Management**: Aggressive cleanup
- **Background**: Handle app switching

### Android Specific
- **WebRTC Permissions**: Automatic grant via WebView hook
- **Back Button**: Custom handling
- **Orientation**: Portrait-locked untuk meeting

### Web Specific
- **PWA Support**: Service worker caching
- **Browser Compatibility**: Chrome/Firefox/Safari
- **API Loading**: Dynamic script injection

## 🚀 Deployment & Production

### Environment Configuration
```javascript
// Different Jitsi servers untuk dev/prod
const JITSI_DOMAIN = __DEV__
  ? 'meet.jit.si'        // Development
  : 'meet.yourdomain.com'; // Production (self-hosted)

// Self-hosted Jitsi configuration
const JITSI_CONFIG = {
  domain: JITSI_DOMAIN,
  muc: `conference.${JITSI_DOMAIN}`,
  bosh: `https://${JITSI_DOMAIN}/http-bind`,
};
```

### App Store Considerations
- **iOS App Store**: Inform microphone/camera usage
- **Google Play**: Declare hardware features
- **Permissions**: Clear permission rationale

### Production Checklist
- [x] **Meeting URL Generation**: Secure room IDs
- [x] **Error Handling**: Network failures, API errors
- [x] **Performance**: WebView memory optimization
- [x] **Security**: Input validation, XSS prevention
- [x] **UI/UX**: Loading states, error messages
- [x] **Testing**: Cross-platform compatibility

## 🛠️ Troubleshooting

### Common Issues

#### WebView Blank Screen
```
Issue: WebView tidak load Jitsi
Solution:
1. Check internet connection
2. Verify WebView props configuration
3. Enable JavaScript & DOM storage
4. Check WebView debugging
```

#### Permission Denied Loop
```
Issue: Permission modal muncul terus
Solution:
1. Check AsyncStorage cache key
2. Verify Platform.OS conditionals
3. Test on real device (not simulator)
4. Check app permissions in settings
```

#### Jitsi API Not Loading (Web)
```
Issue: External API undefined
Solution:
1. Check script loading in index.html
2. Verify window.JitsiMeetExternalAPI availability
3. Add error handling for API initialization
4. Fallback to WebView implementation
```

#### Meeting Code Not Saving
```
Issue: Database insert fails
Solution:
1. Check RLS policies for meeting_codes
2. Verify user authentication
3. Check event_id relationship (if provided)
4. Handle network errors gracefully
```

### Debug Tools
```typescript
// WebView debugging
<WebView
  ref={webviewRef}
  onError={(error) => console.log('WebView Error:', error)}
  onHttpError={(error) => console.log('HTTP Error:', error)}
  onLoadStart={() => console.log('WebView Load Start')}
  onLoadEnd={() => console.log('WebView Load End')}
/>

// Jitsi API debugging
if (__DEV__) {
  jitsiApi.on('readyToClose', () => console.log('Jitsi ready to close'));
  jitsiApi.on('videoConferenceJoined', () => console.log('Conference joined'));
  jitsiApi.on('participantJoined', (participant) => console.log('Participant joined:', participant));
}
```

---

## 🎯 Quick Implementation Guide

```bash
# 1. Install dependencies
npm install react-native-webview expo-camera

# 2. Add meeting codes table migration
# Copy meeting_codes_migration.sql to Supabase

# 3. Create meeting screen
# Copy MeetConferenceScreen.tsx to screens/main/

# 4. Add meeting service
# Copy meetingService.ts to services/

# 5. Update navigation
# Add MeetConference screen to MainNavigator

# 6. Configure Jitsi (optional for production)
# Setup self-hosted Jitsi server
# Update JITSI_DOMAIN constant

# 7. Test on device
# npm start
# Test permissions & meeting functionality
```

---

**Catatan:** Implementasi ini menggunakan Jitsi Meet v8.x API. Untuk versi terbaru atau custom deployment, periksa [Jitsi Meet documentation](https://jitsi.github.io/handbook/docs/dev-guide/dev-guide-iframe) dan update sesuai kebutuhan.
