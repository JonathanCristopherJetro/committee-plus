# Activity Logging Extension - Delete Task & Create Section

## ✅ Implementasi Selesai

Saya telah menambahkan activity logging untuk:
1. **Delete Task** - Log ketika user menghapus task
2. **Create Event Section** - Log ketika user membuat section baru (milestone, timeline, documents, notes)

---

## 📋 Perubahan yang Dibuat

### 1. **activityService.ts** - Extended Types & Functions

#### New Activity Actions:
```typescript
export type ActivityAction =
  | 'task_created'
  | 'task_assigned'
  | 'task_updated'
  | 'task_deleted'        // ✅ NEW
  | 'task_completed'
  | 'task_status_changed'
  | 'member_added'
  | 'member_removed'
  | 'event_created'
  | 'event_updated'
  | 'section_created'     // ✅ NEW
  | 'section_updated'     // ✅ NEW
  | 'section_deleted';    // ✅ NEW
```

#### New Entity Type:
```typescript
export type EntityType =
  | 'task'
  | 'milestone'
  | 'event'
  | 'member'
  | 'division'
  | 'section';  // ✅ NEW
```

#### Updated Function - logTaskDeleted:
```typescript
export const logTaskDeleted = async (params: {
  event_id: string;
  user_id: string;
  task_id: string;
  task_title: string;
  milestone_title?: string;  // ✅ Added milestone context
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'task_deleted',
    entity_type: 'task',
    entity_id: params.task_id,
    details: {
      task_title: params.task_title,
      milestone_title: params.milestone_title,
    },
  });
};
```

#### New Function - logSectionCreated:
```typescript
export const logSectionCreated = async (params: {
  event_id: string;
  user_id: string;
  section_id: string;
  section_title: string;
  section_type: string;
}): Promise<{ success: boolean }> => {
  return logActivity({
    event_id: params.event_id,
    user_id: params.user_id,
    action: 'section_created',
    entity_type: 'section',
    entity_id: params.section_id,
    details: {
      section_title: params.section_title,
      section_type: params.section_type,
    },
  });
};
```

---

### 2. **EventDetailScreen.tsx** - Integration

#### Import Activity Service:
```typescript
import * as activityService from '../../services/activityService';
```

#### Updated handleDeleteTask:
```typescript
const handleDeleteTask = async (taskId: string) => {
  try {
    // ... confirmation dialog ...

    // ✅ Get task info BEFORE deleting (untuk activity log)
    const taskToDelete = tasks.find(t => t.id === taskId);
    if (!taskToDelete) {
      Alert.alert('Error', 'Task not found');
      return;
    }

    // ✅ Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert('Error', 'You must be logged in to delete tasks');
      return;
    }

    // ✅ Get milestone info if task is milestone task
    const { data: milestoneTask } = await supabase
      .from('task_items')
      .select('id, milestone_id, milestones(title)')
      .eq('id', taskId)
      .maybeSingle();

    let milestoneTitle: string | undefined;
    if (milestoneTask) {
      milestoneTitle = Array.isArray(milestoneTask.milestones) 
        ? milestoneTask.milestones[0]?.title 
        : (milestoneTask.milestones as any)?.title;
    }

    // ... delete task from database ...

    // ✅ Log activity AFTER successful delete
    await activityService.logTaskDeleted({
      event_id: eventId,
      user_id: user.id,
      task_id: taskId,
      task_title: taskToDelete.title,
      milestone_title: milestoneTitle,
    });

    await loadEventTasks();
    Alert.alert('Success', 'Task deleted successfully');
  } catch (error) {
    console.error('❌ [DELETE] Failed to delete task:', error);
    Alert.alert('Error', 'Failed to delete task');
  }
};
```

#### Updated handleAddSection:
```typescript
const handleAddSection = async (sectionData: CreateSectionData) => {
  try {
    // ✅ Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert('Error', 'You must be logged in to add sections');
      return;
    }

    const newSection = await SectionService.createSection(eventId, sectionData);
    setSections(prev => [...prev, newSection.section]);
    setShowAddSectionModal(false);

    // ✅ Log activity
    await activityService.logSectionCreated({
      event_id: eventId,
      user_id: user.id,
      section_id: newSection.section.id,
      section_title: newSection.section.title,
      section_type: newSection.section.type,
    });

    Alert.alert('Success', 'Section added successfully');
  } catch (error) {
    console.error('Failed to add section:', error);
    Alert.alert('Error', 'Failed to add section');
  }
};
```

---

### 3. **DashboardScreen.tsx** - Display Activity Logs

#### Added Cases for New Activity Types:
```typescript
switch (l.action) {
  case 'task_completed':
    activityDescription = 'telah menyelesaikan tugas';
    break;
  case 'task_created':
    activityDescription = 'telah membuat tugas baru';
    break;
  case 'task_updated':
    activityDescription = 'telah mengupdate tugas';
    break;
  case 'task_deleted':  // ✅ NEW
    activityDescription = 'telah menghapus tugas';
    break;
  case 'section_created':  // ✅ NEW
    activityDescription = 'telah menambahkan section baru';
    break;
  // ... other cases ...
}

// ✅ Added section_title in details handling
if (l.details?.task_title) {
  activityDescription += ` "${l.details.task_title}"`;
} else if (l.details?.section_title) {  // ✅ NEW
  activityDescription += ` "${l.details.section_title}"`;
} else if (l.details?.milestone_title) {
  activityDescription += ` "${l.details.milestone_title}"`;
}
```

---

## 🎯 Hasil Akhir

### Activity Logs yang Tercatat:

1. **Task Created** (sudah ada sebelumnya)
   - Format: "Kelvin telah membuat tugas baru 'Design Landing Page'"

2. **Task Deleted** (baru)
   - Format: "Kelvin telah menghapus tugas 'Old Design'"
   - Includes milestone context if task was in milestone

3. **Section Created** (baru)
   - Format: "Kelvin telah menambahkan section baru 'Project Timeline'"
   - Includes section type (milestone, timeline, documents, notes)

### Dashboard Activity Feed:
```
10:34 AM  Kelvin telah membuat tugas baru "Design UI"
14:26 AM  Ilham telah menghapus tugas "Old Task"
20:41 AM  Anindya telah menambahkan section baru "Documents"
21:32 AM  Santoso telah menyelesaikan tugas "Review Code"
```

---

## 🔒 Security & Best Practices

### ✅ User Authentication Check:
```typescript
const { data: { user } } = await supabase.auth.getUser();
if (!user) {
  Alert.alert('Error', 'You must be logged in');
  return;
}
```

### ✅ Get Data Before Delete:
Kita ambil task/section info **sebelum** delete untuk mencegah data loss di activity log.

### ✅ Error Handling:
Semua logging wrapped dalam try-catch dan tidak block main operation jika gagal.

### ✅ Context Preservation:
- Task deletion logs include milestone title jika task ada di milestone
- Section creation logs include section type

---

## 🧪 Testing Checklist

- [ ] Delete task (milestone task) → Check activity log shows task title + milestone
- [ ] Delete task (regular task) → Check activity log shows task title only
- [ ] Create milestone section → Check activity log shows section title
- [ ] Create timeline section → Check activity log shows section title
- [ ] Create documents section → Check activity log shows section title
- [ ] Create notes section → Check activity log shows section title
- [ ] Verify logs appear in Dashboard "Recent Activity"
- [ ] Verify timestamp displays correctly
- [ ] Verify user name displays correctly

---

## 📁 Files Modified

1. ✅ `services/activityService.ts` - Added types and logSectionCreated function
2. ✅ `screens/main/EventDetailScreen.tsx` - Added logging to handleDeleteTask and handleAddSection
3. ✅ `screens/main/DashboardScreen.tsx` - Added display formatting for new activity types

---

## 🚀 Next Steps (Optional)

Jika ingin extend lebih lanjut:

1. **Section Update/Delete Logging**:
   - Add `logSectionUpdated()`
   - Add `logSectionDeleted()`

2. **More Details in Logs**:
   - Add assigned user name in delete task logs
   - Add section item count in section logs

3. **Activity Filtering**:
   - Filter by activity type
   - Filter by user
   - Filter by date range

4. **Real-time Updates**:
   - Subscribe to activity_logs table changes
   - Auto-refresh dashboard when new activity

---

## 📝 Notes

- Activity logs disimpan di table `activity_logs` dengan RLS policies
- Logs bersifat **immutable** (tidak bisa diedit/delete via UI)
- Logs automatically sorted by `created_at DESC`
- Dashboard shows latest 20 activities (configurable via `getEventActivityLogs` limit parameter)
