# Fix: Chairman Cannot Edit Tasks - Permission Denied

## Problem Description

Tasks sudah muncul dengan benar (✅ 3 tasks detected), tetapi **Chairman tidak bisa mengedit task**. Tombol edit/delete tidak muncul meskipun user adalah Chairman yang membuat event.

### Console Logs (Before Fix)
```
LOG  📋 [SectionCard] User role: chair Has add task permission: true canAddTasks: true
LOG  📊 [SectionCard] Milestone "Video": { 
  filteredTasks: 3,  ← ✅ Tasks found
  totalTasksProvided: 3 
}
```

But no edit buttons visible in UI.

### Expected Behavior
- ✅ Chairman can **view** all tasks
- ✅ Chairman can **add** tasks
- ❌ Chairman **cannot edit/delete** tasks ← **BUG!**

**Should be:**
- ✅ Chairman can **edit/delete** tasks (same as owner)

---

## Root Cause Analysis

### Primary Cause: Missing 'chair' Role in Permission Check

**Problem in `canEditEvent()`** (eventService.ts, line 485-502):

```typescript
// ❌ BEFORE - Only allows 'owner' or 'admin'
return member && (member.role === 'owner' || member.role === 'admin');
```

**Why Chairman is excluded:**
1. User has role: **`chair`**
2. Permission check: `role === 'owner' || role === 'admin'` ❌
3. Result: `canEdit = false`
4. UI hides edit/delete buttons

### Secondary Issue: Double Condition in Task Tab

In `EventDetailScreen.tsx` (line 2090):
```typescript
{canEdit && eventMembers.find(m => m.user_id === user?.id)?.role !== 'staff' && (
  // Edit/Delete buttons
)}
```

**Logic:**
- `canEdit`: Must be `true` ✅ (will be fixed)
- AND `role !== 'staff'`: Chair passes ✅
- Result: Buttons should show after fix

---

## Understanding Role Hierarchy

### Roles in event_members:

| Role | Permissions | Can Edit Event | Can Edit Tasks | Can Add Tasks |
|------|-------------|----------------|----------------|---------------|
| **owner** | Full control | ✅ Yes | ✅ Yes | ✅ Yes |
| **chair** | Event chairman | ✅ Yes | ✅ Yes | ✅ Yes |
| **admin** | Event admin | ✅ Yes | ✅ Yes | ✅ Yes |
| **division_head** | Division leader | ❌ No | ✅ Yes | ✅ Yes |
| **member** | Regular member | ❌ No | ✅ Yes | ✅ Yes |
| **staff** | Limited access | ❌ No | ❌ No | ❌ No |

### Chairman Role
- **Created by:** Event creator (chairman of the committee)
- **Stored as:** `role = 'chair'` in `event_members` table
- **Should have:** Same permissions as `owner` and `admin`
- **Purpose:** Lead the event committee

---

## Solution Applied

### Fix: Include 'chair' in Permission Check

**File:** `committee-app/services/eventService.ts`

**Before:**
```typescript
export const canEditEvent = async (eventId: string): Promise<boolean> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return false;
    }

    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    // ❌ Missing 'chair' role
    return member && (member.role === 'owner' || member.role === 'admin');
  } catch (error) {
    console.error('canEditEvent error:', error);
    return false;
  }
};
```

**After:**
```typescript
export const canEditEvent = async (eventId: string): Promise<boolean> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.log('❌ [canEditEvent] User not authenticated');
      return false;
    }

    const { data: member } = await supabase
      .from('event_members')
      .select('role')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    // ✅ Include 'chair' role
    const canEdit = member && (
      member.role === 'owner' || 
      member.role === 'admin' || 
      member.role === 'chair'  // Chairman can also edit
    );

    console.log('🔐 [canEditEvent] User role:', member?.role, 'Can edit:', canEdit);
    
    return canEdit;
  } catch (error) {
    console.error('❌ [canEditEvent] Error:', error);
    return false;
  }
};
```

### Enhanced Logging in EventDetailScreen

Added permission logging in `loadEventData()`:

```typescript
const editPerm = await canEditEvent(currentEvent.id);
const ownerPerm = await isEventOwner(currentEvent.id);

console.log('🔐 [PERMISSIONS] Can edit event:', editPerm, 'Is owner:', ownerPerm);

setCanEdit(editPerm);
setIsOwner(ownerPerm);
```

---

## Changes Made

### 1. eventService.ts (Line 485-507)
- Added `chair` to permission check
- Added debug logging for role and permission
- Improved error logging

### 2. EventDetailScreen.tsx (Line 259-263)
- Added permission logging after checking
- Helps debug permission issues

---

## Testing Instructions

### Test 1: Chairman Can Edit Tasks
1. **Login** sebagai Chairman/event creator
2. **Open Event Details** → General Tab
3. **Check console:**
   ```
   🔐 [canEditEvent] User role: chair Can edit: true
   🔐 [PERMISSIONS] Can edit event: true Is owner: false
   ```
4. **Verify UI:**
   - ✅ "Edit Event" button visible (top right)
   - ✅ Can add milestones/tasks
   - ✅ Edit/delete icons on tasks visible

### Test 2: Chairman Can Edit in Task Tab
1. Stay in Event Details (from Test 1)
2. **Go to Task Tab**
3. **Expand milestone** with tasks
4. **Verify:**
   - ✅ Checkbox for task selection visible
   - ✅ Edit icon (pencil) on each task
   - ✅ Delete icon (trash) on each task
5. **Test Edit:**
   - Tap edit icon
   - Task detail modal should open
   - Can modify and save

### Test 3: Other Roles (Verification)

| Role | Login As | Expected canEdit | Expected Edit Buttons |
|------|----------|------------------|----------------------|
| owner | Event owner | `true` ✅ | Visible ✅ |
| chair | Chairman | `true` ✅ | Visible ✅ |
| admin | Event admin | `true` ✅ | Visible ✅ |
| division_head | Division head | `false` ❌ | Hidden ❌ |
| member | Regular member | `false` ❌ | Hidden ❌ |
| staff | Staff member | `false` ❌ | Hidden ❌ |

**Note:** division_head, member, and staff can still **add tasks** (different permission), but cannot **edit event settings**.

### Test 4: Negative Test (Staff)
1. **Logout** and login as **staff member**
2. Open same event
3. **Check console:**
   ```
   🔐 [canEditEvent] User role: staff Can edit: false
   🔐 [PERMISSIONS] Can edit event: false
   ```
4. **Verify UI:**
   - ❌ No "Edit Event" button
   - ❌ No edit/delete icons on tasks
   - ✅ Can still view tasks assigned to them

---

## Expected Behavior After Fix

### For Chairman (role='chair'):
```
✅ Can view all tasks
✅ Can add new tasks
✅ Can edit tasks
✅ Can delete tasks
✅ Can edit event details
✅ Has "Edit Event" button
✅ Edit/delete icons visible on tasks
```

### Console Logs:
```
🔐 [canEditEvent] User role: chair Can edit: true
🔐 [PERMISSIONS] Can edit event: true Is owner: false
```

---

## Why This Fix is Correct

### Business Logic:
1. **Chairman = Event Creator**
   - Person who creates the event
   - Leads the committee
   - Should have full control

2. **Equivalent Permissions:**
   - `owner`: Created event from system (legacy)
   - `chair`: Event chairman (current standard)
   - `admin`: Event administrator
   - All three should have **edit permissions**

3. **Database Schema:**
   ```sql
   role TEXT NOT NULL DEFAULT 'member'::text 
   CHECK (role = ANY (ARRAY[
     'owner'::text, 
     'admin'::text, 
     'member'::text, 
     'chair'::text,        -- ← Valid role
     'division_head'::text, 
     'staff'::text
   ]))
   ```

### Code Consistency:
- Task visibility already treats `chair` same as `owner`:
  ```typescript
  // In loadEventTasks()
  if (isStaff) {
    // Only staff is filtered
  } else {
    // owner, chair, admin, division_head, member - see all tasks
  }
  ```

- Edit permission should match this logic

---

## Impact Assessment

### User Impact:
- **High** - Affects all event chairmen
- **Critical** - Core functionality blocked

### Code Impact:
- **Low** - Single function change
- **Safe** - No database changes
- **Backward Compatible** - Doesn't break existing roles

### Security Impact:
- **Positive** - Aligns with business logic
- **Safe** - Still restricts staff appropriately
- **Auditable** - Logs permission checks

---

## Related Issues

- ✅ Fix Chairman Read as Staff (FIX_CHAIRMAN_READ_AS_STAFF.md)
- ✅ Fix Task Tab Initial Load (FIX_TASK_TAB_INITIAL_LOAD.md)
- ✅ Tasks showing correctly with fresh query
- ✅ Role detection working

---

## Prevention Guidelines

### For Future Permission Checks:

1. **Document Role Hierarchy**
   ```typescript
   // Roles with full edit access: owner, chair, admin
   // Roles with view/add access: division_head, member
   // Roles with limited access: staff
   ```

2. **Consistent Permission Logic**
   ```typescript
   // ✅ GOOD - Consistent
   const canEdit = ['owner', 'chair', 'admin'].includes(role);
   const canViewAll = !['staff'].includes(role);
   
   // ❌ BAD - Inconsistent
   const canEdit = role === 'owner' || role === 'admin'; // Missing chair!
   ```

3. **Use Constants**
   ```typescript
   const ROLES = {
     FULL_ACCESS: ['owner', 'chair', 'admin'],
     VIEW_ACCESS: ['division_head', 'member'],
     LIMITED: ['staff']
   };
   
   const canEdit = ROLES.FULL_ACCESS.includes(role);
   ```

4. **Test All Roles**
   - Create permission test matrix
   - Verify each role's permissions
   - Document in code comments

---

## Files Modified

1. ✅ `committee-app/services/eventService.ts`
   - Updated `canEditEvent()` function
   - Added 'chair' to permission check
   - Added debug logging

2. ✅ `committee-app/screens/main/EventDetailScreen.tsx`
   - Added permission logging in `loadEventData()`

---

## Notes

### Why 'chair' vs 'owner'?
- **'owner'** was original role (legacy)
- **'chair'** is event chairman (current standard)
- Both should have same permissions
- 'admin' is also equivalent

### Why not just use 'owner' for everyone?
- **Business terminology:** "Chairman" is more accurate for event committees
- **Clarity:** Distinguishes event creator from system owner
- **Flexibility:** Allows different admin levels in future

---

**Date Fixed:** December 5, 2025  
**Status:** ✅ Resolved  
**Priority:** High - Core Functionality  
**Impact:** Critical - Affects all event chairmen  
**Complexity:** Low - Single function fix
