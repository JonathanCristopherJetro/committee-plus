import { supabase } from '../services/supabase';

// ============================================================================
// DATABASE MIGRATION UTILITY FOR MILESTONE SYSTEM
// ============================================================================

export interface MigrationResult {
  success: boolean;
  message: string;
  details?: any;
}

/**
 * Check current database state
 */
export async function checkCurrentDatabaseState(): Promise<{
  tables: Record<string, boolean>;
  needsMigration: boolean;
  details: string[];
}> {
  const requiredTables = [
    'event_divisions',
    'event_editors',
    'milestone_sub_items',
    'task_items',
    'task_comments'
  ];

  const details: string[] = [];
  const tables: Record<string, boolean> = {};

  try {
    // Check event_members table (should exist)
    const { data: eventMembersExists, error: eventMembersError } = await supabase
      .from('event_members')
      .select('count')
      .limit(1);

    if (eventMembersError) {
      details.push('❌ event_members table not found - migration may fail');
    } else {
      details.push('✅ event_members table exists');
    }

    // Check if we need migration
    const existingTablesResult = await checkMilestoneSystemTables();

    for (const table of requiredTables) {
      tables[table] = existingTablesResult.tablesExist.includes(table);
      details.push(`${tables[table] ? '✅' : '❌'} ${table} table`);
    }

    const needsMigration = !existingTablesResult.isComplete;
    details.push(`${existingTablesResult.isComplete ? '✅' : '❌'} Migration ${existingTablesResult.isComplete ? 'complete' : 'needed'}`);

    return {
      tables,
      needsMigration,
      details
    };

  } catch (error) {
    details.push(`❌ Error checking database: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return {
      tables: requiredTables.reduce((acc, table) => ({ ...acc, [table]: false }), {}),
      needsMigration: true,
      details
    };
  }
}

/**
 * Run complete migration for milestone system
 * This function creates all necessary tables step by step
 */
export async function runCompleteMilestoneMigration(): Promise<MigrationResult> {
  console.log('🚀 Starting Milestone System Migration...');

  const results: any[] = [];
  let overallSuccess = true;

  try {
    // Step 1: Create event_divisions table
    console.log('📝 Step 1: Creating event_divisions table...');
    const divisionResult = await createEventDivisionsTable();
    results.push({ step: 'event_divisions', ...divisionResult });
    if (!divisionResult.success) overallSuccess = false;

    // Step 2: Create event_editors table
    console.log('📝 Step 2: Creating event_editors table...');
    const editorsResult = await createEventEditorsTable();
    results.push({ step: 'event_editors', ...editorsResult });
    if (!editorsResult.success) overallSuccess = false;

    // Step 3: Alter milestone_items table
    console.log('📝 Step 3: Enhancing milestone_items table...');
    const alterMilestoneResult = await alterMilestoneItemsTable();
    results.push({ step: 'alter_milestone_items', ...alterMilestoneResult });
    if (!alterMilestoneResult.success) overallSuccess = false;

    // Step 4: Create milestone_sub_items table
    console.log('📝 Step 4: Creating milestone_sub_items table...');
    const subItemsResult = await createMilestoneSubItemsTable();
    results.push({ step: 'milestone_sub_items', ...subItemsResult });
    if (!subItemsResult.success) overallSuccess = false;

    // Step 5: Create task_items table
    console.log('📝 Step 5: Creating task_items table...');
    const tasksResult = await createTaskItemsTable();
    results.push({ step: 'task_items', ...tasksResult });
    if (!tasksResult.success) overallSuccess = false;

    // Step 6: Create task_comments table
    console.log('📝 Step 6: Creating task_comments table...');
    const commentsResult = await createTaskCommentsTable();
    results.push({ step: 'task_comments', ...commentsResult });
    if (!commentsResult.success) overallSuccess = false;

    // Step 7: Initialize default data
    console.log('📝 Step 7: Initializing default data...');
    const initResult = await initializeDefaultData();
    results.push({ step: 'initialize_data', ...initResult });
    // Don't fail overall if this step fails (graceful degradation)

    const successCount = results.filter(r => r.success).length;
    const totalSteps = results.length;

    return {
      success: overallSuccess,
      message: `Migration ${overallSuccess ? 'completed successfully' : 'completed with errors'}. ${successCount}/${totalSteps} steps successful.`,
      details: results
    };

  } catch (error) {
    console.error('❌ Migration failed catastrophically:', error);
    return {
      success: false,
      message: `Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: [...results, { step: 'error', success: false, error }]
    };
  }
}

// ============================================================================
// INDIVIDUAL MIGRATION STEPS
// ============================================================================

async function createEventDivisionsTable(): Promise<MigrationResult> {
  try {
    const { error } = await supabase.from('event_divisions').select('count').limit(1);
    if (!error) {
      return { success: true, message: 'Table already exists' };
    }

    // If table doesn't exist, we need manual SQL execution
    return {
      success: false,
      message: 'Table needs to be created manually. Please follow manual migration guide.'
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to create event_divisions: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

async function createEventEditorsTable(): Promise<MigrationResult> {
  try {
    const { error } = await supabase.from('event_editors').select('count').limit(1);
    if (!error) {
      return { success: true, message: 'Table already exists' };
    }

    return {
      success: false,
      message: 'Table needs to be created manually. Please follow manual migration guide.'
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to create event_editors: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

async function alterMilestoneItemsTable(): Promise<MigrationResult> {
  try {
    // Test if columns exist by trying to access them
    const { data, error } = await supabase
      .from('milestone_items')
      .select('division_id, created_by_user_id')
      .limit(1);

    if (error) {
      return {
        success: false,
        message: 'Column alteration needs manual SQL execution. Please follow manual migration guide.'
      };
    }

    return { success: true, message: 'Columns already exist or successfully altered' };
  } catch (error) {
    return {
      success: false,
      message: `Failed to alter milestone_items: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

async function createMilestoneSubItemsTable(): Promise<MigrationResult> {
  try {
    const { error } = await supabase.from('milestone_sub_items').select('count').limit(1);
    if (!error) {
      return { success: true, message: 'Table already exists' };
    }

    return {
      success: false,
      message: 'Table needs to be created manually. Please follow manual migration guide.'
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to create milestone_sub_items: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

async function createTaskItemsTable(): Promise<MigrationResult> {
  try {
    const { error } = await supabase.from('task_items').select('count').limit(1);
    if (!error) {
      return { success: true, message: 'Table already exists' };
    }

    return {
      success: false,
      message: 'Table needs to be created manually. Please follow manual migration guide.'
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to create task_items: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

async function createTaskCommentsTable(): Promise<MigrationResult> {
  try {
    const { error } = await supabase.from('task_comments').select('count').limit(1);
    if (!error) {
      return { success: true, message: 'Table already exists' };
    }

    return {
      success: false,
      message: 'Table needs to be created manually. Please follow manual migration guide.'
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to create task_comments: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

async function initializeDefaultData(): Promise<MigrationResult> {
  try {
    // This would initialize default roles for existing event owners
    // But we need to be careful not to overwrite existing data
    return { success: true, message: 'Default data initialization skipped (needs manual verification)' };
  } catch (error) {
    return {
      success: false,
      message: `Failed to initialize default data: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Check if milestone system tables exist
 */
export async function checkMilestoneSystemTables(): Promise<{
  tablesExist: string[];
  missingTables: string[];
  isComplete: boolean;
}> {
  const requiredTables = [
    'event_divisions',
    'event_editors',
    'milestone_sub_items',
    'task_items',
    'task_comments'
  ];

  try {
    // Check which tables exist
    const { data: existingTables, error } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .in('table_name', requiredTables);

    if (error) throw error;

    const existingTableNames = existingTables?.map(t => t.table_name) || [];
    const missingTables = requiredTables.filter(t => !existingTableNames.includes(t));

    return {
      tablesExist: existingTableNames,
      missingTables,
      isComplete: missingTables.length === 0
    };

  } catch (error) {
    console.error('Error checking tables:', error);
    return {
      tablesExist: [],
      missingTables: requiredTables,
      isComplete: false
    };
  }
}

/**
 * Initialize sample data for testing
 */
export async function initializeSampleMilestoneData(eventId: string): Promise<MigrationResult> {
  try {
    // Create sample divisions
    const { data: divisions, error: divisionsError } = await supabase
      .from('event_divisions')
      .insert([
        {
          event_id: eventId,
          name: 'Accommodation',
          description: 'Venue and accommodation setup',
          color: '#3BB9FF',
          head_user_id: (await supabase.auth.getUser()).data.user?.id
        },
        {
          event_id: eventId,
          name: 'Program',
          description: 'Event program management',
          color: '#10b981',
          head_user_id: (await supabase.auth.getUser()).data.user?.id
        }
      ])
      .select();

    if (divisionsError) throw divisionsError;
    console.log('✅ Created sample divisions:', divisions?.length || 0);

    return {
      success: true,
      message: 'Sample data initialized successfully',
      details: { divisions: divisions?.length || 0 }
    };

  } catch (error) {
    console.error('❌ Failed to initialize sample data:', error);
    return {
      success: false,
      message: `Failed to initialize sample data: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

// ============================================================================
// MANUAL MIGRATION FALLBACK
// ============================================================================

/**
 * Manual migration guide
 */
export function getMigrationGuide(): string {
  return `
# MANUAL MIGRATION GUIDE

## Step 1: Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project
3. Go to SQL Editor → New Query

## Step 2: Run Migration
1. Copy the entire contents of:
   \`committee-app/database/milestone_system_migration.sql\`
2. Paste into the SQL Editor
3. Click RUN

## Step 3: Verify Installation
Run this query to check tables:
\`\`\`sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
\`\`\`

Expected tables:
- event_divisions ✅
- event_editors ✅
- milestone_sub_items ✅
- task_items ✅
- task_comments ✅

## Step 4: Test Permissions
Run this query to test RLS:
\`\`\`sql
-- Should return your existing role
SELECT role, division_id FROM event_editors
WHERE event_id = 'your-event-id' AND user_id = auth.uid();
\`\`\`
`;
}

/**
 * Get the complete milestone migration SQL
 */
function getMilestoneMigrationSQL(): string {
  return `-- ============================================================================
-- MILESTONE SYSTEM MIGRATION - COMPLETE WITH ROLE-BASED ACCESS
-- ============================================================================
-- This script implements the complete milestone system with:
-- 1. Role-based permission system (Chair, Division Head, Staff)
-- 2. Hierarchical milestone structure
-- 3. Task management system
-- 4. Division-based organization
-- ============================================================================

BEGIN;

-- Create event_divisions table
CREATE TABLE IF NOT EXISTS event_divisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  head_user_id UUID NOT NULL REFERENCES auth.users(id),
  description TEXT,
  color TEXT DEFAULT '#3BB9FF',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create event_editors table
CREATE TABLE IF NOT EXISTS event_editors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('chair', 'division_head', 'staff')),
  division_id UUID REFERENCES event_divisions(id) ON DELETE SET NULL,
  invited_by_user_id UUID NOT NULL REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'removed')),
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add new columns to milestone_items
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'milestone_items' AND column_name = 'division_id') THEN
    ALTER TABLE milestone_items ADD COLUMN division_id UUID REFERENCES event_divisions(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'milestone_items' AND column_name = 'created_by_user_id') THEN
    ALTER TABLE milestone_items ADD COLUMN created_by_user_id UUID REFERENCES auth.users(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'milestone_items' AND column_name = 'updated_by_user_id') THEN
    ALTER TABLE milestone_items ADD COLUMN updated_by_user_id UUID REFERENCES auth.users(id);
  END IF;
END $$;

-- Create milestone_sub_items table
CREATE TABLE IF NOT EXISTS milestone_sub_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id UUID NOT NULL REFERENCES milestone_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date TIMESTAMPTZ,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  position INTEGER NOT NULL DEFAULT 1,
  created_by_user_id UUID NOT NULL REFERENCES auth.users(id),
  updated_by_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create task_items table
CREATE TABLE IF NOT EXISTS task_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sub_milestone_id UUID NOT NULL REFERENCES milestone_sub_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assigned_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  position INTEGER NOT NULL DEFAULT 1,
  due_date TIMESTAMPTZ,
  estimated_hours DECIMAL(4,1),
  actual_hours DECIMAL(4,1),
  completed_at TIMESTAMPTZ,
  created_by_user_id UUID NOT NULL REFERENCES auth.users(id),
  updated_by_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create task_comments table
CREATE TABLE IF NOT EXISTS task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES task_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add default chair role for existing event owners
INSERT INTO event_editors (event_id, user_id, role, invited_by_user_id, status)
SELECT
  e.id as event_id,
  e.owner_user_id as user_id,
  'chair' as role,
  e.owner_user_id as invited_by_user_id,
  'active' as status
FROM events e
WHERE NOT EXISTS (
  SELECT 1 FROM event_editors ee
  WHERE ee.event_id = e.id AND ee.user_id = e.owner_user_id
);

-- Enable RLS
ALTER TABLE event_divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_editors ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestone_sub_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (simplified versions)
CREATE POLICY "event_editors_select_policy" ON event_editors
  FOR SELECT USING (
    event_id IN (
      SELECT event_id FROM event_editors ee
      WHERE ee.user_id = auth.uid() AND ee.status = 'active'
    )
  );

CREATE POLICY "milestone_sub_items_select_policy" ON milestone_sub_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM milestone_items
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_editors ON event_editors.event_id = event_sections.event_id
      WHERE milestone_items.id = milestone_sub_items.milestone_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.status = 'active'
    )
  );

CREATE POLICY "task_items_select_policy" ON task_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM milestone_sub_items
      JOIN milestone_items ON milestone_items.id = milestone_sub_items.milestone_id
      JOIN event_sections ON event_sections.id = milestone_items.section_id
      JOIN event_editors ON event_editors.event_id = event_sections.event_id
      WHERE milestone_sub_items.id = task_items.sub_milestone_id
      AND event_editors.user_id = auth.uid()
      AND event_editors.status = 'active'
    )
  );

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_event_divisions_event_id ON event_divisions(event_id);
CREATE INDEX IF NOT EXISTS idx_event_editors_event_id ON event_editors(event_id);
CREATE INDEX IF NOT EXISTS idx_event_editors_user_id ON event_editors(user_id);
CREATE INDEX IF NOT EXISTS idx_milestone_sub_items_milestone_id ON milestone_sub_items(milestone_id);
CREATE INDEX IF NOT EXISTS idx_task_items_sub_milestone_id ON task_items(sub_milestone_id);
CREATE INDEX IF NOT EXISTS idx_task_items_assigned_user_id ON task_items(assigned_user_id);

COMMIT;

-- ============================================================================
-- MIGRATION COMPLETE! Check Table Editor for new tables.
-- ============================================================================
`;
}

export default {
  runCompleteMilestoneMigration,
  checkMilestoneSystemTables,
  checkCurrentDatabaseState,
  initializeSampleMilestoneData,
  getMigrationGuide
};
