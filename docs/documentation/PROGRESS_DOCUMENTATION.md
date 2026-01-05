# 📱 Committee+ Event Management App - Progress Documentation

**Last Updated:** 24 November 2025 (Post-Pull Update)  
**Version:** 1.1.0  
**Branch:** Development  
**Status:** ✅ Active Development with Milestone Integration

---

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack & Architecture](#tech-stack--architecture)
3. [Recent Updates & Improvements](#recent-updates--improvements)
4. [Feature Implementation Status](#feature-implementation-status)
5. [Database Schema & Structure](#database-schema--structure)
6. [UI/UX Design System](#uiux-design-system)
7. [Navigation Flow](#navigation-flow)
8. [Authentication & Security](#authentication--security)
9. [Known Issues & Fixes](#known-issues--fixes)
10. [Next Steps & Roadmap](#next-steps--roadmap)

---

## 🎯 Project Overview

**Committee+** adalah aplikasi mobile untuk manajemen event komite yang dibangun dengan React Native Expo. Aplikasi ini memfasilitasi kolaborasi tim dalam mengelola event secara efisien dengan fitur-fitur lengkap untuk manajemen tugas, anggota, divisi, milestone, dan dokumentasi.

### Tujuan Aplikasi
- 📅 Manajemen event yang terorganisir dan efisien
- 👥 Kolaborasi tim yang seamless dengan sistem role-based
- ✅ Task management dengan assignment dan tracking
- 📊 Real-time progress monitoring dan activity logs
- 🎨 User interface yang modern, clean, dan minimalist

### Target Users
- Ketua panitia event
- Kepala divisi
- Staff/anggota panitia
- Tim organizer yang membutuhkan koordinasi terstruktur

---

## 🛠️ Tech Stack & Architecture

### Frontend Framework
```json
{
  "react": "19.1.0",
  "react-native": "0.81.5",
  "expo": "~54.0.0",
  "typescript": "^5.3.0"
}
```

### Core Libraries
| Library | Version | Purpose |
|---------|---------|---------|
| `@react-navigation/native` | ^6.1.18 | Navigation & routing |
| `@react-navigation/native-stack` | ^6.11.0 | Stack navigation |
| `@react-navigation/bottom-tabs` | ^6.6.1 | Bottom tab navigation |
| `@supabase/supabase-js` | ^2.45.0 | Backend & database |
| `expo-linear-gradient` | ^15.0.7 | Gradient UI elements |
| `@expo/vector-icons` | ^15.0.3 | Icon library |
| `react-native-safe-area-context` | ~5.6.0 | Safe area handling |

### Backend & Database
- **Supabase** - PostgreSQL database with Row Level Security (RLS)
- **Authentication** - Email/Password + Google OAuth
- **Storage** - File upload & management
- **Real-time** - Live data synchronization

### Development Tools
- TypeScript untuk type safety
- Expo CLI untuk development
- Git untuk version control
- ESLint & Prettier untuk code quality

---

## 🚀 Recent Updates & Improvements

### ✨ Latest Features (November 2025)

#### 1. **CreateTaskModal Redesign** ✅
**Status:** COMPLETED  
**Date:** 24 November 2025

**Changes Made:**
- ❌ **Removed:** Gradient header dengan warna-warni
- ❌ **Removed:** Colorful chips untuk status/priority (hijau, kuning, merah)
- ❌ **Removed:** Complex input wrappers dengan icons di dalam
- ❌ **Removed:** Date card dengan icon circles dan shadows
- ✅ **Added:** Simple white background dengan border tipis
- ✅ **Added:** Clean header dengan plain buttons
- ✅ **Added:** Minimalist input fields (border #DDD)
- ✅ **Added:** Blue selection state untuk buttons (#5D5FEF)
- ✅ **Added:** Simple division & staff selection UI

**Design Principles:**
```css
Background: #FFFFFF (White)
Borders: #DDDDDD, #EEEEEE, #F0F0F0 (Light Gray)
Text: #333333 (Dark Gray)
Primary/Selected: #5D5FEF (Blue)
```

**Code Example:**
```tsx
// Simple Option Button
<TouchableOpacity
  style={[
    styles.optionButton,
    status === option.value && styles.optionButtonSelected
  ]}
>
  <Text style={[
    styles.optionButtonText,
    status === option.value && styles.optionButtonTextSelected
  ]}>
    {option.label}
  </Text>
</TouchableOpacity>
```

#### 2. **Navigation Serialization Fix** ✅
**Status:** COMPLETED  
**Issue:** Warning "Non-serializable values were found in navigation state"

**Problem:**
```tsx
// ❌ Before - Passing functions as params
navigation.navigate('TeamMemberDetail', {
  onChangeRole: async () => { ... } // Function tidak bisa di-serialize
});
```

**Solution:**
```tsx
// ✅ After - Passing only serializable data
navigation.navigate('TeamMemberDetail', {
  eventId: eventId, // String ID saja
});

// Auto-refresh menggunakan useFocusEffect
useFocusEffect(
  React.useCallback(() => {
    loadTeamData();
  }, [eventId])
);
```

**Files Modified:**
- `RoleTab.tsx` - Removed callback functions dari navigation params
- `TeamMemberDetailScreen.tsx` - Direct Supabase calls
- `DivisionSelectionScreen.tsx` - Updated untuk handle division assignment
- `EventDetailScreen.tsx` - Auto-refresh dengan useFocusEffect

#### 3. **Waiting List "Unknown User" Fix** ✅
**Status:** COMPLETED  
**Issue:** Pending members menampilkan "Unknown User" atau "No name"

**Problem:**
```tsx
// ❌ Before - Mencoba fetch kolom 'email' yang tidak ada
const { data: profiles } = await supabase
  .from('profiles')
  .select('id, email, avatar_url') // email kolom tidak ada!
```

**Solution:**
```tsx
// ✅ After - Menggunakan full_name dengan fallback chain
const { data: profiles } = await supabase
  .from('profiles')
  .select('id, full_name, avatar_url, phone')
  .in('id', userIds);

// Fallback chain untuk display name
email: profile?.full_name || profile?.phone || 'Pending User'
```

**Files Modified:**
- `RoleTab.tsx` - Updated waiting list query

#### 4. **Floating Action Button (FAB) on Task Tab** ✅
**Status:** COMPLETED  
**Purpose:** Mempermudah user untuk create task langsung dari task list

**Implementation:**
```tsx
// FAB Component
{activeTab === 'Task' && (canEdit || isOwner) && (
  <TouchableOpacity 
    style={styles.fab}
    onPress={() => setShowCreateTaskModal(true)}
  >
    <LinearGradient
      colors={[COLORS.primary, COLORS.secondary]}
      style={styles.fabGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <Ionicons name="add" size={32} color="#FFF" />
    </LinearGradient>
  </TouchableOpacity>
)}
```

**Styling:**
```typescript
fab: {
  position: 'absolute',
  bottom: 36,  // SPACING.xl + SPACING.md
  right: 24,   // SPACING.xl
  width: 64,
  height: 64,
  borderRadius: 32,
  elevation: 8,
  shadowOpacity: 0.3,
  zIndex: 1000,
}
```

**Features:**
- ✅ Gradient blue button (primary → secondary)
- ✅ Fixed position di bottom-right
- ✅ Hanya muncul di Task tab
- ✅ Hanya visible untuk user dengan edit permission
- ✅ Opens CreateTaskModal on press
- ✅ Removed old "Create Task" button dari tengah screen

#### 5. **Milestone-Based Task Organization** ✅ **NEW!**
**Status:** COMPLETED  
**Date:** 24 November 2025

**Major Update:** Tasks kini diorganisir berdasarkan Milestones untuk struktur yang lebih baik!

**What's New:**
1. **AddMilestoneTaskModal Component**
   - Modal khusus untuk menambah task di bawah milestone
   - Integrasi dengan `task_items` table (bukan `tasks` table)
   - Automatic linking ke `sub_milestone_id`
   - Required assignment (minimal 1 assignee)

2. **Task Tab Restructure**
   - Tasks sekarang tampil di dalam milestone sections
   - Expandable milestone cards
   - Visual hierarchy: Milestone → Sub-milestones → Tasks
   - Cleaner organization dan better context

**Visual Comparison:**

**Before (Flat Task List):**
```
╔════════════════════════════════╗
║  TASK TAB                      ║
╠════════════════════════════════╣
║  ✓ Task 1 - General            ║
║  ○ Task 2 - For milestone?     ║
║  ○ Task 3 - General            ║
║  ✓ Task 4 - Sub-milestone?     ║
║  ○ Task 5 - ???                ║
╚════════════════════════════════╝
❌ No context or grouping
❌ Hard to track milestone progress
❌ Unclear task relationships
```

**After (Milestone-Organized):**
```
╔════════════════════════════════╗
║  TASK TAB                      ║
╠════════════════════════════════╣
║  📋 General Tasks (2)          ║
║    ✓ Task 1                    ║
║    ○ Task 3                    ║
║                                ║
║  🎯 Milestone 1: Launch (3) ▼  ║
║    📌 Sub-milestone 1.1        ║
║       ○ Task A [John]          ║
║       ○ Task B [Jane]          ║
║    📌 Sub-milestone 1.2        ║
║       ✓ Task C [Mike]          ║
║                                ║
║  🎯 Milestone 2: Marketing ▶   ║
╚════════════════════════════════╝
✅ Clear context and hierarchy
✅ Easy milestone progress tracking
✅ Expandable/collapsible sections
✅ Visual task grouping
```

3. **Dual Task System**
   - **General Tasks:** Dari `tasks` table (independent)
   - **Milestone Tasks:** Dari `task_items` table (linked to milestones)
   - Both types supported seamlessly

**Implementation Details:**
```tsx
// EventDetailScreen.tsx - New States
const [expandedMilestones, setExpandedMilestones] = useState<Set<string>>(new Set());
const [milestoneIdForTask, setMilestoneIdForTask] = useState<string | null>(null);
const [showMilestoneTaskModal, setShowMilestoneTaskModal] = useState(false);

// Helper to get tasks for specific milestone
const getTasksForMilestone = (milestone?: any) => {
  if (!milestone) return [];
  return tasks.filter(task =>
    task.task_type === 'milestone' &&
    task.sub_milestone_title === milestone.title
  );
};
```

**Database Structure:**
```typescript
// task_items table (for milestone tasks)
{
  id: UUID,
  title: TEXT,
  description: TEXT,
  status: TaskStatus,
  priority: TaskPriority,
  due_date: TIMESTAMPTZ,
  assigned_user_id: UUID,  // Required!
  sub_milestone_id: UUID,  // Links to milestone_sub_items
}
```

**UI Changes:**
- Task tab now shows milestones as collapsible sections
- Each milestone displays its task count
- Click milestone to expand and see associated tasks
- Add task button appears under each expanded milestone
- Visual indicator for milestone expansion state

**Files Modified:**
- ✅ `EventDetailScreen.tsx` - Task loading logic updated
- ✅ `AddMilestoneTaskModal.tsx` - NEW component created
- ✅ `CreateTaskModal.tsx` - Added `milestoneId` support (optional)

#### 6. **Event Permissions System Update** ✅
**Status:** COMPLETED  
**File:** `utils/permissions.ts`

**Features:**
```typescript
interface EventPermissions {
  isOwner: boolean;
  isEditor: boolean;
  role: UserRole | null;
  canInvite: boolean;
  canEditSettings: boolean;
}

type UserRole = 'owner' | 'chair' | 'division_head' | 'staff';
```

**Permission Checks:**
- Owner dapat full control
- Chair dapat invite & edit settings
- Division Head dapat manage division members
- Staff read-only dengan limited actions

---

## 📊 Feature Implementation Status

### ✅ Completed Features

#### Authentication & User Management
- [x] Email/Password authentication
- [x] Google OAuth integration
- [x] User registration dengan profile creation
- [x] Password reset functionality
- [x] Profile management (nama, avatar, phone, bio)
- [x] Persistent login sessions
- [x] Secure logout

#### Event Management
- [x] Create new events
- [x] Event detail view dengan tabs
- [x] Edit event information
- [x] Delete events (owner only)
- [x] Event status management (planning, in_progress, completed, cancelled)
- [x] Event list dengan filtering
- [x] Member count & task statistics
- [x] Event budget tracking
- [x] **NEW:** Event logo & banner image support

#### Team Management
- [x] Invite members via email/code
- [x] Member role assignment (chair, division_head, staff)
- [x] Division creation & management
- [x] Division head assignment
- [x] Member waiting list
- [x] Accept/reject invitations
- [x] Remove members (with permissions)
- [x] View team member details
- [x] Division-based member organization

#### Task Management
- [x] Create tasks dengan detail lengkap
- [x] Edit & delete tasks
- [x] Task status (todo, in_progress, review, done)
- [x] Task priority (low, medium, high, urgent)
- [x] Due date picker
- [x] Assign tasks ke members
- [x] Division-based task assignment
- [x] Task filtering & search
- [x] Task statistics & progress tracking
- [x] **NEW:** Milestone-based task organization
- [x] **NEW:** AddMilestoneTaskModal for structured task creation
- [x] **NEW:** Dual task system (general + milestone tasks)
- [x] **NEW:** Expandable milestone sections in Task tab
- [x] **NEW:** Minimalist CreateTaskModal UI
- [x] **NEW:** Floating Action Button untuk quick create

#### Sections & Organization
- [x] Create custom sections (Milestones, Timeline, Documents, Notes)
- [x] Add items to sections
- [x] Edit & delete section items
- [x] Milestone dengan sub-milestones
- [x] Timeline dengan date tracking
- [x] Document upload & storage
- [x] Notes dengan rich content

#### Dashboard & Overview
- [x] Event cards dengan progress
- [x] Today's tasks display
- [x] Activity logs
- [x] Real-time notifications
- [x] Search functionality
- [x] Pull-to-refresh
- [x] Auto-refresh when screen focused

#### UI/UX
- [x] Modern gradient design
- [x] Custom theme system
- [x] Consistent spacing & typography
- [x] Loading states
- [x] Error handling
- [x] Success modals
- [x] Responsive layouts
- [x] **NEW:** Minimalist white backgrounds
- [x] **NEW:** Blue-only color scheme untuk selections

### 🚧 In Progress / Planned Features

#### Enhanced Features
- [ ] Push notifications
- [ ] File upload untuk avatars
- [ ] Image gallery untuk event documentation
- [ ] Chat/messaging system (structure exists)
- [ ] Video conference integration (MeetConferenceScreen)
- [ ] Calendar view untuk tasks & timeline
- [ ] Export reports (PDF/Excel)
- [ ] Dark mode support

#### Optimizations
- [ ] Offline mode dengan local caching
- [ ] Image optimization & lazy loading
- [ ] Performance monitoring
- [ ] Analytics integration
- [ ] Error tracking (Sentry)

---

## 🗄️ Database Schema & Structure

### Core Tables

#### 1. **profiles**
Extends Supabase auth.users dengan additional user information.

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Menyimpan informasi profile user yang tidak ada di auth.users

#### 2. **events**
Main table untuk event information.

```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  location TEXT,
  status TEXT DEFAULT 'planning',
  budget DECIMAL(12,2),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Status Values:** `planning`, `in_progress`, `completed`, `cancelled`

#### 3. **divisions**
Organizational structure dalam event.

```sql
CREATE TABLE divisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  head_id UUID REFERENCES auth.users(id),
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Membagi anggota event ke dalam divisi-divisi

#### 4. **event_members**
Junction table untuk event participation dengan roles.

```sql
CREATE TABLE event_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  role TEXT DEFAULT 'staff',
  division_id UUID REFERENCES divisions(id),
  invite_status TEXT DEFAULT 'pending',
  status TEXT DEFAULT 'active',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Roles:** `chair`, `division_head`, `staff`  
**Invite Status:** `pending`, `accepted`, `rejected`  
**Status:** `active`, `inactive`

#### 5. **tasks**
Task management dengan assignment system.

```sql
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo',
  priority TEXT DEFAULT 'medium',
  due_date TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Status:** `todo`, `in_progress`, `done`  
**Priority:** `low`, `medium`, `high`, `urgent`

#### 6. **task_assignees**
Many-to-many relationship untuk task assignments.

```sql
CREATE TABLE task_assignees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### 7. **event_sections**
Custom sections untuk organizing event content.

```sql
CREATE TABLE event_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  section_type TEXT NOT NULL,
  position INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Section Types:** `milestones`, `timeline`, `documents`, `notes`

#### 8. **section_items**
Items dalam sections (polymorphic structure).

```sql
CREATE TABLE section_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  section_id UUID REFERENCES event_sections(id) ON DELETE CASCADE,
  content JSONB NOT NULL,
  position INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Content Structure (JSONB):**
```json
// Milestone
{
  "title": "Launch Event",
  "description": "Event launch ceremony",
  "target_date": "2025-12-25",
  "status": "in_progress",
  "sub_milestones": [...]
}

// Timeline Item
{
  "title": "Registration Opens",
  "date": "2025-11-01",
  "time": "09:00",
  "description": "Start of registration period"
}

// Document
{
  "title": "Budget Proposal",
  "file_url": "https://...",
  "file_type": "pdf",
  "size": 1024000
}

// Note
{
  "title": "Meeting Notes",
  "content": "Discussion about...",
  "tags": ["meeting", "important"]
}
```

#### 9. **task_items** ✨ **NEW!**
Tasks yang terhubung langsung dengan milestones (different from general tasks).

```sql
CREATE TABLE task_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo',
  priority TEXT DEFAULT 'medium',
  due_date TIMESTAMPTZ,
  assigned_user_id UUID REFERENCES auth.users(id) NOT NULL,
  sub_milestone_id UUID REFERENCES milestone_sub_items(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Milestone-specific tasks dengan direct link ke sub-milestones  
**Key Difference:** `assigned_user_id` adalah required field (tidak seperti `tasks` table)  
**Relationship:** One-to-many dengan `milestone_sub_items`

#### 10. **milestone_items** ✨ **NEW!**
Main milestone entries dalam event sections.

```sql
CREATE TABLE milestone_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  section_id UUID REFERENCES event_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date TIMESTAMPTZ,
  status TEXT DEFAULT 'planning',
  position INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Top-level milestones dalam event

#### 11. **milestone_sub_items** ✨ **NEW!**
Sub-milestones under main milestones.

```sql
CREATE TABLE milestone_sub_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  milestone_id UUID REFERENCES milestone_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date TIMESTAMPTZ,
  status TEXT DEFAULT 'planning',
  position INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Breakdown milestones menjadi sub-tasks yang lebih detail  
**Relationship:** Can have multiple `task_items` attached

### Database Relationships (Updated)

```
events (1) ─────── (*) divisions
  │                      │
  │                      └─── (1) head_id → profiles
  │
  ├─── (*) event_members ─── (1) user_id → profiles
  │         │
  │         └─── (1) division_id → divisions
  │
  ├─── (*) tasks (General Tasks)
  │         │
  │         └─── (*) task_assignees ─── (1) user_id → profiles
  │
  └─── (*) event_sections
            │
            ├─── (*) section_items (Timeline, Documents, Notes)
            │
            └─── (*) milestone_items (Main Milestones) ✨ NEW!
                     │
                     └─── (*) milestone_sub_items (Sub-milestones) ✨ NEW!
                              │
                              └─── (*) task_items (Milestone Tasks) ✨ NEW!
                                       └─── (1) assigned_user_id → profiles
```

**Key Points:**
- 🔵 **Two Task Systems Coexist:**
  - `tasks` table: General event tasks (flexible assignment)
  - `task_items` table: Milestone-specific tasks (required assignment)
- 🔗 **Hierarchical Structure:**
  - Event → Section → Milestone → Sub-milestone → Task Item
- 📊 **Better Organization:**
  - Tasks grouped by milestones
  - Clear progress tracking per milestone
  - Visual hierarchy in UI

---

## 🎨 UI/UX Design System

### Color Palette

#### Primary Colors (Updated Minimalist Approach)
```typescript
const COLORS = {
  primary: '#5D5FEF',        // Blue - Main brand color
  secondary: '#7B7EFF',      // Light Blue - Secondary actions
  background: '#F8F9FA',     // Off-white - Background
  textWhite: '#FFFFFF',      // Pure White
  text: '#333333',           // Dark Gray - Primary text
  textSecondary: '#666666',  // Medium Gray - Secondary text
  border: '#DDDDDD',         // Light Gray - Borders
  error: '#FF5252',          // Red - Errors
  success: '#4CAF50',        // Green - Success
  warning: '#FFC107',        // Yellow - Warnings
};
```

#### Design Tokens
```typescript
const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

const FONT_SIZE = {
  xs: 12,
  sm: 14,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  full: 999,
};

const FONTS = {
  regular: 'ProductSans-Regular',
  medium: 'ProductSans-Medium',
  bold: 'ProductSans-Bold',
};
```

### Component Styles

#### Modern Button (Updated)
```typescript
// Simple White Button
optionButton: {
  paddingHorizontal: 16,
  paddingVertical: 10,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#DDDDDD',
  backgroundColor: '#FFFFFF',
}

// Selected State (Blue)
optionButtonSelected: {
  backgroundColor: '#5D5FEF',
  borderColor: '#5D5FEF',
}
```

#### Input Field (Updated)
```typescript
input: {
  borderWidth: 1,
  borderColor: '#DDDDDD',
  borderRadius: 8,
  padding: 12,
  fontSize: 15,
  fontFamily: FONTS.regular,
  color: '#333333',
  backgroundColor: '#FFFFFF',
}
```

#### Card Component
```typescript
card: {
  backgroundColor: '#FFFFFF',
  borderRadius: BORDER_RADIUS.lg,
  padding: SPACING.lg,
  marginBottom: SPACING.md,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
  elevation: 2,
}
```

### Typography Scale
- **Heading 1:** 32px, Bold
- **Heading 2:** 24px, Bold
- **Heading 3:** 20px, Bold
- **Body Large:** 16px, Regular
- **Body:** 15px, Regular
- **Body Small:** 14px, Regular
- **Caption:** 12px, Regular

### Design Principles (Updated)

1. **Minimalism First**
   - White backgrounds (#FFFFFF)
   - Clean borders dengan light gray
   - Minimal shadows
   - Focused blue color untuk selections

2. **Consistency**
   - Reusable design tokens
   - Standardized spacing
   - Unified color scheme
   - Blue-only selection states

3. **Accessibility**
   - High contrast ratios (WCAG AA compliant)
   - Readable font sizes (minimum 14px)
   - Touch targets minimum 44x44px
   - Clear visual feedback

4. **Responsiveness**
   - Mobile-first approach
   - Flexible layouts
   - Safe area support
   - Adaptive font scaling

---

## 🧭 Navigation Flow

### App Structure
```
AppNavigator (Root)
├── SplashScreen (Initial)
├── OnboardingScreen (First launch only)
└── AuthNavigator OR MainNavigator (Based on auth state)
```

### AuthNavigator (Unauthenticated)
```
Stack Navigator
├── LoginScreen
├── RegisterScreen
└── ResetPasswordScreen
```

### MainNavigator (Authenticated)
```
Bottom Tab Navigator
├── Dashboard Tab
│   └── DashboardScreen
│
├── Events Tab
│   ├── EventsListScreen
│   └── EventDetailScreen (Stack)
│       ├── TeamMemberDetailScreen
│       └── DivisionSelectionScreen
│
├── Tasks Tab
│   └── TasksScreen
│
├── Chat Tab
│   ├── ChatScreen
│   └── ChatRoomScreen (Stack)
│
└── Profile Tab
    └── ProfileScreen
```

### Modal Flows
```
Global Modals (Overlay navigation)
├── CreateEventDrawer
├── CreateTaskModal (Updated: Minimalist Design)
├── CreateDivisionModal
├── AddMemberDrawer
├── InviteMemberModal
├── AddSectionModal
├── AddMilestoneModal
├── AddTimelineItemModal
├── AddDocumentModal
├── AddNotesModal
└── NotificationDrawer
```

### Navigation Implementation

#### Type-Safe Navigation
```typescript
// navigation/types.ts
export type RootStackParamList = {
  Dashboard: undefined;
  EventDetail: { eventId: string };
  TeamMemberDetail: { 
    eventId: string;
    memberId: string;
  };
  DivisionSelection: {
    eventId: string;
    memberId: string;
    currentDivisionId?: string;
  };
};

// Usage
navigation.navigate('EventDetail', { eventId: '123' });
```

#### Auto-Refresh Pattern
```typescript
// Using useFocusEffect for auto-refresh
useFocusEffect(
  React.useCallback(() => {
    loadTeamData();
  }, [eventId])
);
```

---

## 🔐 Authentication & Security

### Authentication Methods

#### 1. Email/Password
```typescript
// Registration
const { data, error } = await supabase.auth.signUp({
  email: userEmail,
  password: userPassword,
  options: {
    data: {
      full_name: userName,
    }
  }
});

// Login
const { data, error } = await supabase.auth.signInWithPassword({
  email: userEmail,
  password: userPassword,
});
```

#### 2. Google OAuth
```typescript
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: 'myapp://google-callback',
  }
});
```

### Session Management

#### Persistent Sessions
```typescript
// App.js - Auto-restore session
useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    setSession(session);
  });

  const { data: authListener } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      setSession(session);
    }
  );

  return () => {
    authListener.subscription.unsubscribe();
  };
}, []);
```

### Row Level Security (RLS)

#### Events Table Policy
```sql
-- Users can view events they created or are members of
CREATE POLICY "Users can view their events"
ON events FOR SELECT
USING (
  auth.uid() = created_by
  OR 
  EXISTS (
    SELECT 1 FROM event_members
    WHERE event_id = events.id
    AND user_id = auth.uid()
    AND invite_status = 'accepted'
    AND status = 'active'
  )
);

-- Only event owners can update events
CREATE POLICY "Only owners can update events"
ON events FOR UPDATE
USING (auth.uid() = created_by);
```

#### Event Members Policy
```sql
-- Members can view other members of the same event
CREATE POLICY "Members can view event members"
ON event_members FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM event_members em
    WHERE em.event_id = event_members.event_id
    AND em.user_id = auth.uid()
    AND em.invite_status = 'accepted'
  )
  OR
  EXISTS (
    SELECT 1 FROM events e
    WHERE e.id = event_members.event_id
    AND e.created_by = auth.uid()
  )
);
```

### Permission System

#### Role Hierarchy
```
Owner (Event Creator)
  ↓ Full control
Chair (Co-organizer)
  ↓ Can invite, edit settings
Division Head
  ↓ Can manage division members
Staff
  ↓ View & assigned task execution
```

#### Permission Checks
```typescript
// utils/permissions.ts
export async function getEventPermissions(eventId: string) {
  const { data: user } = await supabase.auth.getUser();
  
  // Check ownership
  const { data: event } = await supabase
    .from('events')
    .select('created_by')
    .eq('id', eventId)
    .single();
  
  const isOwner = event?.created_by === user.user.id;
  
  // Check member role
  const { data: member } = await supabase
    .from('event_members')
    .select('role, status')
    .eq('event_id', eventId)
    .eq('user_id', user.user.id)
    .single();
  
  return {
    isOwner,
    role: member?.role || null,
    canInvite: isOwner || member?.role === 'chair',
    canEditSettings: isOwner || member?.role === 'chair',
  };
}
```

---

## 🐛 Known Issues & Fixes

### ✅ Fixed Issues

#### 1. Navigation Serialization Warning
**Issue:** Non-serializable values (functions) passed as navigation params  
**Fix:** Use only serializable data (strings, numbers) + useFocusEffect for refresh  
**Status:** ✅ RESOLVED

#### 2. Waiting List Unknown User
**Issue:** Pending members display "Unknown User"  
**Fix:** Use `full_name` from profiles with fallback chain  
**Status:** ✅ RESOLVED

#### 3. CreateTaskModal Complex UI
**Issue:** Too colorful, complex gradient designs  
**Fix:** Complete redesign dengan minimalist white background + blue selections  
**Status:** ✅ RESOLVED

#### 4. Missing FAB on Task Tab
**Issue:** No quick way to create tasks from task list  
**Fix:** Added floating action button (64x64px) di bottom-right  
**Status:** ✅ RESOLVED

#### 5. Milestone Task Organization
**Issue:** Tasks tidak terstruktur dengan baik, sulit tracking per milestone  
**Fix:** Implemented milestone-based task system dengan `task_items` table  
**Status:** ✅ RESOLVED

### 🔍 Active Investigations

#### 1. Real-time Subscription Performance
**Status:** Monitoring  
**Description:** Checking if real-time subscriptions impact performance on low-end devices

#### 2. Image Loading Optimization
**Status:** In Progress  
**Description:** Implementing lazy loading untuk avatar images

#### 3. Milestone Task Sync
**Status:** Testing  
**Description:** Ensuring proper sync between general tasks dan milestone tasks

---

## 🎯 Next Steps & Roadmap

### Immediate Tasks (Current Sprint)

1. **Testing & Quality Assurance** ✨ UPDATED
   - [x] Test CreateTaskModal redesign di berbagai devices
   - [x] Verify FAB functionality across all scenarios
   - [x] Check navigation flow tanpa serialization warnings
   - [x] Test pending user display dengan berbagai data scenarios
   - [ ] **NEW:** Test AddMilestoneTaskModal functionality
   - [ ] **NEW:** Verify milestone expansion/collapse behavior
   - [ ] **NEW:** Test dual task system (general + milestone)
   - [ ] **NEW:** Validate task assignment requirements

2. **Performance Optimization**
   - [ ] Implement memoization untuk expensive renders
   - [ ] Add pagination untuk long lists (especially tasks)
   - [ ] Optimize image loading
   - [ ] Reduce bundle size
   - [ ] **NEW:** Optimize milestone task queries

3. **Documentation**
   - [x] Progress documentation (this file - UPDATED!)
   - [ ] API documentation
   - [ ] Component documentation
   - [ ] User guide
   - [ ] **NEW:** Milestone task workflow documentation

### Short-term Goals (1-2 Weeks)

1. **Enhanced Task Management** ✨ UPDATED
   - [x] **DONE:** Milestone-based task organization
   - [x] **DONE:** AddMilestoneTaskModal component
   - [x] **DONE:** Expandable milestone sections
   - [ ] Task comments/discussion
   - [ ] Task attachments
   - [ ] Subtasks support (enhance milestone sub-items)
   - [ ] Task templates
   - [ ] **NEW:** Drag-and-drop task reordering
   - [ ] **NEW:** Bulk task operations

2. **Improved Team Collaboration**
   - [ ] Activity feed enhancements
   - [ ] @mentions in notes
   - [ ] Team announcements
   - [ ] Role-based dashboards
   - [ ] **NEW:** Task assignment notifications
   - [ ] **NEW:** Milestone completion celebrations

3. **UI/UX Improvements**
   - [x] **DONE:** Apply minimalist design to CreateTaskModal
   - [ ] Apply minimalist design to other modals
   - [ ] Consistent color scheme across app
   - [ ] Improved loading states
   - [ ] Better error messages
   - [ ] **NEW:** Milestone progress indicators
   - [ ] **NEW:** Visual task dependencies

### Mid-term Goals (1 Month)

1. **Feature Additions**
   - [ ] Push notifications (especially for task assignments)
   - [ ] Calendar integration (with milestone deadlines)
   - [ ] Export functionality (PDF reports with milestone breakdown)
   - [ ] Advanced search & filters (by milestone, status, priority)
   - [ ] **NEW:** Gantt chart view for milestones
   - [ ] **NEW:** Milestone templates

2. **Mobile Enhancements**
   - [ ] Offline mode
   - [ ] Better tablet support
   - [ ] Gesture controls
   - [ ] Pull-to-refresh everywhere

3. **Analytics & Monitoring**
   - [ ] User behavior tracking
   - [ ] Performance monitoring
   - [ ] Error tracking (Sentry)
   - [ ] Usage statistics

### Long-term Vision (3+ Months)

1. **Platform Expansion**
   - [ ] Web version (React)
   - [ ] Desktop app (Electron)
   - [ ] iOS native optimizations
   - [ ] Android native optimizations

2. **Advanced Features**
   - [ ] Video conferencing integration
   - [ ] Budget tracking & analytics
   - [ ] Automated task assignment
   - [ ] AI-powered suggestions

3. **Enterprise Features**
   - [ ] Multi-event templates
   - [ ] Organization management
   - [ ] Advanced permissions
   - [ ] SSO integration

---

## 📸 Screenshots & Visual Updates

### Before vs After - CreateTaskModal

#### Before (Gradient & Colorful)
```
╔═══════════════════════════════════╗
║ 🌈 GRADIENT HEADER (Purple-Blue) ║
║  Create Task                      ║
╠═══════════════════════════════════╣
║                                   ║
║ 🟢 To Do  🟡 In Progress  🔴 Done║
║                                   ║
║ [Complex input with icons]        ║
║ [Colorful status chips]           ║
║ [Shadow-heavy date card]          ║
║                                   ║
╚═══════════════════════════════════╝
```

#### After (Minimalist & Clean)
```
╔═══════════════════════════════════╗
║ Create Task              [Save]   ║
║ ─────────────────────────────────║
║                                   ║
║ Task Title                        ║
║ ┌─────────────────────────────┐  ║
║ │                             │  ║
║ └─────────────────────────────┘  ║
║                                   ║
║ Status                            ║
║ ⬜ To Do  🔵 In Progress  ⬜ Done║
║                                   ║
║ [Simple border inputs]            ║
║ [Blue-only selections]            ║
║ [Clean date button]               ║
║                                   ║
╚═══════════════════════════════════╝
```

### Color Scheme Evolution

**Old Approach:**
- Multiple gradient backgrounds
- Colorful status indicators (green, yellow, red)
- Heavy shadows and elevations
- Complex icon arrangements

**New Approach:**
- Pure white backgrounds (#FFFFFF)
- Single blue color for selections (#5D5FEF)
- Minimal borders (light gray)
- Clean, flat design

---

## 📝 Code Quality & Best Practices

### TypeScript Usage
- ✅ Strict type checking enabled
- ✅ Interface definitions untuk all props
- ✅ Type-safe navigation
- ✅ Database types generated from Supabase

### Component Organization
```
components/
├── common/           # Reusable components
│   ├── Button.tsx
│   ├── Input.tsx
│   └── Icon.tsx
├── specific/         # Feature-specific components
│   ├── EventCard.tsx
│   ├── TaskItem.tsx
│   ├── CreateTaskModal.tsx
│   ├── AddMilestoneTaskModal.tsx ✨ NEW!
│   ├── AddMilestoneModal.tsx
│   ├── MilestoneSection.tsx
│   └── RoleTab.tsx
└── onboarding/      # Onboarding flow
    └── OnboardingSlide.tsx
```

### Naming Conventions
- Components: PascalCase (`EventDetailScreen`, `CreateTaskModal`)
- Files: PascalCase for components, camelCase for utilities
- Functions: camelCase (`loadTeamData`, `handleSave`)
- Constants: UPPER_SNAKE_CASE (`COLORS`, `SPACING`)

### Error Handling
```typescript
try {
  setLoading(true);
  const data = await fetchData();
  setData(data);
} catch (error) {
  console.error('Error:', error);
  Alert.alert('Error', 'Failed to load data');
} finally {
  setLoading(false);
}
```

### State Management
- useState untuk local state
- useEffect untuk side effects
- useFocusEffect untuk screen-specific refreshes
- Real-time subscriptions untuk live data

---

## 🔧 Development Setup

### Prerequisites
```bash
Node.js >= 18.x
npm >= 9.x
Expo CLI
Android Studio / Xcode (for native builds)
```

### Installation
```bash
# Clone repository
git clone https://github.com/your-repo/committee-app.git

# Install dependencies
cd committee-app
npm install

# Start development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

### Environment Variables
Create `.env` file:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
GOOGLE_CLIENT_ID=your_google_client_id
```

### Database Setup
1. Create Supabase project
2. Run migration scripts in `/database` folder
3. Enable Row Level Security
4. Configure storage policies
5. **NEW:** Create `task_items`, `milestone_items`, and `milestone_sub_items` tables
6. **NEW:** Set up relationships between milestones and tasks

---

## � Summary of Latest Changes (Post-Pull)

### 🎉 Major Updates

#### 1. **Milestone-Task Integration System**
- **3 New Database Tables:**
  - `milestone_items` - Main milestones
  - `milestone_sub_items` - Sub-milestones
  - `task_items` - Milestone-specific tasks

- **New Component:**
  - `AddMilestoneTaskModal.tsx` - Dedicated modal for milestone task creation

- **Enhanced UI:**
  - Task tab now shows expandable milestone sections
  - Visual hierarchy: Event → Milestone → Sub-milestone → Tasks
  - Task count badges per milestone
  - Collapse/expand functionality

#### 2. **Dual Task Architecture**
- **General Tasks (`tasks` table):**
  - Independent event-level tasks
  - Flexible assignment (optional)
  - Managed via `CreateTaskModal`
  
- **Milestone Tasks (`task_items` table):**
  - Structured under milestones
  - Required assignment to user
  - Managed via `AddMilestoneTaskModal`
  - Better organization and tracking

#### 3. **Improved Data Flow**
```typescript
// Before: Simple task list
EventDetailScreen
  └─ tasks[] (flat array)

// After: Hierarchical structure
EventDetailScreen
  ├─ tasks[] (general tasks)
  └─ sections[]
      └─ milestone_items[]
          └─ milestone_sub_items[]
              └─ task_items[]
```

#### 4. **Enhanced User Experience**
- Clear visual distinction between task types
- Better context for each task (which milestone it belongs to)
- Easier progress tracking per milestone
- More intuitive task creation workflow

### 📈 Statistics

**Total Components:** 30+ (including new AddMilestoneTaskModal)  
**Database Tables:** 11 (added 3 new milestone-related tables)  
**Completed Features:** 60+  
**Active Development Time:** 3+ months  
**Lines of Code:** ~15,000+

---

## �👥 Team & Contributors

### Development Team
- **Lead Developer:** [Your Name]
- **Backend:** Supabase + PostgreSQL
- **Frontend:** React Native + Expo
- **Design:** Custom theme system
- **Architecture:** Milestone-based organization ✨ NEW!

### Acknowledgments
- Expo team untuk amazing framework
- Supabase team untuk powerful BaaS
- React Navigation team
- Community contributors

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE.txt file for details.

---

## 📞 Contact & Support

**Repository:** https://github.com/aidilsaputrakirsan-classroom/final-project-mobile-programming-tim-event-management-app  
**Branch:** Development  
**Status:** 🚀 Active Development with Milestone Integration  

**Last Updated:** 24 November 2025 (Post-Pull Update)  
**Documentation Version:** 1.1.0

---

## 🎯 What's Next?

### Upcoming Features
1. ✅ Milestone-based task organization (COMPLETED!)
2. 🔄 Task dependencies and prerequisites
3. 📊 Advanced milestone analytics
4. 📱 Mobile notifications for task assignments
5. 🎨 Further UI refinements across all modals
6. 📈 Progress visualization (charts/graphs)
7. 🔍 Advanced filtering and search
8. 💾 Export milestone reports

### Areas for Enhancement
- Performance optimization for large task lists
- Offline support for task management
- Real-time collaboration features
- Integration with external calendar apps
- Automated task reminders
- Milestone template library

---

**🎉 Committee+ - Organizing Events, Simplified with Milestones.**---

**🎉 Committee+ - Organizing Events, Simplified.**
