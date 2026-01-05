// 📊 Database Types - Auto-generated from Supabase Schema
// Based on DATABASE_SCHEMA_SUMMARY.md

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// ============================================
// ENUMS
// ============================================

export type EventStatus = 'planning' | 'in_progress' | 'completed' | 'cancelled'
export type MemberRole = 'owner' | 'admin' | 'member'
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

// ============================================
// DATABASE TABLES
// ============================================

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: ProfileInsert
        Update: ProfileUpdate
      }
      events: {
        Row: Event
        Insert: EventInsert
        Update: EventUpdate
      }
      divisions: {
        Row: Division
        Insert: DivisionInsert
        Update: DivisionUpdate
      }
      event_members: {
        Row: EventMember
        Insert: EventMemberInsert
        Update: EventMemberUpdate
      }
      tasks: {
        Row: Task
        Insert: TaskInsert
        Update: TaskUpdate
      }
      task_assignees: {
        Row: TaskAssignee
        Insert: TaskAssigneeInsert
        Update: TaskAssigneeUpdate
      }
      task_comments: {
        Row: TaskComment
        Insert: TaskCommentInsert
        Update: TaskCommentUpdate
      }
      documents: {
        Row: Document
        Insert: DocumentInsert
        Update: DocumentUpdate
      }
      activity_logs: {
        Row: ActivityLog
        Insert: ActivityLogInsert
        Update: ActivityLogUpdate
      }
    }
  }
}

// ============================================
// PROFILES
// ============================================

export interface Profile {
  id: string // UUID, references auth.users
  full_name: string
  avatar_url: string | null
  phone: string | null
  bio: string | null
  created_at: string
  updated_at: string
}

export interface ProfileInsert {
  id: string
  full_name: string
  avatar_url?: string | null
  phone?: string | null
  bio?: string | null
}

export interface ProfileUpdate {
  full_name?: string
  avatar_url?: string | null
  phone?: string | null
  bio?: string | null
}

// ============================================
// EVENTS
// ============================================

export interface Event {
  id: string
  name: string
  description: string | null
  start_date: string
  end_date: string
  location: string | null
  status: EventStatus
  budget: number | null
  created_by: string | null // UUID
  created_at: string
  updated_at: string
  banner_image_url?: string | null
  logo_image_url?: string | null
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
}

export interface EventUpdate {
  name?: string
  description?: string | null
  start_date?: string
  end_date?: string
  location?: string | null
  status?: EventStatus
  budget?: number | null
  banner_image_url?: string | null
  logo_image_url?: string | null
}

// ============================================
// DIVISIONS
// ============================================

export interface Division {
  id: string
  event_id: string
  name: string
  description: string | null
  head_id: string | null // UUID
  created_at: string
  updated_at: string
}

export interface DivisionInsert {
  event_id: string
  name: string
  description?: string | null
  head_id?: string | null
}

export interface DivisionUpdate {
  name?: string
  description?: string | null
  head_id?: string | null
}

// ============================================
// EVENT_MEMBERS
// ============================================

export interface EventMember {
  id: string
  event_id: string
  user_id: string
  division_id: string | null
  role: MemberRole
  joined_at: string
}

export interface EventMemberInsert {
  event_id: string
  user_id: string
  division_id?: string | null
  role?: MemberRole
}

export interface EventMemberUpdate {
  division_id?: string | null
  role?: MemberRole
}

// ============================================
// TASKS
// ============================================

export interface Task {
  id: string
  event_id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  due_date: string | null
  created_by: string | null // UUID
  created_at: string
  updated_at: string
}

export interface TaskInsert {
  event_id: string
  title: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
  due_date?: string | null
  created_by?: string | null
}

export interface TaskUpdate {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
  due_date?: string | null
}

// ============================================
// TASK_ASSIGNEES
// ============================================

export interface TaskAssignee {
  id: string
  task_id: string
  user_id: string | null
  division_id: string | null
  assigned_at: string
}

export interface TaskAssigneeInsert {
  task_id: string
  user_id?: string | null
  division_id?: string | null
}

export interface TaskAssigneeUpdate {
  // Typically no updates needed, just delete and re-insert
}

// ============================================
// TASK_COMMENTS
// ============================================

export interface TaskComment {
  id: string
  task_id: string
  user_id: string
  content: string
  created_at: string
  updated_at: string
}

export interface TaskCommentInsert {
  task_id: string
  user_id: string
  content: string
}

export interface TaskCommentUpdate {
  content?: string
}

// ============================================
// DOCUMENTS
// ============================================

export interface Document {
  id: string
  event_id: string
  task_id: string | null
  name: string
  file_url: string
  file_type: string | null
  file_size: number | null
  uploaded_by: string | null // UUID
  uploaded_at: string
}

export interface DocumentInsert {
  event_id: string
  task_id?: string | null
  name: string
  file_url: string
  file_type?: string | null
  file_size?: number | null
  uploaded_by?: string | null
}

export interface DocumentUpdate {
  name?: string
}

// ============================================
// ACTIVITY_LOGS
// ============================================

export interface ActivityLog {
  id: string
  event_id: string
  user_id: string
  action: string
  entity_type: string // NOT NULL in database
  entity_id: string | null
  details: Json | null
  created_at: string
}

export interface ActivityLogInsert {
  event_id: string
  user_id: string
  action: string
  entity_type: string // Required field
  entity_id?: string | null
  details?: Json | null
}

export interface ActivityLogUpdate {
  // Logs are typically immutable
}

// ============================================
// EXTENDED TYPES WITH RELATIONS
// ============================================

export interface EventWithRelations extends Event {
  event_members?: EventMember[]
  divisions?: Division[]
  tasks?: Task[]
  member_count?: number
  task_count?: number
  completed_task_count?: number
}

export interface TaskWithRelations extends Task {
  task_assignees?: (TaskAssignee & {
    user?: Profile
    division?: Division
  })[]
  task_comments?: (TaskComment & {
    user?: Profile
  })[]
  created_by_user?: Profile
  assignee_count?: number
  comment_count?: number
}

export interface EventMemberWithProfile extends EventMember {
  user?: Profile
  division?: Division
}

export interface DivisionWithRelations extends Division {
  head?: Profile
  event_members?: EventMember[]
  member_count?: number
}
