-- ============================================================================
-- FIX RLS POLICIES TO SUPPORT BOTH INVITED AND CODE-JOINED MEMBERS
-- ============================================================================
-- Issue 1: RLS policies use event_editors table instead of event_members
-- Issue 2: RLS policies use AND logic (invite_status='accepted' AND status='active')
-- This excludes members who joined via code (only have status='active')
-- Solution: Change policies to use event_members with OR logic
-- ============================================================================

-- Drop existing policies that need fixing
DROP POLICY IF EXISTS "Users can view milestones in their events" ON milestone_items;
DROP POLICY IF EXISTS "Users can view sub-milestones in accessible events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can create sub-milestones in their events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can update sub-milestones in their events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can delete sub-milestones in their events" ON milestone_sub_items;
DROP POLICY IF EXISTS "Users can view tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Users can create tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Users can update tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Users can delete tasks in their events" ON task_items;
DROP POLICY IF EXISTS "Users can view comments on tasks they can access" ON task_comments;

-- ============================================================================
-- MILESTONE_ITEMS POLICIES - FIXED TO USE event_members
-- ============================================================================

CREATE POLICY "Users can view milestones in their events"
  ON milestone_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_sections
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE event_sections.id = milestone_items.section_id
      AND event_members.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (event_members.invite_status = 'accepted' OR event_members.status = 'active')
    )
  );

-- ============================================================================
-- MILESTONE_SUB_ITEMS POLICIES - FIXED TO USE event_members
-- ============================================================================

CREATE POLICY "Users can view sub-milestones in accessible events"
  ON milestone_sub_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (event_members.invite_status = 'accepted' OR event_members.status = 'active')
    )
  );

CREATE POLICY "Users can create sub-milestones in their events"
  ON milestone_sub_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (event_members.invite_status = 'accepted' OR event_members.status = 'active')
      AND event_members.role IN ('owner', 'admin', 'chair')
    )
  );

CREATE POLICY "Users can update sub-milestones in their events"
  ON milestone_sub_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (event_members.invite_status = 'accepted' OR event_members.status = 'active')
      AND event_members.role IN ('owner', 'admin', 'chair')
    )
  );

CREATE POLICY "Users can delete sub-milestones in their events"
  ON milestone_sub_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members ON event_members.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_members.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (event_members.invite_status = 'accepted' OR event_members.status = 'active')
      AND event_members.role IN ('owner', 'admin', 'chair')
    )
  );

-- ============================================================================
-- TASK_ITEMS POLICIES - FIXED TO USE event_members
-- ============================================================================

CREATE POLICY "Users can view tasks in their events"
  ON task_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members em ON em.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND em.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (em.invite_status = 'accepted' OR em.status = 'active')
      AND (
        -- Chair can see all tasks in their events
        em.role = 'chair'
        OR
        -- Division heads can see tasks in their division's milestones
        (em.role = 'division_head' AND em.division_id = milestone_items.division_id)
        OR
        -- Staff can only see tasks assigned to them
        (em.role = 'staff' AND task_items.assigned_user_id = auth.uid())
        OR
        -- Owner and admin can see all tasks
        em.role IN ('owner', 'admin')
      )
    )
  );

-- Only owner, admin, chair, and division_head can create tasks
-- Staff role is EXCLUDED from creating tasks
CREATE POLICY "Users can create tasks in their events"
  ON task_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members em ON em.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND em.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (em.invite_status = 'accepted' OR em.status = 'active')
      -- RESTRICTED: Only owner, admin, chair, and division_head can create tasks
      -- Staff members CANNOT create tasks
      AND em.role IN ('owner', 'admin', 'chair', 'division_head')
      -- Division heads can only create tasks in their own division
      AND (em.role IN ('owner', 'admin', 'chair') OR em.division_id = milestone_items.division_id)
    )
  );

-- Only owner, admin, chair, and division_head can update tasks
-- Staff can only update tasks assigned to them (via separate assigned user logic if needed)
CREATE POLICY "Users can update tasks in their events"
  ON task_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members em ON em.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND em.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (em.invite_status = 'accepted' OR em.status = 'active')
      -- Management roles can update any task
      AND (
        em.role IN ('owner', 'admin', 'chair', 'division_head')
        OR
        -- Staff can only update tasks assigned to them
        (em.role = 'staff' AND task_items.assigned_user_id = auth.uid())
      )
    )
  );

-- Only owner, admin, chair, and division_head can delete tasks
-- Staff CANNOT delete tasks
CREATE POLICY "Users can delete tasks in their events"
  ON task_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_members em ON em.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND em.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (em.invite_status = 'accepted' OR em.status = 'active')
      -- RESTRICTED: Only management roles can delete tasks
      AND em.role IN ('owner', 'admin', 'chair', 'division_head')
    )
  );

-- ============================================================================
-- TASK_COMMENTS POLICIES - FIXED TO USE event_members
-- ============================================================================

CREATE POLICY "Users can view comments on tasks they can access"
  ON task_comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM task_items ti
      JOIN milestone_sub_items ms ON ms.id = ti.sub_milestone_id
      JOIN milestone_items m ON m.id = ms.milestone_id
      JOIN event_sections es ON es.id = m.section_id
      JOIN event_members em ON em.event_id = es.event_id
      WHERE ti.id = task_comments.task_id
      AND em.user_id = auth.uid()
      -- FIXED: Use OR logic to include both invited and code-joined members
      AND (em.invite_status = 'accepted' OR em.status = 'active')
      AND (
        -- Administrators, owners and chairs can see all task comments in their events
        em.role IN ('owner', 'admin', 'chair')
        OR
        -- Division heads can see comments in their division
        (em.role = 'division_head' AND em.division_id = m.division_id)
        OR
        -- Regular members can only see comments on tasks assigned to them
        (em.role = 'staff' AND ti.assigned_user_id = auth.uid())
      )
    )
  );

-- ============================================================================
-- VERIFICATION QUERY
-- ============================================================================
-- Run this to verify the policies were created correctly:
/*
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename IN ('milestone_items', 'milestone_sub_items', 'task_items', 'task_comments')
ORDER BY tablename, policyname;
*/
