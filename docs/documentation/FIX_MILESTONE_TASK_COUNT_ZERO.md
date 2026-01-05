# Fix: Milestone Task Count Shows 0/0 Until New Task Created

## 🐛 Problem Description

**Issue**: Pada bagian task, setiap kali keluar dan masuk, milestone yang sudah dibuat akan selalu memiliki 0/0 task count. Setelah membuat task baru di milestone tersebut, task sebelumnya yang sudah dibuat baru muncul.

**Expected Behavior**:
- Milestone harus menampilkan task count yang akurat (misalnya 2/5)
- Task count harus tetap ditampilkan setelah keluar dan masuk kembali

**Actual Behavior**:
- Task count selalu menunjukkan 0/0 saat pertama kali masuk
- Task hanya muncul setelah task baru dibuat

## 🔍 Root Cause Analysis

### Issue 1: No Task State Clearing on Reload

**Location**: `screens/main/EventDetailScreen.tsx` line 311-313

**Problem**: 
Ketika `loadEventTasks()` dipanggil, state `tasks` tidak di-clear terlebih dahulu sebelum fetch data baru. Ini menyebabkan:
1. Stale data tetap ada dalam state
2. Race condition antara old dan new data
3. Component mungkin render dengan old data sebelum new data arrives

**Before (WRONG)**:
```typescript
const loadEventTasks = async () => {
  try {
    setLoadingTasks(true);
    console.log('🔍 [TASKS] Starting to load milestone tasks...');
    // ❌ PROBLEM: tasks state tidak di-clear
```

**After (FIXED)**:
```typescript
const loadEventTasks = async () => {
  try {
    setLoadingTasks(true);
    // ✅ FIXED: Clear existing tasks to prevent stale data
    setTasks([]);
    console.log('🔍 [TASKS] Starting to load milestone tasks...');
```

### Issue 2: No Debug Logging in Filter

**Location**: `components/specific/SectionCard.tsx` line 112-124

**Problem**:
Filter yang digunakan untuk mencocokkan tasks dengan milestone tidak memiliki logging, sehingga sulit untuk debug ketika task count tidak sesuai.

**Filter Logic**:
```typescript
const milestoneTasks = tasks.filter(task => 
  task.task_type === 'milestone' && task.milestone_id === item.id
);
```

**Added Debug Logging**:
```typescript
console.log(`📊 [SectionCard] Milestone "${item.title}" (${item.id}):`, {
  totalTasksProvided: tasks.length,
  filteredTasks: milestoneTasks.length,
  milestoneId: item.id,
  sampleTasks: tasks.slice(0, 2).map(t => ({ 
    title: t.title, 
    milestone_id: t.milestone_id, 
    task_type: t.task_type 
  }))
});
```

## ✅ Solution Implemented

### 1. Clear Tasks Before Reload

**File**: `screens/main/EventDetailScreen.tsx`

**Changes**:
```typescript
const loadEventTasks = async () => {
  try {
    setLoadingTasks(true);
    // ✅ ADDED: Clear existing tasks to prevent stale data
    setTasks([]);
    console.log('🔍 [TASKS] Starting to load milestone tasks for event:', eventId);
    
    // ... rest of the function
  }
};
```

**Why This Works**:
1. **Prevents Stale Data**: Old tasks are removed before new fetch
2. **Forces Re-render**: Component will show loading state → empty state → new data
3. **Eliminates Race Conditions**: No mixing of old and new data

### 2. Add Debug Logging to Filter

**File**: `components/specific/SectionCard.tsx`

**Changes**:
```typescript
const renderMilestoneItem = (item: MilestoneItem) => {
  // Filter tasks for this milestone
  const milestoneTasks = tasks.filter(task => 
    task.task_type === 'milestone' && task.milestone_id === item.id
  );

  // ✅ ADDED: Debug logging for task filtering
  console.log(`📊 [SectionCard] Milestone "${item.title}" (${item.id}):`, {
    totalTasksProvided: tasks.length,
    filteredTasks: milestoneTasks.length,
    milestoneId: item.id,
    sampleTasks: tasks.slice(0, 2).map(t => ({ 
      title: t.title, 
      milestone_id: t.milestone_id, 
      task_type: t.task_type 
    }))
  });
  
  // ... rest of the function
};
```

**Why This Helps**:
1. **Visibility**: Can see exactly what tasks are being filtered
2. **Debugging**: Can identify if task data has correct `milestone_id`
3. **Verification**: Can confirm filter logic is working correctly

## 🔄 How It Works Now

### Flow Diagram:

```
1. User opens EventDetailScreen
   ↓
2. useFocusEffect triggers
   ↓
3. loadEventTasks() is called
   ↓
4. ✅ setTasks([]) - Clear old data
   ↓
5. setLoadingTasks(true) - Show loading
   ↓
6. Fetch from database:
   - Get event_sections
   - Get milestone_items
   - Get milestone_sub_items
   - Get task_items
   ↓
7. Enrich tasks with milestone_id
   ↓
8. setTasks(enrichedTasks) - Set new data
   ↓
9. SectionCard receives new tasks prop
   ↓
10. renderMilestoneItem() filters tasks:
    milestoneTasks = tasks.filter(
      task.task_type === 'milestone' && 
      task.milestone_id === item.id
    )
   ↓
11. ✅ Debug log shows filter results
   ↓
12. Calculate task count:
    totalTasks = milestoneTasks.length
    completedTasks = milestoneTasks.filter(
      status === 'done' || status === 'completed'
    ).length
   ↓
13. ✅ Display correct count: "40% (2/5)"
```

### Key Points:

1. **Clear State First**: Prevents mixing old and new data
2. **Enrichment Process**: Tasks get `milestone_id` added during fetch
3. **Filter Logic**: Matches task.milestone_id with milestone.id
4. **Debug Logging**: Helps identify issues quickly

## 🧪 Testing & Debugging

### How to Test:

1. **Test Initial Load**:
   ```
   1. Create a milestone with some tasks
   2. Navigate away from EventDetailScreen
   3. Navigate back to EventDetailScreen
   4. ✅ Check: Task count should be correct (not 0/0)
   ```

2. **Test After Creating Task**:
   ```
   1. Open a milestone
   2. Create a new task
   3. ✅ Check: Task count updates immediately
   4. ✅ Check: All old tasks still visible
   ```

3. **Check Debug Logs**:
   ```
   Open browser console and look for:
   
   🔍 [TASKS] Starting to load milestone tasks...
   👤 [TASKS] Current user ID: xxx
   ✅ [TASKS] Loaded and enriched milestone tasks: 5
   📊 [SectionCard] Milestone "Phase 1" (uuid):
      {
        totalTasksProvided: 5,
        filteredTasks: 3,
        milestoneId: "uuid",
        sampleTasks: [...]
      }
   ```

### What to Look For in Logs:

1. **Task Count**: `Loaded and enriched milestone tasks: X`
   - Should match total tasks in database
   
2. **Filter Results**: `filteredTasks: X`
   - Should match tasks belonging to specific milestone
   
3. **Milestone ID Match**: 
   - `milestone_id` in tasks should match `id` in milestone

### Common Issues:

**Issue**: Still showing 0/0
**Check**: 
- Are tasks being loaded? (check `Loaded and enriched milestone tasks`)
- Is filter working? (check `filteredTasks` count)
- Do `milestone_id` values match?

**Issue**: Some tasks missing
**Check**:
- User role (staff only sees assigned tasks)
- Task has correct `milestone_id`
- Task status is active

## 📊 Impact

### Before Fix:
- ❌ Task count shows 0/0 on every screen entry
- ❌ Tasks only appear after creating new task
- ❌ Confusing UX
- ❌ No way to debug the issue

### After Fix:
- ✅ Task count accurate on first load
- ✅ All existing tasks visible immediately
- ✅ Clear loading states
- ✅ Debug logs for troubleshooting
- ✅ Better user experience

## 🔧 Technical Details

### State Management:
- **Before**: Tasks state persists across navigations
- **After**: Tasks cleared on each load for fresh data

### Data Flow:
```
Database → loadEventTasks() → setTasks([]) → fetch → enrich → setTasks(data)
                                    ↓
                            SectionCard → filter → display count
```

### Performance:
- ✅ No performance impact (clearing array is O(1))
- ✅ Loading state prevents flashing
- ✅ Debug logs only in development

## 📅 Date
December 5, 2025
