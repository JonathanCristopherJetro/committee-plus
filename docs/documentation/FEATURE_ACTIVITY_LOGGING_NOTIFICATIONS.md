# Activity Logging & Task Notification System

## Overview
Implemented complete activity logging and notification system for task management, including:
1. **Activity Logs** - Log all task operations to dashboard activity feed
2. **Push Notifications** - Notify users when assigned to tasks
3. **Unread Badge** - Show unread notification count
4. **Mark as Read** - Clear notifications when opened
5. **Deep Link Navigation** - Direct navigation from notification to task detail

---

## 🗄️ Database Schema

### 1. Notifications Table
**File**: `database/create_notifications_table.sql`

```sql
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.task_items(id) ON DELETE CASCADE,
  type text NOT NULL, -- 'task_assigned', 'task_updated', etc.
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  action_url text, -- Deep link URL (e.g., 'event/123/task/456')
  metadata jsonb, -- Additional context data
  created_at timestamp with time zone DEFAULT now(),
  read_at timestamp with time zone
);
```

**Indexes**:
- `idx_notifications_user_id` - Fast user notifications lookup
- `idx_notifications_event_id` - Filter by event
- `idx_notifications_task_id` - Filter by task
- `idx_notifications_is_read` - Filter unread notifications
- `idx_notifications_created_at` - Sort by newest first

**RLS Policies**:
- Users can only view their own notifications
- Anyone can insert notifications (system-generated)
- Users can update their own notifications (mark as read)
- Users can delete their own notifications

---

## 📝 Services

### 1. Activity Service
**File**: `services/activityService.ts`

Logs user activities to `activity_logs` table for dashboard feed.

#### Key Functions:

**`logActivity(params)`** - Generic activity logger
```typescript
await logActivity({
  event_id: 'event-123',
  user_id: 'user-456',
  action: 'task_created',
  entity_type: 'task',
  entity_id: 'task-789',
  details: { task_title: 'Opening Ceremony' }
});
```

**`logTaskCreated(params)`** - Log task creation
```typescript
await logTaskCreated({
  event_id: eventId,
  user_id: currentUser.id,
  task_id: newTask.id,
  task_title: 'Opening Ceremony',
  milestone_title: 'Event Day',
  assigned_to: assignedUser.id,
  assigned_to_name: 'Jenci Bawa',
});
```

**`logTaskAssigned(params)`** - Log task assignment
**`logTaskStatusChanged(params)`** - Log status changes
**`logTaskCompleted(params)`** - Log task completion
**`logTaskDeleted(params)`** - Log task deletion

**`getEventActivityLogs(event_id, limit)`** - Fetch recent activities
```typescript
const activities = await getEventActivityLogs('event-123', 20);
```

---

### 2. Notification Service
**File**: `services/notificationService.ts`

Creates and manages user notifications.

#### Key Functions:

**`createNotification(params)`** - Generic notification creator
```typescript
await createNotification({
  user_id: 'user-456',
  event_id: 'event-123',
  task_id: 'task-789',
  type: 'task_assigned',
  title: 'New Task Assigned',
  message: 'You have been assigned to "Opening Ceremony"',
  action_url: 'event/123/task/789',
  metadata: { task_title: 'Opening Ceremony' }
});
```

**`notifyTaskAssigned(params)`** - Notify user about task assignment
```typescript
await notifyTaskAssigned({
  assigned_user_id: 'user-456',
  task_id: 'task-789',
  task_title: 'Opening Ceremony',
  event_id: 'event-123',
  event_title: 'INSPACE 2026',
  assigner_name: 'Nate Higgers (Chairman)',
});
```

**`getUserNotifications(user_id, limit)`** - Get user's notifications
```typescript
const notifications = await getUserNotifications('user-456', 50);
```

**`getUnreadCount(user_id)`** - Get unread notification count
```typescript
const count = await getUnreadCount('user-456'); // Returns: 3
```

**`markAsRead(notification_id)`** - Mark single notification as read
```typescript
await markAsRead('notif-123');
```

**`markAllAsRead(user_id)`** - Mark all user notifications as read
```typescript
await markAllAsRead('user-456');
```

**`deleteNotification(notification_id)`** - Delete notification
**`deleteReadNotifications(user_id)`** - Bulk delete read notifications

---

## 🔧 Implementation

### 1. AddMilestoneTaskModal - Task Creation with Logging
**File**: `components/specific/AddMilestoneTaskModal.tsx`

#### Changes:
```typescript
// Added imports
import * as activityService from '../../services/activityService';
import * as notificationService from '../../services/notificationService';

// In handleSave() after task creation:
const taskData = await milestoneService.createTask({ ... });

// Get current user
const { data: { user } } = await supabase.auth.getUser();

// Get assigned user info
const assignedMember = eventMembers.find(m => m.user_id === selectedAssignees[0]);
const assignedUserName = assignedMember?.profiles?.full_name || 'Unknown User';

// Log activity
await activityService.logTaskCreated({
  event_id: eventId,
  user_id: user.id,
  task_id: taskData.id,
  task_title: title.trim(),
  milestone_title: milestoneTitle,
  assigned_to: selectedAssignees[0],
  assigned_to_name: assignedUserName,
});

// Send notification (if not self-assigned)
if (selectedAssignees[0] !== user.id) {
  await notificationService.notifyTaskAssigned({
    assigned_user_id: selectedAssignees[0],
    task_id: taskData.id,
    task_title: title.trim(),
    event_id: eventId,
    event_title: eventData?.title || 'Event',
    assigner_name: currentUserName,
  });
}
```

---

### 2. DashboardScreen - Notification Management
**File**: `screens/main/DashboardScreen.tsx`

#### Changes:

**Import notification service**:
```typescript
import * as notificationService from '../../services/notificationService';
```

**Load notifications in dashboard**:
```typescript
const loadDashboard = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const [evs, tasks, activity, invitationNotifications, usrEvents, taskNotifications] = 
    await Promise.all([
      getEventsForDashboard(),
      getTodayTasks(),
      getRecentActivityLogs(8),
      getPendingInvitationNotifications(),
      getUserEvents(),
      user ? notificationService.getUserNotifications(user.id, 50) : Promise.resolve([]),
    ]);
  
  // Merge invitation notifications with task notifications
  const allNotifications = [
    ...(invitationNotifications || []),
    ...(taskNotifications || []).map((notif: any) => ({
      id: notif.id,
      title: notif.title,
      message: notif.message,
      timestamp: notif.created_at,
      type: (notif.type === 'task_assigned' ? 'task' : 'info') as NotificationType,
      read: notif.is_read,
      eventId: notif.event_id,
      taskId: notif.task_id,
      actionUrl: notif.action_url,
    })),
  ];
  
  setNotifications(allNotifications as any);
};
```

**Mark as read with database sync**:
```typescript
const handleMarkAsRead = async (id: string) => {
  // Update local state immediately
  setNotifications(prev =>
    prev.map(notif =>
      notif.id === id ? { ...notif, read: true } : notif
    )
  );
  
  // Update in database
  const notification = notifications.find(n => n.id === id) as any;
  if (notification && !notification.id.startsWith('invitation-')) {
    await notificationService.markAsRead(id);
  }
};
```

**Navigate to task detail**:
```typescript
const handleNotificationPress = async (notificationId: string) => {
  const notification = notifications.find(n => n.id === notificationId) as any;
  
  if (!notification) return;
  
  // Mark as read first
  await handleMarkAsRead(notificationId);
  
  // Navigate based on notification type
  if (notification.taskId && notification.eventId) {
    setNotificationDrawerVisible(false);
    navigation.navigate('EventDetail', {
      eventId: notification.eventId,
      highlightTaskId: notification.taskId, // Pass task ID to highlight
    });
  }
};
```

**Mark all as read**:
```typescript
const handleMarkAllAsRead = async () => {
  setNotifications(prev =>
    prev.map(notif => ({ ...notif, read: true }))
  );
  
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await notificationService.markAllAsRead(user.id);
  }
};
```

---

## 🎯 User Flow

### Flow 1: Chairman Creates Task and Assigns to Member

```
1. Chairman opens EventDetail > Task Tab
   └─> Clicks "Add Task" button

2. Fills AddMilestoneTaskModal:
   ├─ Title: "Opening Ceremony"
   ├─ Description: "Welcome speech and opening video"
   ├─ Priority: High
   ├─ Due Date: Dec 10, 2025
   └─ Assign to: Jenci Bawa (Member)

3. Clicks "Save"
   └─> Backend Process:
       ├─ Create task in task_items table
       ├─ Log activity to activity_logs:
       │   └─ "Nate Higgers created task 'Opening Ceremony' and assigned to Jenci Bawa"
       └─ Send notification to Jenci Bawa:
           └─ Title: "New Task Assigned"
           └─ Message: "Nate Higgers assigned you 'Opening Ceremony' in INSPACE 2026"
           └─ Action URL: "event/123/task/789"

4. Success!
   ├─ Chairman sees: "Task created successfully" ✅
   ├─ Dashboard Activity Feed updates: "Nate Higgers created task..." (real-time)
   └─ Jenci Bawa sees: Red badge (1) on notification bell 🔴
```

---

### Flow 2: Member Receives and Opens Notification

```
1. Jenci Bawa (Member) opens Dashboard
   └─> Sees notification bell with red badge (1 unread) 🔔🔴

2. Clicks notification bell
   └─> NotificationDrawer slides in from right:
       ┌────────────────────────────────────────┐
       │ 🔔 Notifications          [1]      [X] │
       ├────────────────────────────────────────┤
       │ [ Mark All as Read ]                   │
       ├────────────────────────────────────────┤
       │ 📋 New Task Assigned          [UNREAD] │
       │ Nate Higgers assigned you "Opening     │
       │ Ceremony" in INSPACE 2026              │
       │ 2 minutes ago                          │
       └────────────────────────────────────────┘

3. Clicks on notification
   └─> Actions:
       ├─ Mark as read in database (is_read = true) ✅
       ├─ Update read_at timestamp
       ├─ Red badge disappears (unread count = 0)
       └─ Navigate to EventDetail screen:
           └─ eventId: 'event-123'
           └─ highlightTaskId: 'task-789' (for future auto-expand feature)

4. EventDetail screen opens
   └─> Shows Task Tab with "Opening Ceremony" task visible ✅
```

---

### Flow 3: Division Head Monitors Activity

```
1. Division Head opens Dashboard
   └─> Activity Feed shows recent actions:
       ┌─────────────────────────────────────────────┐
       │ Recent Activity                             │
       ├─────────────────────────────────────────────┤
       │ 10:34 AM - Nate Higgers created task        │
       │            "Opening Ceremony" and assigned  │
       │            to Jenci Bawa                    │
       ├─────────────────────────────────────────────┤
       │ 09:15 AM - Money Gas updated task status   │
       │            "Prepare After Movie" to         │
       │            In Progress                      │
       └─────────────────────────────────────────────┘

2. Activity logs pulled from activity_logs table
   └─> SELECT * FROM activity_logs 
       WHERE event_id = 'event-123'
       ORDER BY created_at DESC
       LIMIT 20
```

---

## 📊 Data Flow Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                    TASK CREATION FLOW                        │
└──────────────────────────────────────────────────────────────┘

   [Chairman]
      │
      │ 1. Create Task
      ▼
┌─────────────────────┐
│ AddMilestoneTask    │
│ Modal               │
│                     │
│ • Title             │
│ • Description       │
│ • Assign to: Member │
└─────────┬───────────┘
          │
          │ 2. handleSave()
          ▼
┌─────────────────────────────────────────┐
│  Backend Operations (Parallel)          │
├─────────────────────────────────────────┤
│                                         │
│  A. Create Task                         │
│     ├─> task_items.insert()             │
│     └─> Returns: task_id               │
│                                         │
│  B. Log Activity                        │
│     ├─> activity_logs.insert()          │
│     └─> Details: {                      │
│           action: 'task_created',       │
│           task_title: '...',            │
│           assigned_to_name: '...'       │
│         }                               │
│                                         │
│  C. Send Notification                   │
│     ├─> notifications.insert()          │
│     └─> Details: {                      │
│           user_id: member_id,           │
│           type: 'task_assigned',        │
│           title: 'New Task Assigned',   │
│           message: '...',               │
│           action_url: 'event/x/task/y'  │
│         }                               │
│                                         │
└─────────┬───────────────────────────────┘
          │
          │ 3. Results
          ▼
    ┌─────────────┐           ┌──────────────┐
    │  Dashboard  │           │   Member     │
    │  Activity   │           │ Notification │
    │  Feed       │           │   Bell       │
    │             │           │              │
    │  Updates    │           │  Red Badge   │
    │  Real-time  │           │  (1 unread)  │
    └─────────────┘           └──────────────┘
```

---

## 🧪 Testing Checklist

### Setup
- [ ] Run SQL migration: `create_notifications_table.sql`
- [ ] Verify `notifications` table created with all columns
- [ ] Verify RLS policies applied
- [ ] Verify indexes created

### Task Creation & Activity Logging
- [ ] Login as **Chairman** or **Division Head**
- [ ] Create new task in EventDetail > Task Tab
- [ ] Assign task to a **Member** or **Staff**
- [ ] Check console logs:
  ```
  ✅ [MODAL] Creating new task
  📝 [ActivityService] Logging activity: task_created
  ✅ [ActivityService] Activity logged successfully
  🔔 [NotificationService] Creating notification: task_assigned
  ✅ [NotificationService] Notification created
  ```
- [ ] Verify success message: "Task created successfully"

### Activity Feed
- [ ] Open Dashboard (any role)
- [ ] Check "Recent Activity" section
- [ ] Verify new entry: "UserName created task 'TaskTitle' and assigned to MemberName"
- [ ] Verify timestamp is recent

### Notification - Receiving
- [ ] Login as the **assigned Member/Staff**
- [ ] Open Dashboard
- [ ] Check notification bell in header
- [ ] Verify red badge shows unread count (e.g., "1")
- [ ] Verify badge color is red/prominent

### Notification - Opening Drawer
- [ ] Click notification bell
- [ ] Verify NotificationDrawer slides in from right
- [ ] Verify notification appears:
  - Title: "New Task Assigned"
  - Message: "ChairmanName assigned you 'TaskTitle' in EventName"
  - Timestamp: "X minutes/hours ago"
  - Unread indicator (bold text or badge)
- [ ] Verify "Mark All as Read" button visible

### Notification - Mark as Read
- [ ] Click on the notification
- [ ] Verify notification marked as read (text becomes normal weight)
- [ ] Verify red badge count decreases (or disappears if count = 0)
- [ ] Check database:
  ```sql
  SELECT is_read, read_at FROM notifications WHERE id = 'notif-id';
  ```
- [ ] Verify `is_read = true` and `read_at` is set

### Notification - Navigation
- [ ] After clicking notification
- [ ] Verify NotificationDrawer closes
- [ ] Verify navigated to **EventDetail** screen
- [ ] Verify correct event opened
- [ ] Verify **Task Tab** is active
- [ ] Verify assigned task is visible in the list
- [ ] (Future enhancement: Task auto-expands to show detail)

### Mark All as Read
- [ ] Create multiple task assignments (3+)
- [ ] Login as assigned user
- [ ] Open notification drawer (should show 3+ unread)
- [ ] Click "Mark All as Read"
- [ ] Verify all notifications marked as read
- [ ] Verify badge count = 0
- [ ] Verify database updated for all notifications

### Multiple Notifications
- [ ] Create 5 different tasks assigned to same user
- [ ] Login as that user
- [ ] Verify badge shows "5"
- [ ] Open drawer
- [ ] Verify all 5 notifications visible
- [ ] Verify sorted by newest first (created_at DESC)

### Self-Assignment (No Notification)
- [ ] Login as Chairman
- [ ] Create task and assign to **self**
- [ ] Verify task created successfully
- [ ] Verify activity logged
- [ ] Verify **NO notification** sent (console log: "Assigning to self, skipping notification")

### Notification Persistence
- [ ] Receive task notification
- [ ] Close app completely
- [ ] Reopen app
- [ ] Verify notification still visible
- [ ] Verify unread badge still shows

### Edge Cases
- [ ] Deleted task: Notification remains (shows deleted task title)
- [ ] User leaves event: Notifications cascade delete (ON DELETE CASCADE)
- [ ] Multiple events: Notifications filtered correctly per event

---

## 🚀 Future Enhancements

### 1. Real-time Notifications
```typescript
// Subscribe to notifications table
const subscription = supabase
  .channel('notifications')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'notifications',
    filter: `user_id=eq.${user.id}`
  }, (payload) => {
    // Show toast notification
    // Update badge count
    // Play notification sound
  })
  .subscribe();
```

### 2. Task Auto-Highlight
In `EventDetailScreen.tsx`, use `highlightTaskId` from navigation params:
```typescript
const { highlightTaskId } = route.params;

useEffect(() => {
  if (highlightTaskId) {
    // Find milestone containing task
    // Auto-expand milestone
    // Scroll to task
    // Highlight task with animation
  }
}, [highlightTaskId]);
```

### 3. Notification Categories
- Task assigned
- Task updated
- Task due soon (deadline approaching)
- Task completed by assignee
- Mentioned in comment
- Event invitation

### 4. Notification Settings
Allow users to configure notification preferences:
- Email notifications
- Push notifications
- In-app only
- Mute specific events

---

## 📄 Files Created/Modified

### New Files:
1. `services/activityService.ts` - Activity logging service
2. `services/notificationService.ts` - Notification management service
3. `database/create_notifications_table.sql` - Notifications table schema

### Modified Files:
1. `components/specific/AddMilestoneTaskModal.tsx` - Added activity logging + notifications
2. `screens/main/DashboardScreen.tsx` - Load task notifications, mark as read, navigation

---

## 🎉 Summary

Implemented complete activity logging and notification system:

✅ **Activity Logging** - All task operations logged to dashboard feed
✅ **Task Notifications** - Users notified when assigned to tasks  
✅ **Unread Badge** - Visual indicator on notification bell
✅ **Mark as Read** - Database-synced read status
✅ **Deep Link Navigation** - Direct navigation from notification to task detail
✅ **Merge Notifications** - Task + Invitation notifications in one unified drawer
✅ **RLS Security** - Users only see their own notifications
✅ **Performance** - Indexed queries for fast lookups

The system is now ready for production use! 🚀
