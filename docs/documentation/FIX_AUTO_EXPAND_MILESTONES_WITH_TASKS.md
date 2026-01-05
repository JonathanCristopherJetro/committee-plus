# Fix: Tasks Not Visible Until New Task Created (Auto-Expand Milestones)

## 🐛 Problem Description

**Issue**: Tasks yang sudah ada di milestone tidak muncul sampai user membuat task baru. UI menampilkan "No tasks yet" padahal ada tasks di database.

**Root Cause**: Milestones **collapsed by default** (tidak expanded), sehingga tasks tidak terlihat.

**User Experience**:
```
1. User membuka EventDetailScreen → Task tab
2. Melihat milestone "Video" dengan progress bar "0/0 tasks"
3. Klik "Show Tasks" → Muncul "No tasks yet"
4. ❌ PROBLEM: Padahal ada tasks di database, tapi tidak muncul
5. User create task baru
6. ✅ Suddenly: Task lama dan baru muncul semua
```

## 🔍 Root Cause Analysis

### Issue: Milestones Collapsed by Default

**Location**: `screens/main/EventDetailScreen.tsx`

**Line 73**:
```typescript
const [expandedMilestones, setExpandedMilestones] = useState<Set<string>>(new Set());
```

**Problem**:
- `expandedMilestones` initialized sebagai **empty Set**
- Berarti semua milestones start in **collapsed state**
- Tasks hanya render ketika milestone **expanded**

**Line 1909-1918** (Conditional Rendering):
```typescript
{isExpanded && (  // ← Only shows when expanded!
  <View style={styles.tasksSection}>
    {totalTasks === 0 ? (
      <View style={styles.noTasks}>
        <Text style={styles.noTasksText}>No tasks yet</Text>
      </View>
    ) : (
      milestoneTasks.map((task) => (
        // render tasks
      ))
    )}
  </View>
)}
```

### Why Tasks Appear After Creating New Task?

**Line 882-887** (After Task Creation):
```typescript
setExpandedMilestones(prev => {
  const newSet = new Set(prev);
  newSet.add(milestoneKey);  // ← Expands the milestone!
  return newSet;
});
```

**Flow**:
```
User creates new task
    ↓
Task creation handler runs
    ↓
setExpandedMilestones() adds milestone to expanded set
    ↓
Milestone becomes expanded
    ↓
✅ All tasks (old + new) now visible!
```

## ✅ Solution Implemented

### Auto-Expand Milestones with Tasks

**File**: `screens/main/EventDetailScreen.tsx`

**After Line 488** (in `loadEventTasks` function):

```typescript
setTasks(enrichedTasks);

// ✅ ADDED: Auto-expand milestones that have tasks
if (enrichedTasks.length > 0) {
  const milestonesWithTasks = new Set<string>();
  enrichedTasks.forEach(task => {
    if (task.milestone_id) {
      // Find the section for this milestone
      const section = sections.find(s => 
        s.type === 'milestone' && 
        (s as any).items?.some((item: any) => item.id === task.milestone_id)
      );
      
      if (section) {
        const milestoneKey = `${section.id}-${task.milestone_id}`;
        milestonesWithTasks.add(milestoneKey);
      }
    }
  });

  console.log('🔓 [TASKS] Auto-expanding milestones with tasks:', 
    milestonesWithTasks.size, Array.from(milestonesWithTasks));
  
  setExpandedMilestones(prev => {
    const newSet = new Set(prev);
    milestonesWithTasks.forEach(key => newSet.add(key));
    return newSet;
  });
}
```

### How It Works

**Logic**:
1. After loading tasks from database
2. Loop through all tasks
3. Find which milestones have tasks
4. Create milestone keys: `${sectionId}-${milestoneId}`
5. Add those keys to `expandedMilestones` Set
6. Milestones with tasks are now **auto-expanded**

**Milestone Key Format**:
```
Key: "section-uuid-milestone-uuid"
Example: "abc123-def456"
```

This key uniquely identifies a milestone within a section.

## 🔄 Complete Flow

### Before Fix:

```
1. User opens EventDetailScreen
   ↓
2. loadEventTasks() fetches 3 tasks
   ↓
3. setTasks([task1, task2, task3])
   ↓
4. expandedMilestones = Set() ← EMPTY!
   ↓
5. Milestone renders as COLLAPSED
   ↓
6. isExpanded = false
   ↓
7. ❌ Tasks section NOT rendered
   ↓
8. User sees: "0/0 tasks" or "No tasks yet"
```

### After Fix:

```
1. User opens EventDetailScreen
   ↓
2. loadEventTasks() fetches 3 tasks
   ↓
3. setTasks([task1, task2, task3])
   ↓
4. ✅ Auto-expand logic runs
   ↓
5. Find milestones: ["milestone-1", "milestone-2"]
   ↓
6. setExpandedMilestones(Set(["milestone-1", "milestone-2"]))
   ↓
7. Milestone renders as EXPANDED
   ↓
8. isExpanded = true
   ↓
9. ✅ Tasks section rendered
   ↓
10. User sees: All 3 tasks displayed!
```

## 🧪 Testing

### Test Case 1: Existing Tasks

**Steps**:
```
1. Create milestone "Phase 1" with 3 tasks
2. Navigate away from EventDetailScreen
3. Navigate back to EventDetailScreen → Task tab
```

**Before Fix**:
- ❌ Milestone collapsed
- ❌ Shows "0/0 tasks"
- ❌ Need to click "Show Tasks" manually

**After Fix**:
- ✅ Milestone auto-expanded
- ✅ Shows "0/3 tasks" or "1/3 tasks"
- ✅ All 3 tasks visible immediately

### Test Case 2: Empty Milestone

**Steps**:
```
1. Create milestone "Phase 2" with 0 tasks
2. Open EventDetailScreen → Task tab
```

**Expected**:
- ✅ Milestone stays collapsed (no tasks to show)
- ✅ User can manually expand to see "No tasks yet"

### Test Case 3: Multiple Milestones

**Steps**:
```
1. Create 3 milestones:
   - "Phase 1" with 2 tasks
   - "Phase 2" with 0 tasks
   - "Phase 3" with 5 tasks
2. Open EventDetailScreen → Task tab
```

**Expected**:
- ✅ "Phase 1" auto-expanded (has 2 tasks)
- ✅ "Phase 2" collapsed (no tasks)
- ✅ "Phase 3" auto-expanded (has 5 tasks)

### Test Case 4: Create New Task

**Steps**:
```
1. Open expanded milestone with 2 tasks
2. Create task #3
```

**Expected**:
- ✅ Milestone stays expanded
- ✅ New task appears immediately
- ✅ Count updates: 0/2 → 0/3

## 📊 Impact

### Before Fix:
- ❌ Tasks hidden until user manually expands
- ❌ Confusing UX - "No tasks yet" when tasks exist
- ❌ Extra click required to see tasks
- ❌ Inconsistent: Creating task shows all tasks

### After Fix:
- ✅ Tasks visible immediately on load
- ✅ Clear UX - Can see tasks right away
- ✅ No extra clicks needed
- ✅ Consistent behavior
- ✅ Better discoverability

## 🔧 Technical Details

### State Management:

**expandedMilestones Type**:
```typescript
const [expandedMilestones, setExpandedMilestones] = useState<Set<string>>(new Set());
```

- Uses `Set` for O(1) lookup
- Keys format: `${sectionId}-${milestoneId}`
- Persists during navigation (within same screen session)

### Performance:

- ✅ Efficient: Only expands milestones with tasks
- ✅ No unnecessary renders
- ✅ Set operations are O(1)

### Debug Logging:

```javascript
console.log('🔓 [TASKS] Auto-expanding milestones with tasks:', 
  milestonesWithTasks.size, Array.from(milestonesWithTasks));
```

Look for this log to verify auto-expand is working.

## 🎯 User Experience Improvement

### Before:
```
📱 Screen Opens
└── Milestone "Video" (collapsed)
    └── Progress: 0/0 tasks
    └── [Show Tasks button]
        └── Click → "No tasks yet" ❌
```

### After:
```
📱 Screen Opens
└── Milestone "Video" (✅ auto-expanded!)
    ├── Progress: 0/3 tasks
    └── ✅ Task 1: "Edit intro"
    └── ✅ Task 2: "Add music"
    └── ✅ Task 3: "Export video"
```

## 📅 Date
December 5, 2025

## 🔗 Related Fixes
- FIX_MILESTONE_TASK_COUNT_ZERO.md - Clear tasks before reload
- Both fixes work together for optimal task visibility
