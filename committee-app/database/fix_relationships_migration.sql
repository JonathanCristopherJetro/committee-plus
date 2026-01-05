-- Fix PostgREST relationships to profiles for relational selects

-- EVENT MEMBERS: user_id -> profiles(id)
ALTER TABLE event_members
  DROP CONSTRAINT IF EXISTS event_members_user_id_fkey;
ALTER TABLE event_members
  ADD CONSTRAINT event_members_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(id)
  ON DELETE CASCADE;

-- DIVISIONS: head_id -> profiles(id)
ALTER TABLE divisions
  DROP CONSTRAINT IF EXISTS divisions_head_id_fkey;
ALTER TABLE divisions
  ADD CONSTRAINT divisions_head_id_fkey
  FOREIGN KEY (head_id)
  REFERENCES profiles(id)
  ON DELETE SET NULL;

-- TASKS: created_by -> profiles(id)
ALTER TABLE tasks
  DROP CONSTRAINT IF EXISTS tasks_created_by_fkey;
ALTER TABLE tasks
  ADD CONSTRAINT tasks_created_by_fkey
  FOREIGN KEY (created_by)
  REFERENCES profiles(id)
  ON DELETE SET NULL;

-- TASK ASSIGNEES: user_id -> profiles(id)
ALTER TABLE task_assignees
  DROP CONSTRAINT IF EXISTS task_assignees_user_id_fkey;
ALTER TABLE task_assignees
  ADD CONSTRAINT task_assignees_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(id)
  ON DELETE CASCADE;

-- TASK COMMENTS: user_id -> profiles(id)
ALTER TABLE task_comments
  DROP CONSTRAINT IF EXISTS task_comments_user_id_fkey;
ALTER TABLE task_comments
  ADD CONSTRAINT task_comments_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(id)
  ON DELETE CASCADE;

-- DOCUMENTS: uploaded_by -> profiles(id)
ALTER TABLE documents
  DROP CONSTRAINT IF EXISTS documents_uploaded_by_fkey;
ALTER TABLE documents
  ADD CONSTRAINT documents_uploaded_by_fkey
  FOREIGN KEY (uploaded_by)
  REFERENCES profiles(id)
  ON DELETE SET NULL;

-- ACTIVITY LOGS: user_id -> profiles(id)
ALTER TABLE activity_logs
  DROP CONSTRAINT IF EXISTS activity_logs_user_id_fkey;
ALTER TABLE activity_logs
  ADD CONSTRAINT activity_logs_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(id)
  ON DELETE CASCADE;

-- OPTIONAL: Ensure indexes exist for performance
CREATE INDEX IF NOT EXISTS idx_event_members_user_id ON event_members(user_id);
CREATE INDEX IF NOT EXISTS idx_task_assignees_user_id ON task_assignees(user_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_user_id ON task_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by ON documents(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_divisions_head_id ON divisions(head_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);