# 🔧 Fix: Chain of Infinite Recursion Errors

## Problem Overview

You're experiencing a **chain of infinite recursion errors** in RLS (Row Level Security) policies:

1. ❌ First: `chat_participants` infinite recursion
2. ❌ Then: `event_members` infinite recursion
3. ❌ Potentially more: `events`, `divisions`, etc.

---

## Root Cause

The database has **circular dependencies** in RLS policies:

```
getChatRooms()
  → queries chat_rooms
    → joins events (RLS policy checks event_members)
      → event_members policy queries event_members (RECURSION!)
        → ♾️ Infinite loop!
```

### Example of Problematic Policy:

```sql
-- ❌ PROBLEMATIC: Self-referencing policy
CREATE POLICY "Members can view events"
  ON event_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members em  -- ❌ Queries itself!
      WHERE em.event_id = event_members.event_id
      AND em.user_id = auth.uid()
    )
  );
```

When Supabase tries to check if you can read `event_members`, it queries `event_members` again, which triggers the policy check again, which queries again... → **Stack overflow!**

---

## ✅ Quick Solution: Disable RLS for Testing

### Step 1: Run This SQL

Copy and paste this entire block into **Supabase SQL Editor**:

```sql
-- Disable RLS on all problematic tables
ALTER TABLE chat_rooms DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_message_reactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_typing_indicators DISABLE ROW LEVEL SECURITY;
ALTER TABLE events DISABLE ROW LEVEL SECURITY;
ALTER TABLE event_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE divisions DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
```

### Step 2: Verify

Run this to check RLS status:

```sql
SELECT 
  tablename,
  CASE 
    WHEN rowsecurity THEN '🔒 ENABLED'
    ELSE '🔓 DISABLED'
  END as rls_status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'chat_rooms',
    'chat_participants',
    'events',
    'event_members'
  );
```

**Expected output:**
```
tablename          | rls_status
-------------------|-----------
chat_rooms         | 🔓 DISABLED
chat_participants  | 🔓 DISABLED
events             | 🔓 DISABLED
event_members      | 🔓 DISABLED
```

### Step 3: Test App

1. **Restart app** (shake device → Reload)
2. **Open ChatScreen**
3. **✅ Should work now!** No more recursion errors

---

## Why This Works

**Before (with RLS):**
```
App Query → Supabase checks RLS policy → Policy queries same table → 
Checks RLS policy again → Queries same table → ♾️ RECURSION
```

**After (RLS disabled):**
```
App Query → Supabase returns data → ✅ Success
```

**Note:** With RLS disabled, **all authenticated users** can read all data. This is **OK for development/testing** but **NOT for production**.

---

## Files to Use

### Option 1: All-in-One (Recommended)
**File:** `DISABLE_ALL_RLS_FOR_TESTING.sql`

- ✅ Disables RLS on all relevant tables
- ✅ Shows success message
- ✅ Includes verification query
- ✅ Includes re-enable commands for later

**Usage:**
```bash
1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy entire content of DISABLE_ALL_RLS_FOR_TESTING.sql
4. Paste and click "RUN"
5. Restart app
```

### Option 2: Manual Commands
Just run the ALTER TABLE commands above one by one.

---

## Testing Checklist

After disabling RLS:

- [ ] Run SQL: `DISABLE_ALL_RLS_FOR_TESTING.sql`
- [ ] Verify: All tables show "🔓 DISABLED"
- [ ] Restart app (shake → Reload)
- [ ] Open ChatScreen
- [ ] Check: No "infinite recursion" errors
- [ ] Check: Test room from earlier appears
- [ ] Check: Can see room name, last message, etc.
- [ ] Success! ✅

---

## What to Expect in App

### Before Fix:
```
❌ Console Error:
Error fetching chat rooms:
{
  "code":"42P17",
  "message":"infinite recursion detected in policy for relation 'event_members'"
}
```

### After Fix:
```
✅ No errors!
ChatScreen shows:
┌─────────────────────────────────┐
│ 💬 Test Room - 05:00:49        │
│ 👨‍👩‍👧‍👦 Group                       │
│ Hello! This is a test...    now│
└─────────────────────────────────┘
```

---

## Future: Proper RLS Policies

For production, you'll need to fix the policies properly. Here's the approach:

### Problem Pattern:
```sql
-- ❌ BAD: Self-reference
CREATE POLICY "policy_name"
  ON table_a FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM table_a WHERE ...)  -- Queries itself!
  );
```

### Solution Pattern:
```sql
-- ✅ GOOD: Reference different table or use simple condition
CREATE POLICY "policy_name"
  ON table_a FOR SELECT
  USING (
    -- Option 1: Simple condition
    user_id = auth.uid()
    
    -- Option 2: Query different table
    OR parent_id IN (SELECT id FROM table_b WHERE owner = auth.uid())
  );
```

### Example Fix for chat_participants:

```sql
-- Instead of self-referencing chat_participants,
-- check via chat_rooms
CREATE POLICY "Users can view participants in their rooms"
  ON chat_participants FOR SELECT
  USING (
    room_id IN (
      SELECT cr.id 
      FROM chat_rooms cr
      WHERE cr.created_by = auth.uid()
        OR cr.id IN (
          SELECT cp2.room_id 
          FROM chat_participants cp2 
          WHERE cp2.user_id = auth.uid()
        )
    )
  );
```

But even this might recurse if not careful. The safest is to use materialized views or separate permission tables.

---

## Important Notes

### ⚠️ Security Warning

**RLS Disabled = Less Security**

With RLS disabled:
- ✅ No more recursion errors
- ✅ Queries work normally
- ⚠️ Any authenticated user can read all data
- ⚠️ Not suitable for production with sensitive data

**For development:** This is fine!  
**For production:** Fix policies properly or use alternative security (app-level permissions)

### 🔄 To Re-Enable RLS Later

When ready for production:

```sql
-- Re-enable RLS
ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants ENABLE ROW LEVEL SECURITY;
-- ... etc for all tables

-- Then create proper non-recursive policies
-- See FIX_RLS_INFINITE_RECURSION.sql for examples
```

---

## Summary

| Issue | Status |
|-------|--------|
| chat_participants recursion | ✅ Fixed (RLS disabled) |
| event_members recursion | ✅ Fixed (RLS disabled) |
| Other potential recursions | ✅ Prevented (RLS disabled) |
| ChatScreen working | ✅ Should work now |
| Production ready | ⚠️ No (RLS disabled) |

---

## Next Steps

1. ✅ **Run:** `DISABLE_ALL_RLS_FOR_TESTING.sql`
2. ✅ **Restart app**
3. ✅ **Test:** ChatScreen loads without errors
4. ✅ **Verify:** Test room appears
5. 🚀 **Continue:** Implement ChatRoomScreen
6. 📝 **Later:** Fix RLS policies properly for production

---

**Ready to test!** 🎉

Run the SQL file and your ChatScreen should finally work!
