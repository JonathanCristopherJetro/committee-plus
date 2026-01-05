# Fix Staff Edit Permissions for Tasks

## Problem
Staff members should be able to:
1. **View all tasks** in the event (see what the team is working on)
2. **Edit only tasks assigned to them** (can only modify their own work)

Previously, staff could only see tasks assigned to them (filtered at query level), which limited their visibility into team progress.

## Solution

### 1. Removed Query-Level Filtering
**File**: `screens/main/EventDetailScreen.tsx`
**Function**: `loadEventTasks()`

Removed the staff filter from the task query so all users can see all tasks:

```typescript
// OLD - Staff could only see assigned tasks
let tasksQuery = supabase
  .from('task_items')
  .select('*')
  .eq('event_id', eventId);

if (userRole === 'staff') {
  tasksQuery = tasksQuery.eq('assigned_user_id', user.id);
}

// NEW - All users see all tasks
const tasksQuery = supabase
  .from('task_items')
  .select('*')
  .eq('event_id', eventId);
```

### 2. Created Permission Helper Function
**File**: `screens/main/EventDetailScreen.tsx`
**Location**: Lines ~120-140

Added `canEditTask(task: any): boolean` helper function for granular task-level permissions:

```typescript
const canEditTask = (task: any): boolean => {
  if (!user) return false;
  
  const currentUserMember = eventMembers.find(m => m.user_id === user.id);
  const userRole = currentUserMember?.role || 'staff';
  
  // Chair, owner, admin can edit all tasks
  if (canEdit) return true;
  
  // Staff can only edit tasks assigned to them
  if (userRole === 'staff') {
    const isAssignedToUser = task.assigned_user_id === user.id;
    console.log('🔐 [canEditTask] Staff checking task:', task.title, 'Assigned to user:', isAssignedToUser);
    return isAssignedToUser;
  }
  
  // Division head and members can edit all tasks
  return true;
};
```

**Permission Logic**:
- **owner/chair/admin**: Can edit ALL tasks (uses `canEdit` flag)
- **division_head**: Can edit ALL tasks
- **member**: Can ONLY edit tasks where `task.assigned_user_id === user.id`
- **staff**: Can ONLY edit tasks where `task.assigned_user_id === user.id`

### 3. Applied Permission Check to UI Elements
**File**: `screens/main/EventDetailScreen.tsx`

#### Task Checkbox (Line ~1995)
```typescript
// OLD
{canEdit && eventMembers.find(m => m.user_id === user?.id)?.role !== 'staff' && (
  <TouchableOpacity onPress={() => handleToggleTaskSelection(task.id)}>
    <Ionicons name={selectedTasks.has(task.id) ? 'checkbox' : 'square-outline'} />
  </TouchableOpacity>
)}

// NEW
{canEditTask(task) && (
  <TouchableOpacity onPress={() => handleToggleTaskSelection(task.id)}>
    <Ionicons name={selectedTasks.has(task.id) ? 'checkbox' : 'square-outline'} />
  </TouchableOpacity>
)}
```

#### Edit/Delete Buttons (Line ~2110)
```typescript
// OLD
{canEdit && eventMembers.find(m => m.user_id === user?.id)?.role !== 'staff' && (
  <View style={styles.taskActions}>
    <TouchableOpacity onPress={() => handleEditTask(task)}>
      <Ionicons name="create-outline" />
    </TouchableOpacity>
    <TouchableOpacity onPress={() => handleDeleteTask(task.id)}>
      <Ionicons name="trash-outline" />
    </TouchableOpacity>
  </View>
)}

// NEW
{canEditTask(task) && (
  <View style={styles.taskActions}>
    <TouchableOpacity onPress={() => handleEditTask(task)}>
      <Ionicons name="create-outline" />
    </TouchableOpacity>
    <TouchableOpacity onPress={() => handleDeleteTask(task.id)}>
      <Ionicons name="trash-outline" />
    </TouchableOpacity>
  </View>
)}
```

## Key Changes Summary

| Component | Old Behavior | New Behavior |
|-----------|-------------|--------------|
| **Task Visibility** | Staff see only assigned tasks | **All users see all tasks** |
| **Edit Checkbox** | Hidden for all staff | **Shown only for assigned tasks (member/staff)** |
| **Edit Button** | Hidden for all staff | **Shown only for assigned tasks (member/staff)** |
| **Delete Button** | Hidden for all staff | **Shown only for assigned tasks (member/staff)** |
| **Add Task Button** | Hidden for staff only | **Hidden for member AND staff** |

## Benefits

### 1. Better Team Visibility
Staff members can now see what other team members are working on, improving collaboration and coordination.

### 2. Granular Permissions
Permission logic moved from data layer (query filter) to presentation layer (UI conditionals), allowing:
- Read access to all tasks
- Write access only to assigned tasks

### 3. Consistent User Experience
Same task list for all users, with edit controls appearing/disappearing based on assignment.

### 4. Clear Permission Hierarchy
```
owner/chair/admin (canEdit=true)
  └── Can edit ALL tasks
  
division_head
  └── Can edit ALL tasks
  └── Can add new tasks
  
member/staff
  └── Can edit ONLY assigned tasks (task.assigned_user_id === user.id)
  └── Cannot add new tasks
```

## Testing Checklist

- [ ] Login as **staff** with assigned tasks
  - [ ] Verify all tasks visible in Task Tab
  - [ ] Verify checkbox appears ONLY on assigned tasks
  - [ ] Verify edit/delete buttons appear ONLY on assigned tasks
  - [ ] Verify can successfully edit/delete assigned tasks
  - [ ] Verify cannot edit/delete non-assigned tasks (no buttons)

- [ ] Login as **chairman**
  - [ ] Verify all tasks visible
  - [ ] Verify checkbox appears on ALL tasks
  - [ ] Verify edit/delete buttons appear on ALL tasks
  - [ ] Verify can edit/delete any task

- [ ] Login as **division head**
  - [ ] Verify all tasks visible
  - [ ] Verify checkbox appears on ALL tasks
  - [ ] Verify edit/delete buttons appear on ALL tasks

## Related Files
- `screens/main/EventDetailScreen.tsx` - Main implementation
- `services/eventService.ts` - Event permission checks
- `database/task_items` - Task assignment tracking

## Date
2025-01-XX

## Related Issues
- Task visibility: Tasks not appearing on initial load
- VirtualizedList warning: Nested FlatList components
- Chairman permissions: Role detection and edit access
- Staff permissions: View all tasks, edit only assigned ones
