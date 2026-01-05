-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.activity_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  details jsonb,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT activity_logs_pkey PRIMARY KEY (id),
  CONSTRAINT activity_logs_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.chat_message_reactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL,
  user_id uuid NOT NULL,
  emoji text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chat_message_reactions_pkey PRIMARY KEY (id),
  CONSTRAINT chat_message_reactions_message_id_fkey FOREIGN KEY (message_id) REFERENCES public.chat_messages(id),
  CONSTRAINT chat_message_reactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.chat_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  message text NOT NULL,
  message_type text DEFAULT 'text'::text CHECK (message_type = ANY (ARRAY['text'::text, 'image'::text, 'file'::text, 'system'::text])),
  reply_to_id uuid,
  metadata jsonb,
  is_edited boolean DEFAULT false,
  is_deleted boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chat_messages_pkey PRIMARY KEY (id),
  CONSTRAINT chat_messages_reply_to_id_fkey FOREIGN KEY (reply_to_id) REFERENCES public.chat_messages(id),
  CONSTRAINT chat_messages_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.chat_rooms(id),
  CONSTRAINT chat_messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES auth.users(id)
);
CREATE TABLE public.chat_participants (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text DEFAULT 'member'::text CHECK (role = ANY (ARRAY['admin'::text, 'member'::text])),
  joined_at timestamp with time zone DEFAULT now(),
  last_read_at timestamp with time zone DEFAULT now(),
  is_muted boolean DEFAULT false,
  is_pinned boolean DEFAULT false,
  CONSTRAINT chat_participants_pkey PRIMARY KEY (id),
  CONSTRAINT chat_participants_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.chat_rooms(id),
  CONSTRAINT chat_participants_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.chat_rooms (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid,
  division_id uuid,
  name text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'event'::text CHECK (type = ANY (ARRAY['event'::text, 'division'::text, 'direct'::text, 'group'::text])),
  created_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  last_message_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chat_rooms_pkey PRIMARY KEY (id),
  CONSTRAINT chat_rooms_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT chat_rooms_division_id_fkey FOREIGN KEY (division_id) REFERENCES public.divisions(id),
  CONSTRAINT chat_rooms_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.chat_typing_indicators (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  user_id uuid NOT NULL,
  started_at timestamp with time zone DEFAULT now(),
  CONSTRAINT chat_typing_indicators_pkey PRIMARY KEY (id),
  CONSTRAINT chat_typing_indicators_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.chat_rooms(id),
  CONSTRAINT chat_typing_indicators_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.dashboard_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_id uuid NOT NULL,
  show_on_dashboard boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT dashboard_preferences_pkey PRIMARY KEY (id),
  CONSTRAINT dashboard_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT dashboard_preferences_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id)
);
CREATE TABLE public.divisions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  head_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT divisions_pkey PRIMARY KEY (id),
  CONSTRAINT divisions_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT divisions_head_id_fkey FOREIGN KEY (head_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.document_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  file_url text,
  file_name text,
  file_type text,
  file_size bigint,
  external_link text,
  position integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT document_items_pkey PRIMARY KEY (id),
  CONSTRAINT document_items_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.event_sections(id),
  CONSTRAINT fk_document_items_section FOREIGN KEY (section_id) REFERENCES public.event_sections(id)
);
CREATE TABLE public.documents (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  task_id uuid,
  name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size bigint,
  uploaded_by uuid NOT NULL,
  uploaded_at timestamp with time zone DEFAULT now(),
  CONSTRAINT documents_pkey PRIMARY KEY (id),
  CONSTRAINT documents_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT documents_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id),
  CONSTRAINT documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id)
);
CREATE TABLE public.event_divisions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  name text NOT NULL,
  head_user_id uuid NOT NULL,
  description text,
  color text DEFAULT '#3BB9FF'::text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT event_divisions_pkey PRIMARY KEY (id),
  CONSTRAINT event_divisions_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT event_divisions_head_user_id_fkey FOREIGN KEY (head_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_event_divisions_event FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT fk_event_divisions_head FOREIGN KEY (head_user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.event_editors (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role = ANY (ARRAY['chair'::text, 'division_head'::text, 'staff'::text])),
  division_id uuid,
  invited_by_user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'active'::text CHECK (status = ANY (ARRAY['active'::text, 'inactive'::text, 'removed'::text, 'pending'::text])),
  invited_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT event_editors_pkey PRIMARY KEY (id),
  CONSTRAINT event_editors_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT event_editors_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT event_editors_division_id_fkey FOREIGN KEY (division_id) REFERENCES public.event_divisions(id),
  CONSTRAINT event_editors_invited_by_user_id_fkey FOREIGN KEY (invited_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_event_editors_event FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT fk_event_editors_user FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_event_editors_division FOREIGN KEY (division_id) REFERENCES public.event_divisions(id),
  CONSTRAINT fk_event_editors_invited_by FOREIGN KEY (invited_by_user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.event_members (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  division_id uuid,
  role text NOT NULL DEFAULT 'member'::text CHECK (role = ANY (ARRAY['owner'::text, 'admin'::text, 'member'::text, 'chair'::text, 'division_head'::text, 'staff'::text])),
  joined_at timestamp with time zone DEFAULT now(),
  invite_status text DEFAULT 'accepted'::text CHECK (invite_status = ANY (ARRAY['pending'::text, 'accepted'::text, 'rejected'::text])),
  status text DEFAULT 'active'::text CHECK (status = ANY (ARRAY['active'::text, 'pending'::text, 'inactive'::text])),
  CONSTRAINT event_members_pkey PRIMARY KEY (id),
  CONSTRAINT event_members_division_id_fkey FOREIGN KEY (division_id) REFERENCES public.divisions(id),
  CONSTRAINT fk_event_members_event FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT event_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.event_sections (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  type text NOT NULL CHECK (type = ANY (ARRAY['milestone'::text, 'timeline'::text, 'documents'::text, 'notes'::text])),
  title text NOT NULL,
  description text,
  position integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT event_sections_pkey PRIMARY KEY (id),
  CONSTRAINT event_sections_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT fk_event_sections_event FOREIGN KEY (event_id) REFERENCES public.events(id)
);
CREATE TABLE public.events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  start_date timestamp with time zone NOT NULL,
  end_date timestamp with time zone NOT NULL,
  location text,
  status text NOT NULL DEFAULT 'planning'::text CHECK (status = ANY (ARRAY['planning'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text])),
  budget numeric,
  created_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  invite_code text UNIQUE,
  max_team_size integer DEFAULT 50,
  banner_image_url text,
  logo_image_url text,
  banner_url text,
  logo_url text,
  CONSTRAINT events_pkey PRIMARY KEY (id),
  CONSTRAINT events_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.meeting_codes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room text NOT NULL,
  url text NOT NULL,
  created_by uuid,
  event_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT meeting_codes_pkey PRIMARY KEY (id),
  CONSTRAINT meeting_codes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id),
  CONSTRAINT meeting_codes_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id)
);
CREATE TABLE public.milestone_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  target_date timestamp with time zone NOT NULL,
  completed_date timestamp with time zone,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status text NOT NULL DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text])),
  position integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  division_id uuid,
  created_by_user_id uuid,
  updated_by_user_id uuid,
  CONSTRAINT milestone_items_pkey PRIMARY KEY (id),
  CONSTRAINT milestone_items_division_id_fkey FOREIGN KEY (division_id) REFERENCES public.event_divisions(id),
  CONSTRAINT milestone_items_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT milestone_items_updated_by_user_id_fkey FOREIGN KEY (updated_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT milestone_items_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.event_sections(id),
  CONSTRAINT fk_milestone_items_section FOREIGN KEY (section_id) REFERENCES public.event_sections(id),
  CONSTRAINT fk_milestone_items_section_id FOREIGN KEY (section_id) REFERENCES public.event_sections(id),
  CONSTRAINT fk_milestone_items_created_by FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_milestone_items_updated_by FOREIGN KEY (updated_by_user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.milestone_sub_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  milestone_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  target_date timestamp with time zone,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status text NOT NULL DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text])),
  position integer NOT NULL DEFAULT 1,
  created_by_user_id uuid NOT NULL,
  updated_by_user_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT milestone_sub_items_pkey PRIMARY KEY (id),
  CONSTRAINT milestone_sub_items_milestone_id_fkey FOREIGN KEY (milestone_id) REFERENCES public.milestone_items(id),
  CONSTRAINT milestone_sub_items_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT milestone_sub_items_updated_by_user_id_fkey FOREIGN KEY (updated_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_milestone_sub_items_milestone FOREIGN KEY (milestone_id) REFERENCES public.milestone_items(id),
  CONSTRAINT fk_milestone_sub_items_created_by FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_milestone_sub_items_updated_by FOREIGN KEY (updated_by_user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.notes_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL,
  content text NOT NULL,
  position integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT notes_items_pkey PRIMARY KEY (id),
  CONSTRAINT fk_notes_items_section FOREIGN KEY (section_id) REFERENCES public.event_sections(id),
  CONSTRAINT notes_items_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.event_sections(id)
);
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_id uuid,
  task_id uuid,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  action_url text,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now(),
  read_at timestamp with time zone,
  CONSTRAINT notifications_pkey PRIMARY KEY (id),
  CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT notifications_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT notifications_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.task_items(id)
);
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  full_name text NOT NULL,
  avatar_url text,
  phone text,
  bio text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);
CREATE TABLE public.task_assignees (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL,
  user_id uuid,
  division_id uuid,
  assigned_at timestamp with time zone DEFAULT now(),
  CONSTRAINT task_assignees_pkey PRIMARY KEY (id),
  CONSTRAINT task_assignees_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id),
  CONSTRAINT task_assignees_division_id_fkey FOREIGN KEY (division_id) REFERENCES public.divisions(id),
  CONSTRAINT task_assignees_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.task_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT task_comments_pkey PRIMARY KEY (id),
  CONSTRAINT task_comments_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id),
  CONSTRAINT fk_task_comments_user FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT task_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.task_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  sub_milestone_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  assigned_user_id uuid,
  status text NOT NULL DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text])),
  priority text NOT NULL DEFAULT 'medium'::text CHECK (priority = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text, 'urgent'::text])),
  position integer NOT NULL DEFAULT 1,
  due_date timestamp with time zone,
  estimated_hours numeric,
  actual_hours numeric,
  completed_at timestamp with time zone,
  created_by_user_id uuid NOT NULL,
  updated_by_user_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT task_items_pkey PRIMARY KEY (id),
  CONSTRAINT task_items_sub_milestone_id_fkey FOREIGN KEY (sub_milestone_id) REFERENCES public.milestone_sub_items(id),
  CONSTRAINT task_items_assigned_user_id_fkey FOREIGN KEY (assigned_user_id) REFERENCES auth.users(id),
  CONSTRAINT task_items_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT task_items_updated_by_user_id_fkey FOREIGN KEY (updated_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_task_items_sub_milestone FOREIGN KEY (sub_milestone_id) REFERENCES public.milestone_sub_items(id),
  CONSTRAINT fk_task_items_created_by FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_task_items_updated_by FOREIGN KEY (updated_by_user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_task_items_assigned_user FOREIGN KEY (assigned_user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.tasks (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'todo'::text CHECK (status = ANY (ARRAY['todo'::text, 'in_progress'::text, 'review'::text, 'done'::text])),
  priority text NOT NULL DEFAULT 'medium'::text CHECK (priority = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text, 'urgent'::text])),
  due_date timestamp with time zone,
  created_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT tasks_pkey PRIMARY KEY (id),
  CONSTRAINT tasks_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT tasks_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id)
);
CREATE TABLE public.timeline_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  start_date timestamp with time zone NOT NULL,
  end_date timestamp with time zone,
  location text,
  event_type text NOT NULL DEFAULT 'other'::text CHECK (event_type = ANY (ARRAY['meeting'::text, 'deadline'::text, 'activity'::text, 'milestone'::text, 'other'::text])),
  position integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT timeline_items_pkey PRIMARY KEY (id),
  CONSTRAINT timeline_items_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.event_sections(id),
  CONSTRAINT fk_timeline_items_section FOREIGN KEY (section_id) REFERENCES public.event_sections(id)
);