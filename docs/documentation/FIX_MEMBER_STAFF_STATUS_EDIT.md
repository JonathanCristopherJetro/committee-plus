# Fix Member/Staff Can Only Edit Status (Not Full Task Details)

## Problem
Member and Staff roles should have limited editing capabilities:
- ✅ **Can change task status** (pending → in_progress → completed) for assigned tasks
- ❌ **Cannot edit task details** (title, description, priority, due date, assignee)

Previously, member/staff could either:
1. Edit everything (if they had edit permission)
2. Edit nothing (if permission was blocked)

## Solution

### 1. Updated Permission Logic in TaskDetailModal
**File**: `components/specific/TaskDetailModal.tsx`

#### A. Enhanced `canChangeStatus()` Function
```typescript
const canChangeStatus = () => {
  if (!currentUser) return false;

  // Owner, Chair, Admin, Division Head can update any task status
  if (['owner', 'chair', 'admin', 'division_head'].includes(currentUser.role || '')) {
    return true;
  }

  // Member and Staff can only update tasks assigned to them
  if (currentUser.role === 'member' || currentUser.role === 'staff') {
    return currentUser.id === task.assigned_user_id;
  }

  return false;
};
```

**Logic**:
- **owner/chair/admin/division_head**: Can change status of ANY task
- **member/staff**: Can ONLY change status of tasks assigned to them

#### B. Updated `canEditTask()` Function
```typescript
const canEditTask = () => {
  // Only higher roles can edit task details (not member/staff)
  const canEdit = ['owner', 'chair', 'admin', 'division_head'].includes(currentUser?.role || '');
  console.log('🔐 [PERMISSIONS] Can edit task details:', canEdit, 'Role:', currentUser?.role);
  return canEdit;
};
```

**Logic**:
- **owner/chair/admin/division_head**: Can edit task details (title, description, priority, etc.)
- **member/staff**: **CANNOT** edit task details

#### C. Updated Interface Type
```typescript
interface TaskDetailModalProps {
  // ... other props
  userRole?: 'owner' | 'chair' | 'admin' | 'division_head' | 'member' | 'staff'; // Added 'member'
  userId?: string;
}
```

### 2. Permission Matrix

| Role | View Task Details | Change Status (Assigned) | Change Status (Any) | Edit Task Details |
|------|-------------------|--------------------------|---------------------|-------------------|
| **Owner** | ✅ All tasks | ✅ | ✅ | ✅ |
| **Chairman** | ✅ All tasks | ✅ | ✅ | ✅ |
| **Admin** | ✅ All tasks | ✅ | ✅ | ✅ |
| **Division Head** | ✅ All tasks | ✅ | ✅ | ✅ |
| **Member** | ✅ All tasks | ✅ | ❌ | ❌ |
| **Staff** | ✅ All tasks | ✅ | ❌ | ❌ |

### 3. UI Behavior in TaskDetailModal

#### For Member/Staff (Assigned Task):
```
┌─────────────────────────────────────┐
│ Task Details                    [X] │
├─────────────────────────────────────┤
│ Opening                             │ ← Read-only title
│ Pending | Medium                    │ ← Read-only badges
├─────────────────────────────────────┤
│ MILESTONE: Video                    │ ← Read-only
│ ASSIGNED TO: Jenci Bawa             │ ← Read-only
│ DUE DATE: Dec 5, 2025               │ ← Read-only
├─────────────────────────────────────┤
│ Change Status                       │ ← Editable!
│ ┌────────┐ ┌────────┐ ┌────────┐  │
│ │Pending │ │Progress│ │Done    │  │ ← Clickable buttons
│ └────────┘ └────────┘ └────────┘  │
└─────────────────────────────────────┘
```

#### For Member/Staff (Not Assigned):
```
┌─────────────────────────────────────┐
│ Task Details                    [X] │
├─────────────────────────────────────┤
│ Prepare After Movie                 │ ← Read-only
│ Pending | Medium                    │ ← Read-only
├─────────────────────────────────────┤
│ MILESTONE: Video                    │ ← Read-only
│ ASSIGNED TO: Money Gas              │ ← Read-only (not you!)
│ DUE DATE: Dec 5, 2025               │ ← Read-only
├─────────────────────────────────────┤
│ (No Change Status section)          │ ← Section hidden!
└─────────────────────────────────────┘
```

#### For Division Head / Higher Roles:
```
┌─────────────────────────────────────┐
│ Task Details                    [X] │
├─────────────────────────────────────┤
│ Opening                      [Edit] │ ← Can edit title
│ Pending | Medium                    │ ← Can edit priority
├─────────────────────────────────────┤
│ MILESTONE: Video            [Change]│ ← Can change milestone
│ ASSIGNED TO: Jenci Bawa     [Change]│ ← Can reassign
│ DUE DATE: Dec 5, 2025       [Change]│ ← Can change date
├─────────────────────────────────────┤
│ Change Status                       │ ← Can change any task
│ ┌────────┐ ┌────────┐ ┌────────┐  │
│ │Pending │ │Progress│ │Done    │  │
│ └────────┘ └────────┘ └────────┘  │
└─────────────────────────────────────┘
```

### 4. Key Changes Summary

| Component | Before | After |
|-----------|--------|-------|
| **canChangeStatus()** | Only checked owner/chair | Now includes member/staff for assigned tasks |
| **canEditTask()** | Included division_head | Now **excludes member/staff** |
| **Status buttons** | All or nothing | **Shown for member/staff ONLY on assigned tasks** |
| **Edit fields** | Visible for all | **Hidden for member/staff** |
| **Permission note** | Only for staff | **Now for member AND staff** |

### 5. Benefits

#### Granular Task Permission Control
- Higher roles: Full control over all tasks
- Division heads: Full control (manage their division)
- Members/Staff: Can track their own progress but not modify task structure

#### Clear Separation of Concerns
```
Task Structure (title, description, priority, due date, assignee)
  └── Managed by: owner/chair/admin/division_head
  
Task Progress (status changes)
  └── Managed by: Anyone assigned to the task
```

#### Better User Experience
- **Member/Staff**:
  - Can see all tasks (team visibility)
  - Can update their own task progress
  - Cannot accidentally modify task details they shouldn't touch

- **Division Head**:
  - Full control to manage division tasks
  - Can edit any task detail
  - Can reassign tasks as needed

## Testing Checklist

- [ ] Login as **member** (Jenci Bawa)
  - [ ] Open task assigned to self (e.g., "Opening")
    - [ ] Verify task details are read-only (no edit buttons)
    - [ ] Verify "Change Status" section is visible
    - [ ] Verify can change status (Pending → In Progress → Done)
  - [ ] Open task assigned to others (e.g., "Prepare After Movie")
    - [ ] Verify task details are read-only
    - [ ] Verify "Change Status" section is **hidden**

- [ ] Login as **staff** with assigned tasks
  - [ ] Open task assigned to self
    - [ ] Verify "Change Status" section visible
    - [ ] Verify can change status
  - [ ] Open task assigned to others
    - [ ] Verify "Change Status" section hidden

- [ ] Login as **division_head**
  - [ ] Open any task
    - [ ] Verify all fields are editable
    - [ ] Verify "Change Status" section visible for all tasks
    - [ ] Verify can edit title, description, priority, assignee, due date

## Related Files
- `components/specific/TaskDetailModal.tsx` - Main modal with permission logic
- `screens/main/EventDetailScreen.tsx` - Passes userId and userRole to modal
- `services/milestoneService.ts` - Task status update with logging

## Date
2025-12-05

## Related Issues
- FIX_STAFF_EDIT_PERMISSIONS.md - Initial permission fix
- Member/Staff should only edit status, not full task details
