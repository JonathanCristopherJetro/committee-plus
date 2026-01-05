# Notification Drawer Implementation

**Date:** November 9, 2025  
**Component:** NotificationDrawer  
**Location:** `committee-app/components/specific/NotificationDrawer.tsx`

## Over### Animation Features:**
- **Parallel Animations**: Drawer slide dan overlay fade berjalan bersamaan
- **Drawer Slide**: Spring animation untuk efek natural bounce
- **Overlay Fade**: Timing animation untuk smooth fade in/out
- **Native Driver**: Enabled untuk 60fps performance
- **Duration**: 300ms untuk fade in, 250ms untuk fade out
- **Tension & Friction**: 65/11 untuk spring yang responsive tapi tidak terlalu bouncy
- **Persistent Rendering**: Komponen tidak di-unmount saat ditutup, menggunakan `pointerEvents` untuk kontrol interaksi
- **Reusable Animation**: Animasi dapat dijalankan berulang kali tanpa masalah

### Component Rendering Strategy
```typescript
// Tidak menggunakan conditional rendering (visible && <Component />)
// Menggunakan pointerEvents untuk mengontrol interaksi
<Animated.View
  pointerEvents={visible ? 'auto' : 'none'}
  style={[styles.overlay, { opacity: overlayOpacity }]}
>
  {/* Content */}
</Animated.View>
```

**Benefits:**
- ✅ Animasi bisa dijalankan berulang kali (tidak sekali pakai)
- ✅ Tidak ada unmounting yang menyebabkan animasi reset
- ✅ Smooth transition saat buka dan tutup
- ✅ Performa lebih baik (tidak ada re-mount overhead)mplemented a slide-in notification drawer that appears from the right side of the screen, overlaying the Dashboard without navigating to a separate screen. The drawer provides a modern, non-intrusive way to view and manage notifications.

## Features Implemented

### 1. **Slide-In Animation**
- Drawer slides from the right side of the screen
- Smooth spring animation (tension: 65, friction: 11)
- 85% screen width for optimal viewing
- Overlay backdrop with semi-transparent background

### 2. **Notification Types**
Four notification types with distinct icons and colors:
- **Task** (clipboard icon, primary blue)
- **Info** (information-circle icon, primary blue)
- **Success** (checkmark-circle icon, green #10b981)
- **Warning** (warning icon, orange #f59e0b)

### 3. **Notification States**
- **Unread notifications**: Blue accent border on left, lighter background
- **Read notifications**: Standard background, no border
- **Unread badge**: Red badge showing count of unread notifications

### 4. **Interactive Features**
- **Mark as Read**: Tap individual notification to mark as read
- **Mark All as Read**: Button to mark all notifications as read at once
- **Close Drawer**: Tap overlay or close button to dismiss
- **Empty State**: Friendly empty state when no notifications

### 5. **Header with Badge**
- Notification icon with title
- Unread count badge (red circle with white number)
- Close button for easy dismissal

## Component Structure

### Props Interface
```typescript
interface NotificationDrawerProps {
  visible: boolean;              // Controls drawer visibility
  onClose: () => void;           // Callback when drawer is closed
  notifications: Notification[]; // Array of notifications
  onMarkAsRead?: (id: string) => void;     // Mark single notification
  onMarkAllAsRead?: () => void;  // Mark all notifications
}

interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'task';
  read: boolean;
  icon?: string;
}
```

## Integration with Dashboard

### State Management
```typescript
const [notificationDrawerVisible, setNotificationDrawerVisible] = useState(false);
const [notifications, setNotifications] = useState(mockNotifications);

const handleMarkAsRead = (id: string) => {
  setNotifications(prev =>
    prev.map(notif =>
      notif.id === id ? { ...notif, read: true } : notif
    )
  );
};

const handleMarkAllAsRead = () => {
  setNotifications(prev =>
    prev.map(notif => ({ ...notif, read: true }))
  );
};
```

### Notification Bell Button
- Located in Dashboard header (top-right)
- Shows unread count badge when there are unread notifications
- Opens drawer on press
- Badge styling: red circle with white border matching header background

## Mock Data Structure

### Sample Notifications
```typescript
const mockNotifications = [
  {
    id: '1',
    title: 'New Task Assigned',
    message: 'You have been assigned to "Prepare sponsorship proposal"',
    timestamp: '2 minutes ago',
    type: 'task',
    read: false,
  },
  {
    id: '2',
    title: 'Meeting Reminder',
    message: 'Rapat Divisi Humas will start in 30 minutes',
    timestamp: '28 minutes ago',
    type: 'warning',
    read: false,
  },
  // ... more notifications
];
```

## UI/UX Design

### Visual Hierarchy
1. **Header Section**: 
   - Notification icon + title + unread badge
   - Close button
   - Border separator

2. **Mark All Button** (conditional):
   - Only shown when there are unread notifications
   - Light blue background with primary blue text
   - Checkmark-done icon

3. **Notification Items**:
   - Icon container (colored background matching type)
   - Content area (title, message, timestamp)
   - Unread indicator (blue dot)
   - Left border accent for unread items

4. **Empty State**:
   - Large notification-off icon
   - "No Notifications" title
   - Descriptive text

### Styling Details
- **Drawer Width**: 85% of screen width
- **Background**: White with shadow
- **Border Radius**: 16px for notification items
- **Spacing**: Consistent 16px margins
- **Animation**: Spring animation for smooth motion
- **Elevation**: Shadow offset (-2, 0) for depth

## Animation Details

### Slide Animation with Overlay Fade
```typescript
const slideAnim = React.useRef(new Animated.Value(DRAWER_WIDTH)).current;
const overlayOpacity = React.useRef(new Animated.Value(0)).current;

React.useEffect(() => {
  if (visible) {
    // Animasi masuk - parallel animations
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  } else {
    // Animasi keluar - parallel animations
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: DRAWER_WIDTH,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }
}, [visible]);
```

**Animation Features:**
- **Parallel Animations**: Drawer slide dan overlay fade berjalan bersamaan
- **Drawer Slide**: Spring animation untuk efek natural bounce
- **Overlay Fade**: Timing animation untuk smooth fade in/out
- **Native Driver**: Enabled untuk 60fps performance
- **Duration**: 300ms untuk fade in, 250ms untuk fade out
- **Tension & Friction**: 65/11 untuk spring yang responsive tapi tidak terlalu bouncy

### Overlay Behavior
- **Covers Entire Screen**: Menggunakan absolute positioning untuk menutupi semua elemen
- **Darkens Everything**: Background rgba(0, 0, 0, 0.6) menggelapkan semua area termasuk header dan search bar
- **High Elevation**: elevation: 999 (Android) dan zIndex: 999 (iOS) memastikan overlay di atas semua elemen
- **Interactive**: Tap anywhere pada overlay untuk menutup drawer
- **Z-index Hierarchy**: overlay (999) < drawer (1000)
- **Persistent**: Tidak di-unmount saat ditutup, menggunakan `pointerEvents: 'none'` untuk disable interaksi

## Color Coding

### Notification Types
| Type    | Color       | Hex Code  | Icon                 |
|---------|-------------|-----------|----------------------|
| Task    | Primary Blue| #3BB9FF   | clipboard            |
| Info    | Primary Blue| #3BB9FF   | information-circle   |
| Success | Green       | #10b981   | checkmark-circle     |
| Warning | Orange      | #f59e0b   | warning              |

### State Indicators
- **Unread Border**: Primary blue (#3BB9FF)
- **Unread Background**: Primary blue with 8% opacity
- **Unread Dot**: Solid primary blue
- **Badge Background**: Danger red (#ef4444)

## Future Enhancements

### Planned Features
1. **Real-time Notifications**: Integration with Supabase real-time subscriptions
2. **Push Notifications**: Expo notifications for background notifications
3. **Notification Actions**: Quick actions (approve, decline, etc.)
4. **Notification Filtering**: Filter by type or date range
5. **Notification Preferences**: Settings to control notification types
6. **Sound & Vibration**: Audio/haptic feedback for new notifications
7. **Notification History**: Archive and search old notifications

### Database Schema (Proposed)
```sql
-- notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT CHECK (type IN ('info', 'success', 'warning', 'task')),
  read BOOLEAN DEFAULT false,
  metadata JSONB, -- Additional data (task_id, event_id, etc.)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

-- Index for performance
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
```

## Usage Example

### In Dashboard Screen
```typescript
import { NotificationDrawer } from '../../components/specific';

export const DashboardScreen = () => {
  const [notificationDrawerVisible, setNotificationDrawerVisible] = useState(false);
  const [notifications, setNotifications] = useState(mockNotifications);

  return (
    <View style={styles.container}>
      {/* Dashboard Content */}
      
      {/* Notification Bell Button */}
      <TouchableOpacity onPress={() => setNotificationDrawerVisible(true)}>
        <Ionicons name="notifications-outline" size={24} />
        {unreadCount > 0 && <Badge count={unreadCount} />}
      </TouchableOpacity>

      {/* Notification Drawer */}
      <NotificationDrawer
        visible={notificationDrawerVisible}
        onClose={() => setNotificationDrawerVisible(false)}
        notifications={notifications}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllAsRead}
      />
    </View>
  );
};
```

## Technical Details

### Component Tree
```
DashboardScreen
├── StatusBar
├── LinearGradient (Header)
│   ├── User Greeting
│   └── Notification Button (with badge)
├── ScrollView (Content)
│   ├── EventCard
│   ├── TodayTaskCard
│   └── ActivityLogCard
├── FloatingActionButton
└── NotificationDrawer (Always rendered, controlled by pointerEvents)
    ├── Animated Overlay (fade in/out)
    │   └── TouchableOpacity (full screen)
    └── Animated Drawer (slide in/out)
        ├── Header
        ├── Mark All Button
        ├── ScrollView (Notifications)
        │   └── Notification Items
        └── Empty State
```

### State Flow
1. User taps notification bell
2. `setNotificationDrawerVisible(true)` called
3. Overlay fades in (opacity 0 → 1) + Drawer slides in (right → center)
4. `pointerEvents` set to 'auto' for both overlay and drawer
5. User can interact with notifications
6. Marking as read updates state
7. User taps overlay or close button
8. `setNotificationDrawerVisible(false)` called
9. Overlay fades out (opacity 1 → 0) + Drawer slides out (center → right)
10. `pointerEvents` set to 'none' to disable interaction
11. Components remain mounted for next use

### Key Implementation Details
- **No Unmounting**: Components stay in DOM, animation values reset properly
- **pointerEvents Control**: 'auto' when visible, 'none' when hidden
- **High Z-Index/Elevation**: Ensures overlay above all Dashboard elements
- **Parallel Animations**: Smooth coordinated motion

## Performance Considerations

### Optimizations
- **Native Driver**: Animations use native driver for 60fps performance
- **Conditional Rendering**: Drawer only renders when visible
- **Memoization**: Could add React.memo for notification items
- **Virtual List**: Could use FlatList for many notifications (100+)

### Current Implementation
- Suitable for <100 notifications
- Smooth animations on mid-range devices
- No performance issues observed

## Testing Checklist

- [x] Drawer slides in smoothly from right
- [x] Drawer slides out smoothly when closed
- [x] Overlay fades in when drawer opens
- [x] Overlay fades out when drawer closes
- [x] Overlay closes drawer when tapped
- [x] Close button closes drawer
- [x] Unread badge shows correct count
- [x] Mark as read changes notification state
- [x] Mark all as read updates all notifications
- [x] Empty state displays when no notifications
- [x] Notification icons match types
- [x] Colors match design system
- [x] Animation is smooth and responsive
- [x] Badge appears/disappears based on unread count
- [x] Border accent shows for unread items
- [x] Overlay covers entire screen including search bar
- [x] Animation works multiple times (not one-time use)
- [x] pointerEvents prevents interaction when closed
- [x] High elevation ensures overlay is above all elements

## Files Modified

1. **Created**: `committee-app/components/specific/NotificationDrawer.tsx` (345 lines)
2. **Updated**: `committee-app/components/specific/index.ts` (added export)
3. **Updated**: `committee-app/screens/main/DashboardScreen.tsx`
   - Added NotificationDrawer import
   - Added state management for drawer and notifications
   - Added badge to notification button
   - Added drawer component with props
   - Added notification badge styles

## Summary

Successfully implemented a modern notification drawer with:
- ✅ Smooth slide-in animation from right
- ✅ Overlay backdrop for dismissal
- ✅ 4 notification types with distinct styling
- ✅ Unread/read state management
- ✅ Mark as read functionality (individual & all)
- ✅ Unread badge on notification bell
- ✅ Empty state handling
- ✅ Responsive design (85% screen width)
- ✅ Consistent with design system
- ✅ Mock data for demonstration
- ✅ Ready for real data integration

The notification drawer provides a seamless, non-intrusive way for users to stay updated on activities, tasks, and events without leaving the Dashboard screen.
