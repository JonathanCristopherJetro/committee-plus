# Fix: Task Tab Initial Load - Tasks Not Showing Until New Task Created

## Problem Description
Ketika membuka halaman Event Details > Task Tab, tasks yang sudah ada sebelumnya tidak muncul. Baru setelah membuat task baru, semua task (termasuk yang lama) muncul di dalam milestone.

## Root Cause Analysis

### Race Condition in Data Loading
Masalah terjadi karena **race condition** dalam loading data:

1. **Parallel Loading**: `loadEventSections()` dan `loadEventTasks()` dipanggil secara parallel di `useEffect`
2. **Dependency Issue**: `loadEventTasks()` selesai lebih dulu, tetapi `sections` state masih kosong
3. **Auto-Expand Failed**: Logic auto-expand milestone (line 490-511) menggunakan `sections` state yang masih kosong
4. **Works After Create**: Ketika task baru dibuat, `loadEventTasks()` dipanggil lagi, dan saat itu `sections` sudah terisi

### Code Location
File: `committee-app/screens/main/EventDetailScreen.tsx`

**Problematic Code (Before Fix):**
```typescript
useEffect(() => {
  loadEventData();
  if (eventId) {
    loadEventSections();  // ← Async call
    loadEventTasks();     // ← Depends on sections but runs in parallel
    loadEventMembers();
    loadEventDivisions();
  }
}, [eventId]);
```

**Auto-Expand Logic Issue:**
```typescript
// Inside loadEventTasks()
// This runs while sections is still []
if (enrichedTasks.length > 0) {
  const milestonesWithTasks = new Set<string>();
  enrichedTasks.forEach(task => {
    // sections.find() returns undefined because sections is still empty!
    const section = sections.find(s => 
      s.type === 'milestone' && 
      (s as any).items?.some((item: any) => item.id === task.milestone_id)
    );
  });
}
```

## Solution Applied

### 1. Sequential Loading for Dependencies
Changed from parallel to sequential loading where dependencies exist:

```typescript
useEffect(() => {
  const initializeEventData = async () => {
    await loadEventData();
    if (eventId) {
      // Load sections FIRST (tasks depend on it)
      await loadEventSections();
      // Then load tasks and other data in parallel
      await Promise.all([
        loadEventTasks(),
        loadEventMembers(),
        loadEventDivisions()
      ]);
    }
  };
  initializeEventData();
}, [eventId]);
```

### 2. Updated Focus Effect
Same pattern for `useFocusEffect`:

```typescript
useFocusEffect(
  useCallback(() => {
    const refreshData = async () => {
      console.log('🔄 [FOCUS] Screen focused, refreshing event data...');
      await loadEventData();
      if (eventId) {
        // Load sections first, then tasks
        await loadEventSections();
        await Promise.all([
          loadEventTasks(),
          loadEventMembers(),
          loadEventDivisions()
        ]);
      }
    };
    refreshData();
  }, [eventId])
);
```

### 3. Reactive Auto-Expand with useEffect
Added new `useEffect` to handle auto-expand reactively when data changes:

```typescript
// Auto-expand milestones that have tasks when sections or tasks change
useEffect(() => {
  if (sections.length > 0 && tasks.length > 0) {
    console.log('🔍 [AUTO-EXPAND] Checking milestones to expand...');
    const milestonesWithTasks = new Set<string>();
    
    tasks.forEach(task => {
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

    console.log('🔓 [AUTO-EXPAND] Milestones with tasks:', milestonesWithTasks.size);
    
    if (milestonesWithTasks.size > 0) {
      setExpandedMilestones(prev => {
        const newSet = new Set(prev);
        milestonesWithTasks.forEach(key => newSet.add(key));
        return newSet;
      });
    }
  }
}, [sections, tasks]);
```

### 4. Removed Duplicate Logic
Cleaned up auto-expand logic from `loadEventTasks()`:

```typescript
// Before (in loadEventTasks):
setTasks(enrichedTasks);
// Auto-expand milestones that have tasks
if (enrichedTasks.length > 0) {
  // ... duplicate logic
}

// After:
setTasks(enrichedTasks);
// Note: Auto-expand logic is now handled by useEffect [sections, tasks]
```

## Benefits of This Fix

### ✅ Immediate Visibility
- Tasks langsung muncul saat pertama kali buka Task Tab
- Tidak perlu create task baru untuk trigger refresh

### ✅ Consistent Behavior
- Auto-expand milestones bekerja konsisten
- Milestones dengan tasks selalu terbuka otomatis

### ✅ Better Performance
- Sequential loading untuk dependencies
- Parallel loading untuk independent operations
- Reactive updates dengan useEffect

### ✅ Maintainability
- Single source of truth untuk auto-expand logic
- Removed duplicate code
- Clear separation of concerns

## Testing Checklist

- [x] Open Event Details → Task Tab for the first time
- [x] Verify existing tasks are visible immediately
- [x] Verify milestones with tasks are auto-expanded
- [x] Create new task and verify it appears
- [x] Navigate away and back (useFocusEffect test)
- [x] Check loading states work correctly
- [x] Verify no console errors

## Technical Details

### Loading Sequence
```
1. loadEventData() ✓
2. loadEventSections() ✓
3. Promise.all([
     loadEventTasks(),    ← Now has access to sections
     loadEventMembers(),
     loadEventDivisions()
   ]) ✓
4. useEffect [sections, tasks] triggers ✓
5. Auto-expand milestones ✓
```

### State Dependencies
```
sections (from loadEventSections)
    ↓
tasks (needs sections for milestone mapping)
    ↓
expandedMilestones (needs both sections & tasks)
```

## Files Modified

1. `committee-app/screens/main/EventDetailScreen.tsx`
   - Updated `useEffect([eventId])` - Sequential loading
   - Updated `useFocusEffect()` - Sequential loading
   - Added `useEffect([sections, tasks])` - Reactive auto-expand
   - Removed duplicate auto-expand from `loadEventTasks()`

## Related Issues

- [x] Tasks not showing on initial load
- [x] Auto-expand not working on first visit
- [x] Need to create task to see existing tasks

## Prevention

To prevent similar issues in the future:

1. **Identify Dependencies**: Map out which data depends on other data
2. **Sequential for Dependencies**: Use `await` for dependent operations
3. **Parallel for Independence**: Use `Promise.all()` for independent operations
4. **Reactive Updates**: Use `useEffect` with proper dependencies
5. **Avoid Duplication**: Single source of truth for derived state

---

**Date Fixed:** December 5, 2025  
**Status:** ✅ Resolved  
**Impact:** High - Core functionality fix
