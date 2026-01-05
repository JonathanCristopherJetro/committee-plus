# 📊 Database Alignment Analysis Report
**Generated:** December 3, 2025  
**Project:** Committee+ Event Management App

---

## 🎯 Executive Summary

Analisis komprehensif antara database schema (`supabase_erd.sql`), TypeScript types (`database.types.ts`), dan implementasi kode aplikasi.

### Overall Status: ⚠️ NEEDS ATTENTION

- ✅ **Core Tables:** Aligned and functioning
- ⚠️ **New Tables:** Missing from types definition
- ❌ **Type Mismatches:** Several field type inconsistencies
- ⚠️ **Missing Features:** Some tables defined but not used

---

## 📋 Table-by-Table Analysis

### ✅ **FULLY ALIGNED TABLES**

#### 1. `profiles`
- **Schema:** ✅ Correct
- **Types:** ✅ Complete
- **Usage:** ✅ Extensively used in profileService.ts
- **Status:** 🟢 PERFECT

```typescript
// Database schema matches types perfectly
interface Profile {
  id: string
  full_name: string
  avatar_url: string | null
  phone: string | null
  bio: string | null
  created_at: string
  updated_at: string
}
```

#### 2. `events`
- **Schema:** ⚠️ Has extra fields
- **Types:** ⚠️ Incomplete
- **Usage:** ✅ Used extensively
- **Status:** 🟡 NEEDS UPDATE

**Missing in Types:**
```sql
-- In schema but NOT in database.types.ts:
invite_code text UNIQUE
max_team_size integer DEFAULT 50
banner_url text  -- Duplicate of banner_image_url
logo_url text    -- Duplicate of logo_image_url
```

**Recommendation:** Update `database.types.ts` to include:
```typescript
export interface Event {
  // ... existing fields
  invite_code?: string | null
  max_team_size?: number
  banner_url?: string | null  // Consider merging with banner_image_url
  logo_url?: string | null    // Consider merging with logo_image_url
}
```

#### 3. `activity_logs`
- **Schema:** ✅ Correct
- **Types:** ✅ Complete
- **Usage:** ✅ Used in eventService.ts, divisionService.ts
- **Status:** 🟢 PERFECT

---

### ⚠️ **TABLES IN SCHEMA BUT MISSING FROM TYPES**

#### 4. `event_sections` ⭐ CRITICAL
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING COMPLETELY**
- **Usage:** ✅ Used extensively in app
- **Status:** 🔴 CRITICAL - NEEDS IMMEDIATE ACTION

**Current Usage:**
```typescript
// Used in SectionService.ts, EventDetailScreen.tsx
.from('event_sections')
```

**Required Type Definition:**
```typescript
export interface EventSection {
  id: string
  event_id: string
  type: 'milestone' | 'timeline' | 'documents' | 'notes'
  title: string
  description: string | null
  position: number
  created_at: string
  updated_at: string
}

export interface EventSectionInsert {
  event_id: string
  type: 'milestone' | 'timeline' | 'documents' | 'notes'
  title: string
  description?: string | null
  position?: number
}

export interface EventSectionUpdate {
  title?: string
  description?: string | null
  position?: number
}
```

#### 5. `milestone_items` ⭐ CRITICAL
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING COMPLETELY**
- **Usage:** ✅ Used in milestoneService.ts
- **Status:** 🔴 CRITICAL - NEEDS IMMEDIATE ACTION

**Required Type Definition:**
```typescript
export interface MilestoneItem {
  id: string
  section_id: string
  title: string
  description: string | null
  target_date: string
  completed_date: string | null
  progress: number // 0-100
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  position: number
  division_id: string | null
  created_by_user_id: string | null
  updated_by_user_id: string | null
  created_at: string
  updated_at: string
}
```

#### 6. `milestone_sub_items` ⭐ CRITICAL
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING COMPLETELY**
- **Usage:** ✅ Used in milestoneService.ts
- **Status:** 🔴 CRITICAL - NEEDS IMMEDIATE ACTION

**Required Type Definition:**
```typescript
export interface MilestoneSubItem {
  id: string
  milestone_id: string
  title: string
  description: string | null
  target_date: string | null
  progress: number // 0-100
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  position: number
  created_by_user_id: string
  updated_by_user_id: string | null
  created_at: string
  updated_at: string
}
```

#### 7. `task_items` ⭐ CRITICAL
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING COMPLETELY**
- **Usage:** ✅ Used in milestoneService.ts, AddMilestoneTaskModal.tsx
- **Status:** 🔴 CRITICAL - NEEDS IMMEDIATE ACTION

**Required Type Definition:**
```typescript
export interface TaskItem {
  id: string
  sub_milestone_id: string
  title: string
  description: string | null
  assigned_user_id: string | null
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  position: number
  due_date: string | null
  estimated_hours: number | null
  actual_hours: number | null
  completed_at: string | null
  created_by_user_id: string
  updated_by_user_id: string | null
  created_at: string
  updated_at: string
}
```

#### 8. `timeline_items`
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING**
- **Usage:** ⚠️ Unknown
- **Status:** 🟡 MEDIUM PRIORITY

**Required Type Definition:**
```typescript
export interface TimelineItem {
  id: string
  section_id: string
  title: string
  description: string | null
  start_date: string
  end_date: string | null
  location: string | null
  event_type: 'meeting' | 'deadline' | 'activity' | 'milestone' | 'other'
  position: number
  created_at: string
  updated_at: string
}
```

#### 9. `document_items`
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING**
- **Usage:** ⚠️ Unknown
- **Status:** 🟡 MEDIUM PRIORITY

#### 10. `notes_items`
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING**
- **Usage:** ⚠️ Unknown
- **Status:** 🟡 MEDIUM PRIORITY

#### 11. `event_divisions`
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING**
- **Usage:** ✅ Used extensively
- **Status:** 🔴 CRITICAL

**Note:** Different from `divisions` table! This has `head_user_id`, `color`, etc.

#### 12. `event_editors`
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING**
- **Usage:** ✅ Used in dashboardService.ts
- **Status:** 🟡 MEDIUM PRIORITY

#### 13. `dashboard_preferences`
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING**
- **Usage:** ✅ Used in dashboardPreferencesService.ts
- **Status:** 🟡 MEDIUM PRIORITY

#### 14. `meeting_codes`
- **Schema:** ✅ Exists
- **Types:** ❌ **MISSING**
- **Usage:** ⚠️ Unknown
- **Status:** 🟡 LOW PRIORITY

#### 15-20. **Chat Tables** (6 tables)
- `chat_rooms`
- `chat_participants`
- `chat_messages`
- `chat_message_reactions`
- `chat_typing_indicators`

**Status:** ❌ **ALL MISSING FROM TYPES**  
**Usage:** ✅ Used extensively in chatService.ts  
**Priority:** 🔴 **HIGH** if chat feature is active

---

### ❌ **POTENTIAL ISSUES**

#### Issue 1: `divisions` vs `event_divisions`
**Problem:** Two similar but different tables exist

**`divisions` table (in types):**
```sql
CREATE TABLE public.divisions (
  id uuid,
  event_id uuid,
  name text,
  description text,
  head_id uuid,
  ...
)
```

**`event_divisions` table (in schema):**
```sql
CREATE TABLE public.event_divisions (
  id uuid,
  event_id uuid,
  name text,
  head_user_id uuid,  -- Different!
  description text,
  color text,         -- Extra field!
  ...
)
```

**Recommendation:** 
- ⚠️ Consolidate into one table
- OR clearly document the distinction
- Update types to include both

#### Issue 2: `tasks` vs `task_items`
**Problem:** Similar names, different purposes

- `tasks` = General event tasks (in types)
- `task_items` = Milestone-specific tasks (NOT in types)

**Current Code Behavior:**
```typescript
// EventDetailScreen loads BOTH:
- Regular tasks from 'tasks' table
- Milestone tasks from 'task_items' table
```

**Status:** ⚠️ Works but confusing. Consider renaming or merging.

#### Issue 3: Foreign Key Relationships
**Problem:** Some FK references `auth.users(id)`, some `public.profiles(id)`

**Examples:**
```sql
-- task_items references auth.users
assigned_user_id uuid FOREIGN KEY REFERENCES auth.users(id)

-- tasks references public.profiles
created_by uuid FOREIGN KEY REFERENCES public.profiles(id)
```

**Recommendation:**
- ✅ `profiles.id` already has FK to `auth.users(id)`
- ⚠️ Be consistent: always use `profiles` in app queries
- 🔧 Consider updating schema to standardize on `profiles`

---

## 🔍 Code Usage Analysis

### Tables Used in Code (from grep results)

| Table Name | Service Files | Status |
|------------|--------------|--------|
| `profiles` | profileService.ts, eventService.ts, chatService.ts | ✅ In types |
| `events` | eventService.ts, chatService.ts | ✅ In types |
| `event_members` | eventService.ts, divisionService.ts | ✅ In types |
| `tasks` | dashboardService.ts | ✅ In types |
| `task_assignees` | (implicit usage) | ✅ In types |
| `activity_logs` | eventService.ts, divisionService.ts | ✅ In types |
| `divisions` | divisionService.ts | ✅ In types |
| `event_sections` | sectionService.ts | ❌ NOT in types |
| `milestone_items` | milestoneService.ts | ❌ NOT in types |
| `milestone_sub_items` | milestoneService.ts | ❌ NOT in types |
| `task_items` | milestoneService.ts | ❌ NOT in types |
| `event_divisions` | milestoneService.ts | ❌ NOT in types |
| `event_editors` | dashboardService.ts | ❌ NOT in types |
| `dashboard_preferences` | dashboardPreferencesService.ts | ❌ NOT in types |
| `chat_*` (6 tables) | chatService.ts | ❌ NOT in types |

---

## 🚨 Critical Findings

### 1. **Major Type Definitions Missing**
The following tables are **actively used** but have **NO type definitions**:
- `event_sections` - Used in sections feature
- `milestone_items` - Used in milestone system
- `milestone_sub_items` - Used in milestone system
- `task_items` - Used for milestone tasks
- `event_divisions` - Used throughout app
- Chat tables (6 tables) - Used in chat feature

**Impact:** 
- ⚠️ No TypeScript type safety
- ⚠️ Potential runtime errors
- ⚠️ Harder to maintain

### 2. **Type vs Schema Mismatches**

#### `event_members.role` enum mismatch:
```typescript
// In database.types.ts:
type MemberRole = 'owner' | 'admin' | 'member'

// In supabase_erd.sql:
CHECK (role = ANY (ARRAY[
  'owner'::text, 
  'admin'::text, 
  'member'::text,
  'chair'::text,          // ❌ Missing in types!
  'division_head'::text,  // ❌ Missing in types!
  'staff'::text           // ❌ Missing in types!
]))
```

**Fix Required:**
```typescript
export type MemberRole = 'owner' | 'admin' | 'member' | 'chair' | 'division_head' | 'staff'
```

#### `tasks.status` enum mismatch:
```typescript
// In database.types.ts:
type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done'

// In task_items table (schema):
CHECK (status = ANY (ARRAY[
  'pending'::text,      // ❌ Different from 'todo'!
  'in_progress'::text,
  'completed'::text,    // ❌ Different from 'done'!
  'cancelled'::text     // ❌ Missing in types!
]))
```

**Note:** `tasks` and `task_items` have **different** status enums!

### 3. **Duplicate/Overlapping Tables**

#### Divisions:
- `divisions` (old? has `head_id`)
- `event_divisions` (new? has `head_user_id`, `color`)

**Both are used in code!** Need clarification.

#### Banner/Logo fields in events:
```sql
banner_image_url text
logo_image_url text
banner_url text      -- Duplicate?
logo_url text        -- Duplicate?
```

---

## ✅ Recommendations

### Priority 1: IMMEDIATE (Critical for app stability)

1. **Add Missing Core Types** to `database.types.ts`:
   ```typescript
   // Add these interfaces:
   - EventSection + Insert + Update
   - MilestoneItem + Insert + Update
   - MilestoneSubItem + Insert + Update
   - TaskItem + Insert + Update
   - EventDivision + Insert + Update
   ```

2. **Fix Enum Mismatches**:
   ```typescript
   export type MemberRole = 'owner' | 'admin' | 'member' | 'chair' | 'division_head' | 'staff'
   export type TaskItemStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'
   export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
   ```

3. **Update Event Interface**:
   ```typescript
   export interface Event {
     // ... existing
     invite_code?: string | null
     max_team_size?: number
   }
   ```

### Priority 2: HIGH (For feature completeness)

4. **Add Chat Types** (6 tables):
   - ChatRoom
   - ChatParticipant
   - ChatMessage
   - ChatMessageReaction
   - ChatTypingIndicator

5. **Add Supporting Types**:
   - DashboardPreference
   - EventEditor
   - TimelineItem
   - DocumentItem
   - NotesItem
   - MeetingCode

### Priority 3: MEDIUM (For code quality)

6. **Consolidate Duplicate Tables**:
   - Decide: `divisions` vs `event_divisions`
   - Merge or clearly document distinction
   - Update all code references

7. **Standardize Foreign Keys**:
   - Prefer `profiles.id` over `auth.users.id` in app code
   - Update queries to be consistent

8. **Add Missing Fields**:
   - Review all tables for schema vs types gaps
   - Add comprehensive JSDoc comments

### Priority 4: LOW (Nice to have)

9. **Generate Types Automatically**:
   ```bash
   npx supabase gen types typescript --local > types/database.types.ts
   ```

10. **Add Validation Helpers**:
    ```typescript
    export function isValidMemberRole(role: string): role is MemberRole {
      return ['owner', 'admin', 'member', 'chair', 'division_head', 'staff'].includes(role)
    }
    ```

---

## 📊 Statistics

### Database Coverage:
- **Total Tables in Schema:** 26
- **Tables in database.types.ts:** 9
- **Missing from Types:** 17 (65% missing!)

### Table Status:
- 🟢 **Fully Aligned:** 3 tables (12%)
- 🟡 **Partially Aligned:** 6 tables (23%)
- 🔴 **Missing from Types:** 17 tables (65%)

### Priority Breakdown:
- 🔴 **Critical (P1):** 7 tables
- 🟡 **High (P2):** 6 tables
- 🟠 **Medium (P3):** 4 tables
- 🟢 **Low (P4):** 9 tables

---

## 🎯 Next Steps

1. **Update `database.types.ts`** with missing critical types
2. **Fix enum mismatches** (MemberRole, TaskStatus)
3. **Test all services** with new types
4. **Add JSDoc** documentation
5. **Set up automated type generation** from Supabase

---

## 📝 Notes

- All analysis based on current codebase as of December 3, 2025
- Some tables may be for future features not yet implemented
- Regular sync between schema and types is recommended
- Consider using Supabase CLI for automatic type generation

---

**Generated by:** GitHub Copilot Analysis Tool  
**Report Version:** 1.0  
**Last Updated:** December 3, 2025
