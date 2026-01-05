# Owner Role Support - Quick Fix

**Date:** November 22, 2025  
**Issue:** "Insufficient permissions to invite users" still occurring after initial fix

## Root Cause

The `UserRole` type and permission checks didn't include the `'owner'` role, which is assigned to event creators. The system was checking for `role === 'chair'` but event creators have `role === 'owner'`.

## Fix Applied

### 1. Updated UserRole Type
```typescript
// BEFORE
export type UserRole = 'chair' | 'division_head' | 'staff';

// AFTER
export type UserRole = 'owner' | 'chair' | 'division_head' | 'staff';
```

### 2. Updated Permission Checks

#### getEventPermissions()
```typescript
// BEFORE
canInvite: (isOwner || role === 'chair'),
canEditSettings: isOwner || role === 'chair',

// AFTER
canInvite: (isOwner || role === 'chair' || role === 'owner'),
canEditSettings: isOwner || role === 'chair' || role === 'owner',
```

#### getMilestonePermissions()
```typescript
// BEFORE
canEditEvent: role === 'chair',
canManageMilestones: role === 'chair' || role === 'division_head',
canDeleteItems: role === 'chair',

// AFTER
canEditEvent: role === 'owner' || role === 'chair',
canManageMilestones: role === 'owner' || role === 'chair' || role === 'division_head',
canDeleteItems: role === 'owner' || role === 'chair',
```

### 3. Fixed createEvent() 
```typescript
// Ensure correct field name
const { error: memberError } = await supabase
  .from('event_members')
  .insert({
    event_id: event.id,
    user_id: user.id,
    role: 'owner', // Creator gets 'owner' role
    status: 'active', // Fixed: was 'invite_status'
  });
```

### 4. Added Debug Logging
```typescript
console.log('🔍 [getEventPermissions] Is Owner:', isOwner);
console.log('🔍 [getEventPermissions] Member data:', member);
console.log('🔍 [getEventPermissions] Final role:', role);
console.log('🔍 [getEventPermissions] Can invite:', ...);
```

## Role Hierarchy (Updated)

1. **Owner** (Event Creator)
   - ✅ Can invite members
   - ✅ Can edit event settings
   - ✅ Can manage all divisions
   - ✅ Can delete items
   - ✅ Full control

2. **Chairman** (chair)
   - ✅ Can invite members
   - ✅ Can edit event settings
   - ✅ Can manage all divisions
   - ✅ Can delete items

3. **Division Head** (division_head)
   - ✅ Can manage their division
   - ❌ Cannot invite members
   - ❌ Cannot edit event settings

4. **Staff** (staff)
   - ✅ Can update assigned tasks
   - ❌ Limited permissions

## Testing

1. Create new event → Should auto-add creator with role='owner'
2. Try to invite member → Should work for owner
3. Check console logs for debug output
4. Verify role in database

## Files Modified

- `utils/permissions.ts` - Type definition and all permission checks
- `services/eventService.ts` - createEvent() function

## Next Steps

1. **Test thoroughly** - Create event and try invite
2. **Check console logs** - Look for debug messages
3. **Verify database** - Check event_members table has role='owner'
4. **Remove debug logs** - After confirming it works

## If Still Not Working

Check these:

1. **Metro Cache:**
   ```bash
   npx expo start --clear --reset-cache
   ```

2. **Database Check:**
   ```sql
   SELECT * FROM event_members 
   WHERE event_id = 'YOUR_EVENT_ID' 
   AND user_id = 'YOUR_USER_ID';
   ```

3. **Console Logs:**
   - Look for "🔍 [getEventPermissions]" logs
   - Check if member data is null
   - Check if role is correctly set

4. **Field Name:**
   - Ensure database column is `status` not `invite_status`
   - Check if there's a schema mismatch
