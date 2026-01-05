# Fix Member/Staff Cannot Delete Tasks (Security Issue)

## Problem
Member and Staff roles could select and delete tasks using checkboxes, creating a **security risk**:
- Member/Staff could delete tasks assigned to others
- Member/Staff could bulk delete tasks without proper authorization
- No audit trail for who deleted what

This is a critical security issue because:
1. **Data Loss Risk**: Important tasks could be deleted accidentally or maliciously
2. **Accountability**: Lower-level roles shouldn't have delete permissions
3. **Team Coordination**: Deleting others' tasks disrupts team workflow

## Solution

### 1. Created New Permission Helper Function
**File**: `screens/main/EventDetailScreen.tsx`

Added `canDeleteTask(task: any): boolean` function:

```typescript
const canDeleteTask = (task: any): boolean => {
  if (!user) {
    console.log('🔐 [canDeleteTask] No user logged in');
    return false;
  }
  
  const currentUserMember = eventMembers.find(m => m.user_id === user.id);
  const userRole = currentUserMember?.role || 'staff';
  
  console.log('🔐 [canDeleteTask] Checking task:', {
    taskTitle: task.title,
    userRole: userRole,
    canEdit: canEdit
  });
  
  // Only Owner, Chair, Admin, Division Head can delete tasks
  // Member and Staff CANNOT delete tasks (security risk)
  if (canEdit || userRole === 'division_head') {
    console.log('🔐 [canDeleteTask] User can delete (high-level role)');
    return true;
  }
  
  console.log('🔐 [canDeleteTask] Member/Staff cannot delete tasks');
  return false;
};
```

**Permission Logic**:
- **owner/chair/admin/division_head**: Can delete ANY task
- **member/staff**: **CANNOT** delete tasks (for security)

### 2. Separated Edit and Delete Permissions

#### Before (Security Issue):
```typescript
{canEditTask(task) && (
  <View style={styles.taskActions}>
    <TouchableOpacity onPress={() => handleEditTask(task)}>
      <Ionicons name="create-outline" />
    </TouchableOpacity>
    <TouchableOpacity onPress={() => handleDeleteTask(task.id)}>
      <Ionicons name="trash-outline" />  {/* ❌ Member/Staff could delete! */}
    </TouchableOpacity>
  </View>
)}
```

#### After (Secure):
```typescript
<View style={styles.taskActions}>
  {canEditTask(task) && (
    <TouchableOpacity onPress={() => handleEditTask(task)}>
      <Ionicons name="create-outline" />  {/* ✅ Member/Staff can edit status */}
    </TouchableOpacity>
  )}
  {canDeleteTask(task) && (
    <TouchableOpacity onPress={() => handleDeleteTask(task.id)}>
      <Ionicons name="trash-outline" />  {/* ✅ Only high-level roles */}
    </TouchableOpacity>
  )}
</View>
```

### 3. Updated Checkbox Selection Logic

#### Before:
```typescript
{canEditTask(task) && (
  <TouchableOpacity onPress={() => handleToggleTaskSelection(task.id)}>
    <Ionicons name={selectedTasks.has(task.id) ? 'checkbox' : 'square-outline'} />
  </TouchableOpacity>
)}
```

#### After:
```typescript
{canDeleteTask(task) && (  // Changed from canEditTask to canDeleteTask
  <TouchableOpacity onPress={() => handleToggleTaskSelection(task.id)}>
    <Ionicons name={selectedTasks.has(task.id) ? 'checkbox' : 'square-outline'} />
  </TouchableOpacity>
)}
```

## Permission Matrix (Updated)

| Action | Owner/Chair/Admin | Division Head | Member (Assigned) | Member (Not Assigned) | Staff (Assigned) | Staff (Not Assigned) |
|--------|-------------------|---------------|-------------------|------------------------|------------------|----------------------|
| **View task** | ✅ All | ✅ All | ✅ All | ✅ All | ✅ All | ✅ All |
| **Edit status** | ✅ All | ✅ All | ✅ | ❌ | ✅ | ❌ |
| **Edit details** | ✅ All | ✅ All | ❌ | ❌ | ❌ | ❌ |
| **Select checkbox** | ✅ All | ✅ All | ❌ | ❌ | ❌ | ❌ |
| **Delete task** | ✅ All | ✅ All | ❌ | ❌ | ❌ | ❌ |
| **Bulk delete** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |

## UI Changes

### For Member/Staff (Before - Security Risk):
```
┌─────────────────────────────────────┐
│ Video Milestone                     │
│ ✓ 3 tasks selected                  │  ← ❌ Could select
│ [Select All] [Delete]               │  ← ❌ Could bulk delete
├─────────────────────────────────────┤
│ ☑️ Opening          [Edit] [Delete] │  ← ❌ Checkbox visible
│ ☑️ Before Movie     [Edit] [Delete] │  ← ❌ Delete button visible
│ ☑️ Prepare After    [Edit] [Delete] │  ← ❌ Security risk!
└─────────────────────────────────────┘
```

### For Member/Staff (After - Secure):
```
┌─────────────────────────────────────┐
│ Video Milestone                     │
│ (No selection bar)                  │  ← ✅ Cannot select
├─────────────────────────────────────┤
│   Opening                    [Edit] │  ← ✅ No checkbox
│   Before Movie               [Edit] │  ← ✅ No delete button
│   Prepare After                     │  ← ✅ Not assigned - no edit
└─────────────────────────────────────┘
```

### For Division Head / Higher Roles (Unchanged):
```
┌─────────────────────────────────────┐
│ Video Milestone                     │
│ ✓ 3 tasks selected                  │  ← ✅ Can select
│ [Select All] [Delete]               │  ← ✅ Can bulk delete
├─────────────────────────────────────┤
│ ☑️ Opening          [Edit] [Delete] │  ← ✅ Full control
│ ☑️ Before Movie     [Edit] [Delete] │  ← ✅ Full control
│ ☑️ Prepare After    [Edit] [Delete] │  ← ✅ Full control
└─────────────────────────────────────┘
```

## Security Benefits

### 1. Prevents Unauthorized Deletion
```
Before: Member/Staff → Select all tasks → Delete → Team chaos ❌
After:  Member/Staff → No checkboxes → Cannot delete → Secure ✅
```

### 2. Clear Role Separation
```
High-level roles (owner/chair/admin/division_head):
  ├── Manage team structure
  ├── Delete tasks
  └── Full control
  
Low-level roles (member/staff):
  ├── Update their own task progress
  ├── View team tasks
  └── NO deletion rights
```

### 3. Audit Trail Integrity
- Only authorized roles can delete tasks
- Easier to track who deleted what
- Reduces accidental data loss

### 4. Team Coordination
- Tasks remain stable (no accidental deletions)
- Clear accountability
- Better project management

## Key Changes Summary

| Component | Before | After | Reason |
|-----------|--------|-------|--------|
| **Checkbox** | `canEditTask(task)` | `canDeleteTask(task)` | Only roles that can delete should select |
| **Delete Button** | Inside `canEditTask()` | Inside `canDeleteTask()` | Separate edit vs delete permissions |
| **Edit Button** | Bundled with delete | Separate `canEditTask()` | Member/Staff can edit status only |
| **Selection Mode** | Member/Staff could select | Only high-level roles | Prevent bulk delete abuse |

## Testing Checklist

- [ ] Login as **member** (Jenci Bawa)
  - [ ] Open Task Tab
  - [ ] Verify NO checkboxes visible on any task
  - [ ] Verify NO delete buttons visible on any task
  - [ ] Verify edit button visible ONLY on assigned tasks
  - [ ] Verify cannot enter selection mode
  - [ ] Verify can click edit to change status

- [ ] Login as **staff** with assigned tasks
  - [ ] Verify NO checkboxes visible
  - [ ] Verify NO delete buttons visible
  - [ ] Verify edit button only on assigned tasks
  - [ ] Verify can change status via edit modal

- [ ] Login as **division_head**
  - [ ] Verify checkboxes visible on ALL tasks
  - [ ] Verify delete buttons visible on ALL tasks
  - [ ] Verify can select multiple tasks
  - [ ] Verify can bulk delete tasks
  - [ ] Verify selection mode works correctly

- [ ] Login as **chairman**
  - [ ] Verify full control (checkboxes, edit, delete)
  - [ ] Verify bulk operations work

## Related Files
- `screens/main/EventDetailScreen.tsx` - Added canDeleteTask() helper, updated UI conditionals
- `FIX_STAFF_EDIT_PERMISSIONS.md` - Initial permission structure
- `FIX_MEMBER_STAFF_STATUS_EDIT.md` - Status-only edit for member/staff

## Date
2025-12-05

## Security Impact
**HIGH** - Prevents unauthorized task deletion by lower-level roles, protecting team data integrity.
