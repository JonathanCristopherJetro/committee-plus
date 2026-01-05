-- ============================================================================
-- COMMITTEE+ DATABASE SETUP - APPROACH 2: DEFERRABLE CONSTRAINTS
-- ============================================================================
-- This script uses DEFERRABLE INITIALLY DEFERRED for foreign keys to handle
-- circular dependencies between events and event_members tables.
-- 
-- USAGE:
-- 1. Copy this entire script
-- 2. Open Supabase Dashboard → SQL Editor → New Query
-- 3. Paste and click "RUN"
-- 4. Verify tables in Table Editor
-- ============================================================================

BEGIN;

-- ============================================================================
-- PHASE 1: CREATE TABLES WITH DEFERRABLE FOREIGN KEYS
-- ============================================================================

-- 1. PROFILES TABLE (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. EVENTS TABLE (with deferrable FK to event_members)
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'in_progress', 'completed', 'cancelled')),
  budget DECIMAL(12, 2),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_dates CHECK (end_date >= start_date)
);

-- 3. DIVISIONS TABLE
CREATE TABLE IF NOT EXISTS divisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  head_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(event_id, name)
);

-- 4. EVENT_MEMBERS TABLE (with deferrable FK to events)
CREATE TABLE IF NOT EXISTS event_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  division_id UUID REFERENCES divisions(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(event_id, user_id),
  
  -- DEFERRABLE FOREIGN KEY: Check will be deferred until COMMIT
  CONSTRAINT fk_event_members_event 
    FOREIGN KEY (event_id) 
    REFERENCES events(id) 
    ON DELETE CASCADE
    DEFERRABLE INITIALLY DEFERRED
);

-- 5. TASKS TABLE
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_date TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TASK_ASSIGNEES TABLE
CREATE TABLE IF NOT EXISTS task_assignees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  division_id UUID REFERENCES divisions(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Either user_id OR division_id must be set
  CONSTRAINT assignee_check CHECK (
    (user_id IS NOT NULL AND division_id IS NULL) OR
    (user_id IS NULL AND division_id IS NOT NULL)
  ),
  
  -- Prevent duplicate assignments
  UNIQUE(task_id, user_id),
  UNIQUE(task_id, division_id)
);

-- 7. TASK_COMMENTS TABLE
CREATE TABLE IF NOT EXISTS task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. DOCUMENTS TABLE
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size BIGINT,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. ACTIVITY_LOGS TABLE
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- PHASE 2: ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PHASE 3: CREATE RLS POLICIES
-- ============================================================================

-- PROFILES POLICIES
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- EVENTS POLICIES
CREATE POLICY "Users can view events they are members of"
  ON events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = events.id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create events"
  ON events FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Event owners and admins can update events"
  ON events FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = events.id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Event owners can delete events"
  ON events FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = events.id
      AND event_members.user_id = auth.uid()
      AND event_members.role = 'owner'
    )
  );

-- DIVISIONS POLICIES
CREATE POLICY "Users can view divisions in their events"
  ON divisions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = divisions.event_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Event admins can manage divisions"
  ON divisions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = divisions.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- EVENT_MEMBERS POLICIES
CREATE POLICY "Users can view members in their events"
  ON event_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members em
      WHERE em.event_id = event_members.event_id
      AND em.user_id = auth.uid()
    )
  );

CREATE POLICY "Event owners and admins can add members"
  ON event_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM event_members em
      WHERE em.event_id = event_members.event_id
      AND em.user_id = auth.uid()
      AND em.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Event owners and admins can update members"
  ON event_members FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM event_members em
      WHERE em.event_id = event_members.event_id
      AND em.user_id = auth.uid()
      AND em.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Event owners and admins can remove members"
  ON event_members FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM event_members em
      WHERE em.event_id = event_members.event_id
      AND em.user_id = auth.uid()
      AND em.role IN ('owner', 'admin')
    )
  );

-- TASKS POLICIES
CREATE POLICY "Users can view tasks in their events"
  ON tasks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = tasks.event_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Event members can create tasks"
  ON tasks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = tasks.event_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Task creators and event admins can update tasks"
  ON tasks FOR UPDATE
  USING (
    auth.uid() = created_by OR
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = tasks.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Task creators and event admins can delete tasks"
  ON tasks FOR DELETE
  USING (
    auth.uid() = created_by OR
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = tasks.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- TASK_ASSIGNEES POLICIES
CREATE POLICY "Users can view task assignees in their events"
  ON task_assignees FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tasks
      JOIN event_members ON event_members.event_id = tasks.event_id
      WHERE tasks.id = task_assignees.task_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Event members can manage task assignees"
  ON task_assignees FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM tasks
      JOIN event_members ON event_members.event_id = tasks.event_id
      WHERE tasks.id = task_assignees.task_id
      AND event_members.user_id = auth.uid()
    )
  );

-- TASK_COMMENTS POLICIES
CREATE POLICY "Users can view comments in their events"
  ON task_comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tasks
      JOIN event_members ON event_members.event_id = tasks.event_id
      WHERE tasks.id = task_comments.task_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Event members can create comments"
  ON task_comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM tasks
      JOIN event_members ON event_members.event_id = tasks.event_id
      WHERE tasks.id = task_comments.task_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Comment authors can update own comments"
  ON task_comments FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Comment authors can delete own comments"
  ON task_comments FOR DELETE
  USING (auth.uid() = user_id);

-- DOCUMENTS POLICIES
CREATE POLICY "Users can view documents in their events"
  ON documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = documents.event_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Event members can upload documents"
  ON documents FOR INSERT
  WITH CHECK (
    auth.uid() = uploaded_by AND
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = documents.event_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Document uploaders and event admins can delete documents"
  ON documents FOR DELETE
  USING (
    auth.uid() = uploaded_by OR
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = documents.event_id
      AND event_members.user_id = auth.uid()
      AND event_members.role IN ('owner', 'admin')
    )
  );

-- ACTIVITY_LOGS POLICIES
CREATE POLICY "Users can view activity logs in their events"
  ON activity_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_members
      WHERE event_members.event_id = activity_logs.event_id
      AND event_members.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert activity logs"
  ON activity_logs FOR INSERT
  WITH CHECK (true);

-- ============================================================================
-- PHASE 4: CREATE INDEXES FOR PERFORMANCE
-- ============================================================================

-- Event indexes
CREATE INDEX IF NOT EXISTS idx_events_created_by ON events(created_by);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_start_date ON events(start_date);

-- Division indexes
CREATE INDEX IF NOT EXISTS idx_divisions_event_id ON divisions(event_id);
CREATE INDEX IF NOT EXISTS idx_divisions_head_id ON divisions(head_id);

-- Event members indexes
CREATE INDEX IF NOT EXISTS idx_event_members_event_id ON event_members(event_id);
CREATE INDEX IF NOT EXISTS idx_event_members_user_id ON event_members(user_id);
CREATE INDEX IF NOT EXISTS idx_event_members_division_id ON event_members(division_id);

-- Task indexes
CREATE INDEX IF NOT EXISTS idx_tasks_event_id ON tasks(event_id);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);

-- Task assignee indexes
CREATE INDEX IF NOT EXISTS idx_task_assignees_task_id ON task_assignees(task_id);
CREATE INDEX IF NOT EXISTS idx_task_assignees_user_id ON task_assignees(user_id);
CREATE INDEX IF NOT EXISTS idx_task_assignees_division_id ON task_assignees(division_id);

-- Task comment indexes
CREATE INDEX IF NOT EXISTS idx_task_comments_task_id ON task_comments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_user_id ON task_comments(user_id);

-- Document indexes
CREATE INDEX IF NOT EXISTS idx_documents_event_id ON documents(event_id);
CREATE INDEX IF NOT EXISTS idx_documents_task_id ON documents(task_id);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by ON documents(uploaded_by);

-- Activity log indexes
CREATE INDEX IF NOT EXISTS idx_activity_logs_event_id ON activity_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);

-- ============================================================================
-- PHASE 5: CREATE FUNCTIONS & TRIGGERS FOR AUTO-UPDATING TIMESTAMPS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to tables with updated_at column
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_divisions_updated_at
  BEFORE UPDATE ON divisions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_task_comments_updated_at
  BEFORE UPDATE ON task_comments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- PHASE 6: CREATE CHAT TABLES FOR REAL-TIME MESSAGING
-- ============================================================================

-- 1. CHAT_ROOMS TABLE
CREATE TABLE IF NOT EXISTS chat_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  division_id UUID REFERENCES divisions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'event' CHECK (type IN ('event', 'division', 'direct', 'group')),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Event chat harus punya event_id, division chat harus punya division_id
  CONSTRAINT chat_room_type_check CHECK (
    (type = 'event' AND event_id IS NOT NULL) OR
    (type = 'division' AND division_id IS NOT NULL) OR
    (type IN ('direct', 'group'))
  )
);

-- 2. CHAT_PARTICIPANTS TABLE
CREATE TABLE IF NOT EXISTS chat_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  is_muted BOOLEAN DEFAULT false,
  is_pinned BOOLEAN DEFAULT false,
  
  UNIQUE(room_id, user_id)
);

-- 3. CHAT_MESSAGES TABLE
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'system')),
  reply_to_id UUID REFERENCES chat_messages(id) ON DELETE SET NULL,
  metadata JSONB, -- untuk file info: {file_url, file_name, file_size, file_type}
  is_edited BOOLEAN DEFAULT false,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Pesan yang dihapus tetap ada di database tapi kontennya di-clear
  CONSTRAINT deleted_message_check CHECK (
    (is_deleted = false) OR 
    (is_deleted = true AND message = '[Message deleted]')
  )
);

-- 4. CHAT_MESSAGE_REACTIONS TABLE (untuk emoji reactions)
CREATE TABLE IF NOT EXISTS chat_message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL, -- '👍', '❤️', '😂', etc.
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(message_id, user_id, emoji)
);

-- 5. CHAT_TYPING_INDICATORS TABLE (untuk "typing..." indicator)
CREATE TABLE IF NOT EXISTS chat_typing_indicators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(room_id, user_id)
);

-- ============================================================================
-- PHASE 7: ENABLE RLS FOR CHAT TABLES
-- ============================================================================

ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_typing_indicators ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PHASE 8: CREATE RLS POLICIES FOR CHAT
-- ============================================================================

-- CHAT_ROOMS POLICIES
CREATE POLICY "Users can view chat rooms they participate in"
  ON chat_rooms FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_participants
      WHERE chat_participants.room_id = chat_rooms.id
      AND chat_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Event members can create event/division chat rooms"
  ON chat_rooms FOR INSERT
  WITH CHECK (
    auth.uid() = created_by AND
    (
      -- Event chat: user must be event member
      (type = 'event' AND EXISTS (
        SELECT 1 FROM event_members
        WHERE event_members.event_id = chat_rooms.event_id
        AND event_members.user_id = auth.uid()
      )) OR
      -- Division chat: user must be in division
      (type = 'division' AND EXISTS (
        SELECT 1 FROM event_members
        WHERE event_members.division_id = chat_rooms.division_id
        AND event_members.user_id = auth.uid()
      )) OR
      -- Direct/Group chat: anyone can create
      (type IN ('direct', 'group'))
    )
  );

CREATE POLICY "Room admins can update chat rooms"
  ON chat_rooms FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM chat_participants
      WHERE chat_participants.room_id = chat_rooms.id
      AND chat_participants.user_id = auth.uid()
      AND chat_participants.role = 'admin'
    )
  );

CREATE POLICY "Room creator can delete chat rooms"
  ON chat_rooms FOR DELETE
  USING (auth.uid() = created_by);

-- CHAT_PARTICIPANTS POLICIES
CREATE POLICY "Users can view participants in their rooms"
  ON chat_participants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_participants cp
      WHERE cp.room_id = chat_participants.room_id
      AND cp.user_id = auth.uid()
    )
  );

CREATE POLICY "Room admins can add participants"
  ON chat_participants FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM chat_participants cp
      WHERE cp.room_id = chat_participants.room_id
      AND cp.user_id = auth.uid()
      AND cp.role = 'admin'
    )
  );

CREATE POLICY "Users can update own participant settings"
  ON chat_participants FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Room admins can remove participants"
  ON chat_participants FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM chat_participants cp
      WHERE cp.room_id = chat_participants.room_id
      AND cp.user_id = auth.uid()
      AND cp.role = 'admin'
    ) OR
    auth.uid() = user_id -- Users can leave themselves
  );

-- CHAT_MESSAGES POLICIES
CREATE POLICY "Users can view messages in their rooms"
  ON chat_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_participants
      WHERE chat_participants.room_id = chat_messages.room_id
      AND chat_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Room participants can send messages"
  ON chat_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM chat_participants
      WHERE chat_participants.room_id = chat_messages.room_id
      AND chat_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Message senders can update own messages"
  ON chat_messages FOR UPDATE
  USING (auth.uid() = sender_id);

CREATE POLICY "Message senders can delete own messages"
  ON chat_messages FOR DELETE
  USING (auth.uid() = sender_id);

-- CHAT_MESSAGE_REACTIONS POLICIES
CREATE POLICY "Users can view reactions in their rooms"
  ON chat_message_reactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_messages
      JOIN chat_participants ON chat_participants.room_id = chat_messages.room_id
      WHERE chat_messages.id = chat_message_reactions.message_id
      AND chat_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Room participants can add reactions"
  ON chat_message_reactions FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM chat_messages
      JOIN chat_participants ON chat_participants.room_id = chat_messages.room_id
      WHERE chat_messages.id = chat_message_reactions.message_id
      AND chat_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can remove own reactions"
  ON chat_message_reactions FOR DELETE
  USING (auth.uid() = user_id);

-- CHAT_TYPING_INDICATORS POLICIES
CREATE POLICY "Users can view typing indicators in their rooms"
  ON chat_typing_indicators FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_participants
      WHERE chat_participants.room_id = chat_typing_indicators.room_id
      AND chat_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Room participants can set typing indicator"
  ON chat_typing_indicators FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================================
-- PHASE 9: CREATE INDEXES FOR CHAT PERFORMANCE
-- ============================================================================

-- Chat room indexes
CREATE INDEX IF NOT EXISTS idx_chat_rooms_event_id ON chat_rooms(event_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_division_id ON chat_rooms(division_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_type ON chat_rooms(type);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_created_by ON chat_rooms(created_by);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_last_message_at ON chat_rooms(last_message_at DESC);

-- Chat participant indexes
CREATE INDEX IF NOT EXISTS idx_chat_participants_room_id ON chat_participants(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_participants_user_id ON chat_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_participants_last_read_at ON chat_participants(last_read_at);

-- Chat message indexes
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_id ON chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_id ON chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_reply_to_id ON chat_messages(reply_to_id);

-- Chat reaction indexes
CREATE INDEX IF NOT EXISTS idx_chat_reactions_message_id ON chat_message_reactions(message_id);
CREATE INDEX IF NOT EXISTS idx_chat_reactions_user_id ON chat_message_reactions(user_id);

-- Typing indicator indexes
CREATE INDEX IF NOT EXISTS idx_chat_typing_room_id ON chat_typing_indicators(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_typing_user_id ON chat_typing_indicators(user_id);

-- ============================================================================
-- PHASE 10: CREATE TRIGGERS FOR CHAT AUTO-UPDATE
-- ============================================================================

-- Update chat_rooms.updated_at on changes
CREATE TRIGGER update_chat_rooms_updated_at
  BEFORE UPDATE ON chat_rooms
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Update chat_messages.updated_at on edits
CREATE TRIGGER update_chat_messages_updated_at
  BEFORE UPDATE ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Update chat_rooms.last_message_at when new message is created
CREATE OR REPLACE FUNCTION update_chat_room_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE chat_rooms
  SET last_message_at = NEW.created_at
  WHERE id = NEW.room_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_chat_room_on_new_message
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_chat_room_last_message();

-- Auto-delete old typing indicators (older than 10 seconds)
CREATE OR REPLACE FUNCTION cleanup_old_typing_indicators()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM chat_typing_indicators
  WHERE started_at < NOW() - INTERVAL '10 seconds';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cleanup_typing_indicators
  AFTER INSERT ON chat_typing_indicators
  FOR EACH STATEMENT
  EXECUTE FUNCTION cleanup_old_typing_indicators();

-- ============================================================================
-- PHASE 11: CREATE HELPER FUNCTIONS FOR CHAT
-- ============================================================================

-- Function to get unread message count for a user in a room
CREATE OR REPLACE FUNCTION get_unread_count(p_room_id UUID, p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  last_read TIMESTAMPTZ;
  unread_count INTEGER;
BEGIN
  -- Get last_read_at timestamp
  SELECT last_read_at INTO last_read
  FROM chat_participants
  WHERE room_id = p_room_id AND user_id = p_user_id;
  
  -- Count messages after last_read_at
  SELECT COUNT(*) INTO unread_count
  FROM chat_messages
  WHERE room_id = p_room_id 
  AND created_at > COALESCE(last_read, '1970-01-01'::TIMESTAMPTZ)
  AND sender_id != p_user_id; -- Don't count own messages
  
  RETURN COALESCE(unread_count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark room as read
CREATE OR REPLACE FUNCTION mark_room_as_read(p_room_id UUID, p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE chat_participants
  SET last_read_at = NOW()
  WHERE room_id = p_room_id AND user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create event chat room automatically
CREATE OR REPLACE FUNCTION create_event_chat_room()
RETURNS TRIGGER AS $$
DECLARE
  new_room_id UUID;
BEGIN
  -- Create chat room for new event
  INSERT INTO chat_rooms (event_id, name, type, created_by)
  VALUES (NEW.id, NEW.name || ' - General Chat', 'event', NEW.created_by)
  RETURNING id INTO new_room_id;
  
  -- Add creator as admin participant
  INSERT INTO chat_participants (room_id, user_id, role)
  VALUES (new_room_id, NEW.created_by, 'admin');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create chat room when event is created
CREATE TRIGGER auto_create_event_chat
  AFTER INSERT ON events
  FOR EACH ROW
  EXECUTE FUNCTION create_event_chat_room();

-- Function to auto-add event members to event chat
CREATE OR REPLACE FUNCTION add_member_to_event_chat()
RETURNS TRIGGER AS $$
DECLARE
  event_room_id UUID;
BEGIN
  -- Find event chat room
  SELECT id INTO event_room_id
  FROM chat_rooms
  WHERE event_id = NEW.event_id AND type = 'event'
  LIMIT 1;
  
  -- Add member to chat room
  IF event_room_id IS NOT NULL THEN
    INSERT INTO chat_participants (room_id, user_id, role)
    VALUES (event_room_id, NEW.user_id, 
      CASE WHEN NEW.role IN ('owner', 'admin') THEN 'admin' ELSE 'member' END
    )
    ON CONFLICT (room_id, user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-add event members to chat
CREATE TRIGGER auto_add_to_event_chat
  AFTER INSERT ON event_members
  FOR EACH ROW
  EXECUTE FUNCTION add_member_to_event_chat();

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================

COMMIT;

-- ============================================================================
-- SETUP COMPLETE!
-- ============================================================================
-- Database now includes:
-- ✅ Event Management Tables (events, divisions, members, tasks)
-- ✅ Chat System Tables (rooms, messages, participants, reactions)
-- ✅ Row Level Security (RLS) policies for all tables
-- ✅ Performance indexes for fast queries
-- ✅ Auto-update triggers for timestamps
-- ✅ Helper functions for chat operations
-- ✅ Auto-create event chat rooms
-- ✅ Auto-add event members to chat
--
-- Next steps:
-- 1. Verify all tables exist in Supabase Table Editor
-- 2. Test creating an event (should auto-create chat room)
-- 3. Test adding event members (should auto-join chat)
-- 4. Implement Chat UI in the app with real-time subscriptions
-- 5. Enable Supabase Realtime for chat_messages table in Dashboard
-- ============================================================================
