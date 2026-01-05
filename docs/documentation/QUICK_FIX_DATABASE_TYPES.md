# 🚀 Quick Fix Guide - Database Types Update

## ⚠️ CRITICAL FIXES NEEDED NOW

### 1. Add Missing Critical Types to `database.types.ts`

Add these interfaces immediately after the existing types:

```typescript
// ============================================
// EVENT_SECTIONS
// ============================================

export type SectionType = 'milestone' | 'timeline' | 'documents' | 'notes'

export interface EventSection {
  id: string
  event_id: string
  type: SectionType
  title: string
  description: string | null
  position: number
  created_at: string
  updated_at: string
}

export interface EventSectionInsert {
  event_id: string
  type: SectionType
  title: string
  description?: string | null
  position?: number
}

export interface EventSectionUpdate {
  title?: string
  description?: string | null
  position?: number
}

// ============================================
// MILESTONE_ITEMS
// ============================================

export type MilestoneStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'

export interface MilestoneItem {
  id: string
  section_id: string
  title: string
  description: string | null
  target_date: string
  completed_date: string | null
  progress: number // 0-100
  status: MilestoneStatus
  position: number
  division_id: string | null
  created_by_user_id: string | null
  updated_by_user_id: string | null
  created_at: string
  updated_at: string
}

export interface MilestoneItemInsert {
  section_id: string
  title: string
  description?: string | null
  target_date: string
  status?: MilestoneStatus
  position?: number
  division_id?: string | null
  created_by_user_id?: string | null
  updated_by_user_id?: string | null
}

export interface MilestoneItemUpdate {
  title?: string
  description?: string | null
  target_date?: string
  completed_date?: string | null
  progress?: number
  status?: MilestoneStatus
  position?: number
  updated_by_user_id?: string | null
}

// ============================================
// MILESTONE_SUB_ITEMS
// ============================================

export interface MilestoneSubItem {
  id: string
  milestone_id: string
  title: string
  description: string | null
  target_date: string | null
  progress: number // 0-100
  status: MilestoneStatus
  position: number
  created_by_user_id: string
  updated_by_user_id: string | null
  created_at: string
  updated_at: string
}

export interface MilestoneSubItemInsert {
  milestone_id: string
  title: string
  description?: string | null
  target_date?: string | null
  status?: MilestoneStatus
  position?: number
  created_by_user_id: string
}

export interface MilestoneSubItemUpdate {
  title?: string
  description?: string | null
  target_date?: string | null
  progress?: number
  status?: MilestoneStatus
  position?: number
  updated_by_user_id?: string | null
}

// ============================================
// TASK_ITEMS (Milestone Tasks)
// ============================================

export type TaskItemStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'

export interface TaskItem {
  id: string
  sub_milestone_id: string
  title: string
  description: string | null
  assigned_user_id: string | null
  status: TaskItemStatus
  priority: TaskPriority // reuse existing TaskPriority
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

export interface TaskItemInsert {
  sub_milestone_id: string
  title: string
  description?: string | null
  assigned_user_id?: string | null
  status?: TaskItemStatus
  priority?: TaskPriority
  position?: number
  due_date?: string | null
  estimated_hours?: number | null
  created_by_user_id: string
}

export interface TaskItemUpdate {
  title?: string
  description?: string | null
  assigned_user_id?: string | null
  status?: TaskItemStatus
  priority?: TaskPriority
  position?: number
  due_date?: string | null
  estimated_hours?: number | null
  actual_hours?: number | null
  completed_at?: string | null
  updated_by_user_id?: string | null
}

// ============================================
// EVENT_DIVISIONS
// ============================================

export interface EventDivision {
  id: string
  event_id: string
  name: string
  head_user_id: string
  description: string | null
  color: string
  created_at: string
  updated_at: string
}

export interface EventDivisionInsert {
  event_id: string
  name: string
  head_user_id: string
  description?: string | null
  color?: string
}

export interface EventDivisionUpdate {
  name?: string
  head_user_id?: string
  description?: string | null
  color?: string
}

// ============================================
// TIMELINE_ITEMS
// ============================================

export type TimelineEventType = 'meeting' | 'deadline' | 'activity' | 'milestone' | 'other'

export interface TimelineItem {
  id: string
  section_id: string
  title: string
  description: string | null
  start_date: string
  end_date: string | null
  location: string | null
  event_type: TimelineEventType
  position: number
  created_at: string
  updated_at: string
}

export interface TimelineItemInsert {
  section_id: string
  title: string
  description?: string | null
  start_date: string
  end_date?: string | null
  location?: string | null
  event_type?: TimelineEventType
  position?: number
}

export interface TimelineItemUpdate {
  title?: string
  description?: string | null
  start_date?: string
  end_date?: string | null
  location?: string | null
  event_type?: TimelineEventType
  position?: number
}

// ============================================
// DOCUMENT_ITEMS
// ============================================

export interface DocumentItem {
  id: string
  section_id: string
  title: string
  description: string | null
  file_url: string | null
  file_name: string | null
  file_type: string | null
  file_size: number | null
  external_link: string | null
  position: number
  created_at: string
  updated_at: string
}

export interface DocumentItemInsert {
  section_id: string
  title: string
  description?: string | null
  file_url?: string | null
  file_name?: string | null
  file_type?: string | null
  file_size?: number | null
  external_link?: string | null
  position?: number
}

export interface DocumentItemUpdate {
  title?: string
  description?: string | null
  file_url?: string | null
  file_name?: string | null
  file_type?: string | null
  file_size?: number | null
  external_link?: string | null
  position?: number
}

// ============================================
// NOTES_ITEMS
// ============================================

export interface NotesItem {
  id: string
  section_id: string
  content: string
  position: number
  created_at: string
  updated_at: string
}

export interface NotesItemInsert {
  section_id: string
  content: string
  position?: number
}

export interface NotesItemUpdate {
  content?: string
  position?: number
}
```

### 2. Fix Enum Mismatches

Replace the existing enum definitions:

```typescript
// OLD - REMOVE THIS:
// export type MemberRole = 'owner' | 'admin' | 'member'

// NEW - USE THIS:
export type MemberRole = 'owner' | 'admin' | 'member' | 'chair' | 'division_head' | 'staff'

// Keep existing TaskStatus for 'tasks' table
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done'

// Add new TaskItemStatus for 'task_items' table
export type TaskItemStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'
```

### 3. Update Event Interface

```typescript
export interface Event {
  id: string
  name: string
  description: string | null
  start_date: string
  end_date: string
  location: string | null
  status: EventStatus
  budget: number | null
  created_by: string | null
  created_at: string
  updated_at: string
  banner_image_url?: string | null
  logo_image_url?: string | null
  // ADD THESE:
  invite_code?: string | null
  max_team_size?: number
  banner_url?: string | null
  logo_url?: string | null
}

export interface EventInsert {
  name: string
  description?: string | null
  start_date: string
  end_date: string
  location?: string | null
  status?: EventStatus
  budget?: number | null
  created_by?: string | null
  banner_image_url?: string | null
  logo_image_url?: string | null
  // ADD THESE:
  invite_code?: string | null
  max_team_size?: number
  banner_url?: string | null
  logo_url?: string | null
}
```

### 4. Update Database Interface

Add the new tables to the Database interface:

```typescript
export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: ProfileInsert; Update: ProfileUpdate }
      events: { Row: Event; Insert: EventInsert; Update: EventUpdate }
      divisions: { Row: Division; Insert: DivisionInsert; Update: DivisionUpdate }
      event_members: { Row: EventMember; Insert: EventMemberInsert; Update: EventMemberUpdate }
      tasks: { Row: Task; Insert: TaskInsert; Update: TaskUpdate }
      task_assignees: { Row: TaskAssignee; Insert: TaskAssigneeInsert; Update: TaskAssigneeUpdate }
      task_comments: { Row: TaskComment; Insert: TaskCommentInsert; Update: TaskCommentUpdate }
      documents: { Row: Document; Insert: DocumentInsert; Update: DocumentUpdate }
      activity_logs: { Row: ActivityLog; Insert: ActivityLogInsert; Update: ActivityLogUpdate }
      // ADD THESE NEW TABLES:
      event_sections: { Row: EventSection; Insert: EventSectionInsert; Update: EventSectionUpdate }
      milestone_items: { Row: MilestoneItem; Insert: MilestoneItemInsert; Update: MilestoneItemUpdate }
      milestone_sub_items: { Row: MilestoneSubItem; Insert: MilestoneSubItemInsert; Update: MilestoneSubItemUpdate }
      task_items: { Row: TaskItem; Insert: TaskItemInsert; Update: TaskItemUpdate }
      event_divisions: { Row: EventDivision; Insert: EventDivisionInsert; Update: EventDivisionUpdate }
      timeline_items: { Row: TimelineItem; Insert: TimelineItemInsert; Update: TimelineItemUpdate }
      document_items: { Row: DocumentItem; Insert: DocumentItemInsert; Update: DocumentItemUpdate }
      notes_items: { Row: NotesItem; Insert: NotesItemInsert; Update: NotesItemUpdate }
    }
  }
}
```

---

## 🎯 Testing After Updates

After adding these types, test these areas:

1. **Milestone System:**
   ```bash
   - Create milestone
   - Create sub-milestone
   - Create task under milestone
   - Assign task to user
   ```

2. **Event Sections:**
   ```bash
   - Create different section types
   - Add items to sections
   ```

3. **Type Safety:**
   ```bash
   - Check for TypeScript errors
   - Verify autocomplete works
   ```

---

## ⏱️ Time Estimate

- **Adding types:** 15-20 minutes
- **Testing:** 10-15 minutes
- **Total:** ~30-35 minutes

---

## 📌 Remember

- Restart TypeScript server after changes
- Run type checks: `npm run type-check` (if available)
- Test critical flows after update
- Commit changes with clear message

---

**Priority:** 🔴 **CRITICAL** - Do this ASAP!
