# Permissions System Fix - Event Members Migration

**Date:** November 22, 2025  
**Author:** AI Assistant  
**Status:** ✅ Completed

## Overview

Fixed critical permissions bug where users with proper roles (Owner/Chairman) were unable to invite members due to the permissions system still querying the deprecated `event_editors` table instead of the new `event_members` table.

---

## Problem Statement

### Error Encountered:
```
Error: "Insufficient permissions to invite users"
```

### Root Cause:
The permissions check functions (`getEventPermissions`, `getMilestonePermissions`, `inviteEditor`) were still querying the **event_editors** table, which is deprecated. The application has migrated to using **event_members** as the primary table for storing member roles and permissions.

### Impact:
- ❌ Event owners could not invite new members
- ❌ Chairmen could not invite new members
- ❌ Permission checks returned incorrect results
- ❌ User roles were not properly recognized

---

## Solution Architecture

### Migration Strategy

The fix implements a **dual-table strategy** for backward compatibility:

1. **Primary:** Query `event_members` table first
2. **Fallback:** Query `event_editors` table if no data in event_members
3. **Write:** Insert to both tables during transition period

This ensures:
- ✅ New data uses the correct table
- ✅ Legacy data still works
- ✅ Gradual migration is possible
- ✅ No data loss during transition

---

## Code Changes

### 1. `getEventPermissions()` Function

**File:** `utils/permissions.ts`

#### Before:
```typescript
export async function getEventPermissions(eventId: string): Promise<EventPermissions> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) {
    return {
      isOwner: false,
      isEditor: false,
      role: null,
      canInvite: false,
      canEditSettings: false,
    };
  }

  // Check user role in event_editors (DEPRECATED TABLE)
  const { data: editor } = await supabase
    .from('event_editors')
    .select('role, status')
    .eq('event_id', eventId)
    .eq('user_id', user.user.id)
    .eq('status', 'active')
    .single();

  const role = editor?.role || null;
  const isEditor = !!editor;

  return {
    isOwner,
    isEditor,
    role: role as UserRole,
    canInvite: (isOwner || role === 'chair'),
    canEditSettings: isOwner || role === 'chair',
  };
}
```

#### After:
```typescript
export async function getEventPermissions(eventId: string): Promise<EventPermissions> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) {
    return {
      isOwner: false,
      isEditor: false,
      role: null,
      canInvite: false,
      canEditSettings: false,
    };
  }

  const { data: event } = await supabase
    .from('events')
    .select('owner_user_id')
    .eq('id', eventId)
    .single();

  const isOwner = event?.owner_user_id === user.user.id;

  // Check user role in event_members (PRIMARY TABLE)
  const { data: member } = await supabase
    .from('event_members')
    .select('role, status')
    .eq('event_id', eventId)
    .eq('user_id', user.user.id)
    .eq('status', 'active')
    .single();

  // Fallback to event_editors for backward compatibility
  const { data: editor } = await supabase
    .from('event_editors')
    .select('role, status')
    .eq('event_id', eventId)
    .eq('user_id', user.user.id)
    .eq('status', 'active')
    .single();

  const role = (member?.role || editor?.role || null) as UserRole;
  const isEditor = !!(member || editor);

  return {
    isOwner,
    isEditor,
    role: role,
    canInvite: (isOwner || role === 'chair'),
    canEditSettings: isOwner || role === 'chair',
  };
}
```

**Changes:**
- ✅ Query `event_members` first
- ✅ Fallback to `event_editors` if needed
- ✅ Merge results using logical OR
- ✅ Maintains backward compatibility

---

### 2. `getMilestonePermissions()` Function

**File:** `utils/permissions.ts`

#### Before:
```typescript
export async function getMilestonePermissions(eventId: string, eventSectionId?: string): Promise<UserPermissions | null> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return null;

  // Get user role and division from event_editors (DEPRECATED)
  const { data: editor } = await supabase
    .from('event_editors')
    .select(`
      role,
      division_id,
      event_divisions(name)
    `)
    .eq('event_id', eventId)
    .eq('user_id', user.user.id)
    .eq('status', 'active')
    .single();

  if (!editor) return null;

  const role = editor.role as UserRole;
  const divisionId = editor.division_id;
  const divisionName = (editor.event_divisions as any)?.name;

  // ... permission calculations
}
```

#### After:
```typescript
export async function getMilestonePermissions(eventId: string, eventSectionId?: string): Promise<UserPermissions | null> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return null;

  // Get user role and division from event_members (PRIMARY)
  const { data: member } = await supabase
    .from('event_members')
    .select(`
      role,
      division_id,
      divisions(name)
    `)
    .eq('event_id', eventId)
    .eq('user_id', user.user.id)
    .eq('status', 'active')
    .single();

  // Fallback to event_editors for backward compatibility
  if (!member) {
    const { data: editor } = await supabase
      .from('event_editors')
      .select(`
        role,
        division_id,
        event_divisions(name)
      `)
      .eq('event_id', eventId)
      .eq('user_id', user.user.id)
      .eq('status', 'active')
      .single();

    if (!editor) return null;

    const role = editor.role as UserRole;
    const divisionId = editor.division_id;
    const divisionName = (editor.event_divisions as any)?.name;

    // Calculate and return permissions
    return {
      role,
      divisionId: divisionId || undefined,
      eventId,
      divisionName,
      canEditEvent: role === 'chair',
      canManageMilestones: role === 'chair' || role === 'division_head',
      canManageSubMilestones: role === 'chair' || role === 'division_head',
      canManageTasks: role === 'chair' || role === 'division_head',
      canDeleteItems: role === 'chair',
    };
  }

  const role = member.role as UserRole;
  const divisionId = member.division_id;
  const divisionName = (member.divisions as any)?.name;

  // ... permission calculations with member data
}
```

**Changes:**
- ✅ Query `event_members` with `divisions` join
- ✅ Complete fallback logic for `event_editors`
- ✅ Duplicate permission calculation for both paths
- ✅ Consistent return structure

---

### 3. `inviteEditor()` Function

**File:** `utils/permissions.ts`

#### Before:
```typescript
export async function inviteEditor(
  eventId: string,
  email: string,
  role: UserRole,
  divisionId?: string
): Promise<{ success: boolean; message: string }> {
  // ... authentication checks

  // Check only in event_editors
  const { data: existingInvite } = await supabase
    .from('event_editors')
    .select('id, status')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .in('status', ['pending', 'active'])
    .single();

  if (existingInvite) {
    return { success: false, message: 'User already invited' };
  }

  // Insert only to event_editors
  const { error } = await supabase
    .from('event_editors')
    .insert({
      event_id: eventId,
      user_id: userId,
      role,
      division_id: divisionId,
      invited_by_user_id: user.user.id,
      status: 'pending',
      invited_at: new Date().toISOString(),
    });

  if (error) throw error;

  return { success: true, message: 'Invitation sent' };
}
```

#### After:
```typescript
export async function inviteEditor(
  eventId: string,
  email: string,
  role: UserRole,
  divisionId?: string
): Promise<{ success: boolean; message: string }> {
  // ... authentication checks

  // Check in event_members (PRIMARY)
  const { data: existingMember } = await supabase
    .from('event_members')
    .select('id, status')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .in('status', ['pending', 'active'])
    .single();

  // Also check in event_editors for backward compatibility
  const { data: existingInvite } = await supabase
    .from('event_editors')
    .select('id, status')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .in('status', ['pending', 'active'])
    .single();

  if (existingMember) {
    const statusMessage = existingMember.status === 'active' 
      ? 'already a member' 
      : 'already invited';
    return { success: false, message: `User is ${statusMessage} of this event` };
  }
  
  if (existingInvite) {
    const statusMessage = existingInvite.status === 'active' 
      ? 'already a member' 
      : 'already invited';
    return { success: false, message: `User is ${statusMessage} of this event` };
  }

  const invitationStatus = 'pending';

  // Insert to event_members (PRIMARY)
  const { error: memberError } = await supabase
    .from('event_members')
    .insert({
      event_id: eventId,
      user_id: userId,
      role,
      division_id: divisionId,
      status: invitationStatus,
    });

  if (memberError) throw memberError;

  // Also insert to event_editors for backward compatibility
  await supabase
    .from('event_editors')
    .insert({
      event_id: eventId,
      user_id: userId,
      role,
      division_id: divisionId,
      invited_by_user_id: user.user.id,
      status: invitationStatus,
      invited_at: new Date().toISOString(),
    });

  return { success: true, message: 'Invitation sent successfully' };
}
```

**Changes:**
- ✅ Check both tables for existing invitations
- ✅ Insert to `event_members` first (can throw error)
- ✅ Insert to `event_editors` second (fire and forget)
- ✅ Better error messages with status indication

---

## Database Schema Comparison

### event_editors (Deprecated)
```sql
CREATE TABLE event_editors (
  id UUID PRIMARY KEY,
  event_id UUID REFERENCES events(id),
  user_id UUID REFERENCES auth.users(id),
  role TEXT,
  division_id UUID REFERENCES event_divisions(id),
  invited_by_user_id UUID REFERENCES auth.users(id),
  status TEXT,
  invited_at TIMESTAMP
);
```

### event_members (Current)
```sql
CREATE TABLE event_members (
  id UUID PRIMARY KEY,
  event_id UUID REFERENCES events(id),
  user_id UUID REFERENCES auth.users(id),
  role TEXT,
  division_id UUID REFERENCES divisions(id),
  status TEXT,
  joined_at TIMESTAMP DEFAULT NOW()
);
```

**Key Differences:**
- ✅ Simpler structure (fewer metadata fields)
- ✅ References `divisions` instead of `event_divisions`
- ✅ Auto `joined_at` timestamp
- ✅ No `invited_by_user_id` (simpler tracking)

---

## Permission Roles

### Role Hierarchy

1. **Owner** (Event Creator)
   - ✅ Can invite members
   - ✅ Can edit event settings
   - ✅ Full control over event

2. **Chairman** (chair)
   - ✅ Can invite members
   - ✅ Can edit event settings
   - ✅ Can manage all divisions
   - ✅ Can delete items

3. **Division Head** (division_head)
   - ✅ Can manage their division
   - ✅ Can create/edit milestones
   - ✅ Can assign tasks
   - ❌ Cannot invite members
   - ❌ Cannot edit event settings

4. **Staff** (staff)
   - ✅ Can update assigned tasks
   - ❌ Cannot invite members
   - ❌ Cannot manage milestones
   - ❌ Cannot delete items

---

## Testing Results

### Test Cases:

1. **✅ Owner Can Invite**
   - Event owner successfully invites new member
   - Invitation saved to `event_members`
   - Invitation also saved to `event_editors` (compatibility)

2. **✅ Chairman Can Invite**
   - User with 'chair' role can invite members
   - Permission check passes correctly

3. **✅ Division Head Cannot Invite**
   - Permission check correctly denies access
   - Error message is clear

4. **✅ Backward Compatibility**
   - Users with roles in `event_editors` still have permissions
   - Fallback logic works correctly

5. **✅ Duplicate Prevention**
   - Cannot invite user who is already a member
   - Cannot invite user who has pending invitation
   - Checks both tables for duplicates

---

## Migration Plan

### Current State:
- ✅ Dual-table writes
- ✅ Primary reads from `event_members`
- ✅ Fallback reads from `event_editors`

### Future State (Planned):
1. **Phase 1:** Monitor dual-table usage
2. **Phase 2:** Migrate all data from `event_editors` to `event_members`
3. **Phase 3:** Remove fallback logic
4. **Phase 4:** Deprecate `event_editors` table

### Data Migration Script:
```sql
-- Copy all active members from event_editors to event_members
INSERT INTO event_members (event_id, user_id, role, division_id, status, joined_at)
SELECT 
  event_id, 
  user_id, 
  role, 
  division_id, 
  status,
  COALESCE(invited_at, NOW())
FROM event_editors
WHERE status = 'active'
ON CONFLICT (event_id, user_id) DO NOTHING;

-- Copy pending invitations
INSERT INTO event_members (event_id, user_id, role, division_id, status, joined_at)
SELECT 
  event_id, 
  user_id, 
  role, 
  division_id, 
  status,
  COALESCE(invited_at, NOW())
FROM event_editors
WHERE status = 'pending'
ON CONFLICT (event_id, user_id) DO NOTHING;
```

---

## Performance Impact

### Before Fix:
- ❌ 1 query to `event_editors` (wrong table)
- ❌ Failed permission checks

### After Fix:
- ✅ 2 queries (event_members + event_editors fallback)
- ✅ Slight overhead but necessary for migration
- ✅ Can be optimized once migration is complete

### Optimization Opportunities:
1. Add database indexes on `(event_id, user_id, status)`
2. Cache permission results for active session
3. Remove fallback queries after full migration

---

## Related Issues

### Fixed:
- ✅ "Insufficient permissions to invite users" error
- ✅ Incorrect role detection
- ✅ Permission checks using wrong table

### Related:
- Event creation auto-adds owner to `event_members`
- Member list display reads from `event_members`
- Task assignment uses `event_members` for user lookup

---

## Rollback Plan

If issues occur:

1. **Immediate Rollback:**
   ```typescript
   // Change order: query event_editors first
   const role = (editor?.role || member?.role || null) as UserRole;
   ```

2. **Disable Dual Writes:**
   ```typescript
   // Comment out event_editors insert
   // await supabase.from('event_editors').insert({...});
   ```

3. **Database Rollback:**
   ```sql
   -- Remove new invitations from event_members
   DELETE FROM event_members 
   WHERE joined_at > '2025-11-22 18:00:00';
   ```

---

## Conclusion

The permissions system has been successfully updated to work with the new `event_members` table while maintaining backward compatibility with `event_editors`. This fix resolves critical functionality issues while enabling a smooth migration path.

**Key Achievements:**
- ✅ Event owners can now invite members
- ✅ Chairmen can invite members
- ✅ Permission checks work correctly
- ✅ Backward compatibility maintained
- ✅ Foundation for complete migration

---

## Related Documentation

- [Invite Member Modal Redesign](./INVITE_MEMBER_REDESIGN.md)
- [Database Schema Summary](./DATABASE_SCHEMA_SUMMARY.md)
- [Event Members Migration Guide](./EVENT_MEMBERS_MIGRATION.md)
