# 🔧 Supabase Client & Services Setup

## 📚 Overview

Struktur services yang terorganisir untuk mengelola semua operasi database dan API dengan Supabase. Semua CRUD operations untuk events, tasks, members, divisions, dan profiles sudah dibuat dalam services yang reusable.

---

## 📁 File Structure

```
committee-app/
├── services/
│   ├── supabase.ts              # ✅ Supabase client configuration
│   ├── eventService.ts          # ✅ Event operations
│   ├── memberService.ts         # ✅ Member operations
│   ├── taskService.ts           # ✅ Task operations
│   ├── divisionService.ts       # ✅ Division operations
│   ├── profileService.ts        # ✅ Profile operations
│   └── index.ts                 # ✅ Export all services
│
├── types/
│   └── database.types.ts        # ✅ TypeScript type definitions
│
└── screens/ (will use these services)
```

---

## 🎯 Services Available

### **1. Event Service** (`eventService.ts`)

Operations untuk mengelola events:

```typescript
import { getAllEvents, createEvent, updateEvent, deleteEvent } from '@/services';

// Get all events user is member of
const events = await getAllEvents();
const planningEvents = await getAllEvents('planning');

// Get single event with details
const event = await getEventById(eventId);

// Create new event (auto adds creator as owner)
const newEvent = await createEvent({
  name: 'Tech Conference 2025',
  description: 'Annual tech event',
  start_date: '2025-12-01',
  end_date: '2025-12-03',
  location: 'Jakarta Convention Center',
  budget: 50000000,
});

// Update event
await updateEvent(eventId, {
  status: 'in_progress',
  budget: 60000000,
});

// Delete event (owner only)
await deleteEvent(eventId);

// Check permissions
const canEdit = await canEditEvent(eventId);
const isOwner = await isEventOwner(eventId);
```

**Features:**
- ✅ Auto-join creator as owner
- ✅ Permission checking (owner/admin)
- ✅ Activity logging
- ✅ Includes member count and task statistics
- ✅ Filter by status

---

### **2. Member Service** (`memberService.ts`)

Operations untuk mengelola anggota event:

```typescript
import { getEventMembers, addEventMember, updateEventMember } from '@/services';

// Get all members
const members = await getEventMembers(eventId);
const admins = await getEventMembers(eventId, 'admin');

// Add member (owner/admin only)
await addEventMember({
  event_id: eventId,
  user_id: userId,
  role: 'member',
  division_id: divisionId,
});

// Update member role or division
await updateEventMember(memberId, eventId, {
  role: 'admin',
  division_id: newDivisionId,
});

// Remove member (owner/admin only)
await removeEventMember(memberId, eventId);

// Leave event (cannot leave if owner)
await leaveEvent(eventId);

// Get member statistics
const stats = await getMemberCountByRole(eventId);
// { owner: 1, admin: 2, member: 15, total: 18 }

// Search members by name
const results = await searchMembers(eventId, 'john');

// Get current user's membership
const myMembership = await getCurrentUserMembership(eventId);
```

**Features:**
- ✅ Permission checking
- ✅ Cannot remove owner
- ✅ Owner cannot leave (must transfer or delete)
- ✅ Search by name
- ✅ Activity logging

---

### **3. Task Service** (`taskService.ts`)

Operations untuk mengelola tasks:

```typescript
import { getEventTasks, createTask, updateTask, updateTaskStatus } from '@/services';

// Get all tasks
const tasks = await getEventTasks(eventId);

// Get filtered tasks
const myTasks = await getEventTasks(eventId, { assignedToMe: true });
const urgentTasks = await getEventTasks(eventId, { priority: 'urgent' });
const inProgressTasks = await getEventTasks(eventId, { status: 'in_progress' });
const divisionTasks = await getEventTasks(eventId, { divisionId: 'division-id' });

// Get single task with details
const task = await getTaskById(taskId);

// Create task
const newTask = await createTask({
  event_id: eventId,
  title: 'Buat proposal event',
  description: 'Proposal harus include budget breakdown',
  priority: 'high',
  due_date: '2025-12-15T17:00:00Z',
});

// Update task
await updateTask(taskId, {
  title: 'Updated title',
  description: 'Updated description',
  priority: 'urgent',
});

// Update status only
await updateTaskStatus(taskId, 'in_progress');
await updateTaskStatus(taskId, 'done');

// Update priority only
await updateTaskPriority(taskId, 'high');

// Delete task
await deleteTask(taskId, eventId);

// Get my tasks across all events
const allMyTasks = await getMyTasks();
const myEventTasks = await getMyTasks(eventId);

// Get overdue tasks
const overdueTasks = await getOverdueTasks(eventId);

// Get statistics
const stats = await getTaskStatistics(eventId);
// { total: 25, todo: 8, in_progress: 10, review: 3, done: 4, overdue: 2 }
```

**Features:**
- ✅ Multiple filter options
- ✅ Assigned to me filter
- ✅ Overdue detection
- ✅ Statistics dashboard
- ✅ Priority management
- ✅ Activity logging

---

### **4. Division Service** (`divisionService.ts`)

Operations untuk mengelola divisi:

```typescript
import { getEventDivisions, createDivision, updateDivision } from '@/services';

// Get all divisions
const divisions = await getEventDivisions(eventId);

// Get single division with members
const division = await getDivisionById(divisionId);

// Create division (owner/admin only)
const newDivision = await createDivision({
  event_id: eventId,
  name: 'Acara',
  description: 'Divisi yang mengatur jalannya acara',
  head_id: userId, // optional
});

// Update division
await updateDivision(divisionId, eventId, {
  name: 'Updated name',
  description: 'Updated description',
});

// Assign division head
await assignDivisionHead(divisionId, eventId, userId);
await assignDivisionHead(divisionId, eventId, null); // Remove head

// Delete division (owner/admin only)
// Members will be unassigned automatically
await deleteDivision(divisionId, eventId);

// Get division members
const members = await getDivisionMembers(divisionId);
```

**Features:**
- ✅ Permission checking (owner/admin)
- ✅ Auto-unassign members on delete
- ✅ Assign division head
- ✅ Activity logging

---

### **5. Profile Service** (`profileService.ts`)

Operations untuk mengelola profil user:

```typescript
import { getCurrentUserProfile, updateProfile, uploadAvatar } from '@/services';

// Get current user profile
const profile = await getCurrentUserProfile();

// Get other user profile
const userProfile = await getProfileById(userId);

// Update profile
await updateProfile({
  full_name: 'John Doe',
  phone: '+6281234567890',
  bio: 'Event organizer & project manager',
});

// Upload avatar (from image picker)
const imageUri = 'file:///path/to/image.jpg';
const avatarUrl = await uploadAvatar(imageUri, userId);

// Delete avatar
await deleteAvatar(currentAvatarUrl);

// Search profiles
const results = await searchProfiles('john');
```

**Features:**
- ✅ Avatar upload to Supabase Storage
- ✅ Auto-update profile after upload
- ✅ Search by name
- ✅ Delete old avatar

---

## 📝 TypeScript Types

Semua types sudah didefinisikan di `types/database.types.ts`:

```typescript
import { 
  Event, 
  EventInsert, 
  EventUpdate,
  Task,
  TaskInsert,
  TaskUpdate,
  EventMember,
  Profile,
  Division,
  // ... and more
} from '@/types/database.types';

// Enums
type EventStatus = 'planning' | 'in_progress' | 'completed' | 'cancelled';
type MemberRole = 'owner' | 'admin' | 'member';
type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

// Extended types with relations
type EventWithRelations = Event & {
  event_members?: EventMember[];
  divisions?: Division[];
  tasks?: Task[];
  member_count?: number;
  task_count?: number;
  completed_task_count?: number;
};

type TaskWithRelations = Task & {
  task_assignees?: (TaskAssignee & { user?: Profile })[];
  task_comments?: (TaskComment & { user?: Profile })[];
  assignee_count?: number;
  comment_count?: number;
};
```

---

## 🚀 Usage Example in Screens

### **EventListScreen.tsx**
```typescript
import React, { useState, useEffect } from 'react';
import { View, FlatList, RefreshControl, Alert } from 'react-native';
import { getAllEvents } from '@/services';
import { EventWithRelations } from '@/types/database.types';

export const EventListScreen = () => {
  const [events, setEvents] = useState<EventWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await getAllEvents();
      setEvents(data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEvents();
    setRefreshing(false);
  };

  return (
    <View>
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <EventCard event={item} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </View>
  );
};
```

### **CreateEventScreen.tsx**
```typescript
import { useState } from 'react';
import { Alert } from 'react-native';
import { createEvent } from '@/services';

export const CreateEventScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleCreateEvent = async () => {
    try {
      const newEvent = await createEvent({
        name,
        description,
        start_date: startDate,
        end_date: endDate,
        location: '',
        budget: 0,
      });

      Alert.alert('Success', 'Event created successfully!');
      navigation.navigate('EventDetail', { eventId: newEvent.id });
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    // ... form UI
  );
};
```

---

## 🔐 Security Features

All services include:

### **1. Authentication Check**
```typescript
const { data: { user }, error: userError } = await supabase.auth.getUser();
if (userError || !user) {
  throw new Error('User not authenticated');
}
```

### **2. Permission Checking**
```typescript
const { data: member } = await supabase
  .from('event_members')
  .select('role')
  .eq('event_id', eventId)
  .eq('user_id', user.id)
  .single();

if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
  throw new Error('Unauthorized');
}
```

### **3. Activity Logging**
```typescript
await supabase.from('activity_logs').insert({
  event_id: eventId,
  user_id: userId,
  action: 'created_event',
  entity_type: 'event',
  entity_id: newEvent.id,
  details: { event_name: newEvent.name },
});
```

### **4. Row Level Security (RLS)**
All operations respect Supabase RLS policies defined in database.

---

## ⚙️ Configuration

### **Supabase Client** (`services/supabase.ts`)

Already configured with:
- ✅ AsyncStorage for session persistence
- ✅ Auto refresh token
- ✅ Session detection
- ✅ Environment variables support

```typescript
const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || 'default-url';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || 'default-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

---

## 📊 What's Next?

### **Phase 1: Event Management** ✅ Ready to Build
- Create Event Screen
- Event List Screen
- Event Detail Screen

### **Phase 2: Team Management** ✅ Ready to Build
- Division Management
- Member Management

### **Phase 3: Task Management** ✅ Ready to Build
- Task List & Create
- Task Detail & Comments
- Task Assignment

### **Phase 4: Collaboration** (Pending)
- Document Management (need documentService.ts)
- Activity Feed (need activityService.ts)
- Real-time Updates (Supabase Realtime)

---

## 🔧 Additional Services Needed

For complete functionality, we still need:

1. **taskAssigneeService.ts** - Assign/unassign tasks to users/divisions
2. **taskCommentService.ts** - Add/edit/delete task comments
3. **documentService.ts** - Upload/download/delete documents
4. **activityService.ts** - Fetch and format activity logs

---

## 📚 Best Practices

### **1. Always Use Try-Catch**
```typescript
try {
  const events = await getAllEvents();
  setEvents(events);
} catch (error) {
  Alert.alert('Error', error.message);
}
```

### **2. Loading States**
```typescript
const [loading, setLoading] = useState(true);
const [data, setData] = useState([]);

useEffect(() => {
  const load = async () => {
    setLoading(true);
    try {
      const result = await getEventTasks(eventId);
      setData(result);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };
  load();
}, [eventId]);
```

### **3. Type Safety**
```typescript
// Use proper types
import { Event, EventInsert } from '@/types/database.types';

const [event, setEvent] = useState<Event | null>(null);
const [formData, setFormData] = useState<EventInsert>({
  name: '',
  start_date: '',
  end_date: '',
});
```

### **4. Pull to Refresh**
```typescript
const [refreshing, setRefreshing] = useState(false);

const onRefresh = async () => {
  setRefreshing(true);
  await loadData();
  setRefreshing(false);
};
```

---

## ✅ Status: COMPLETED

**Date:** November 3, 2025  
**Version:** 1.0  
**Status:** ✅ All core services implemented and ready to use!

**Next Step:** Start building Event Management screens (Phase 1) 🚀

