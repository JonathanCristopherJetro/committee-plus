<<<<<<< HEAD:docs/documentation/README.md

# TypeScript

[![CI](https://github.com/microsoft/TypeScript/actions/workflows/ci.yml/badge.svg)](https://github.com/microsoft/TypeScript/actions/workflows/ci.yml)
[![npm version](https://badge.fury.io/js/typescript.svg)](https://www.npmjs.com/package/typescript)
[![Downloads](https://img.shields.io/npm/dm/typescript.svg)](https://www.npmjs.com/package/typescript)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/microsoft/TypeScript/badge)](https://securityscorecards.dev/viewer/?uri=github.com/microsoft/TypeScript)


[TypeScript](https://www.typescriptlang.org/) is a language for application-scale JavaScript. TypeScript adds optional types to JavaScript that support tools for large-scale JavaScript applications for any browser, for any host, on any OS. TypeScript compiles to readable, standards-based JavaScript. Try it out at the [playground](https://www.typescriptlang.org/play/), and stay up to date via [our blog](https://blogs.msdn.microsoft.com/typescript) and [Twitter account](https://twitter.com/typescript).

Find others who are using TypeScript at [our community page](https://www.typescriptlang.org/community/).

## Installing

For the latest stable version:

```bash
npm install -D typescript
```

For our nightly builds:

```bash
npm install -D typescript@next
```

## Contribute

There are many ways to [contribute](https://github.com/microsoft/TypeScript/blob/main/CONTRIBUTING.md) to TypeScript.
* [Submit bugs](https://github.com/microsoft/TypeScript/issues) and help us verify fixes as they are checked in.
* Review the [source code changes](https://github.com/microsoft/TypeScript/pulls).
* Engage with other TypeScript users and developers on [StackOverflow](https://stackoverflow.com/questions/tagged/typescript).
* Help each other in the [TypeScript Community Discord](https://discord.gg/typescript).
* Join the [#typescript](https://twitter.com/search?q=%23TypeScript) discussion on Twitter.
* [Contribute bug fixes](https://github.com/microsoft/TypeScript/blob/main/CONTRIBUTING.md).

This project has adopted the [Microsoft Open Source Code of Conduct](https://opensource.microsoft.com/codeofconduct/). For more information see
the [Code of Conduct FAQ](https://opensource.microsoft.com/codeofconduct/faq/) or contact [opencode@microsoft.com](mailto:opencode@microsoft.com)
with any additional questions or comments.

## Documentation

*  [TypeScript in 5 minutes](https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html)
*  [Programming handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
*  [Homepage](https://www.typescriptlang.org/)

## Roadmap

For details on our planned features and future direction, please refer to our [roadmap](https://github.com/microsoft/TypeScript/wiki/Roadmap).
=======
# Committee+ - Event Management Mobile App

![React Native](https://img.shields.io/badge/React_Native-0.81.5-61DAFB?style=flat&logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-~54.0.0-000020?style=flat&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3.0-3178C6?style=flat&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-2.45.0-3ECF8E?style=flat&logo=supabase&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green.svg)

Committee+ adalah aplikasi mobile untuk manajemen event komite yang dibangun dengan React Native Expo. Aplikasi ini dirancang untuk membantu tim komite dalam mengorganisir dan mengelola event secara efisien, dengan fitur-fitur lengkap untuk manajemen tugas, anggota, divisi, dan dokumentasi.

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Tech Stack](#tech-stack)
- [Persyaratan Sistem](#persyaratan-sistem)
- [Instalasi](#instalasi)
- [Konfigurasi](#konfigurasi)
- [Fitur Berdasarkan Role](#fitur-berdasarkan-role)
- [Struktur Database](#struktur-database)
- [Penggunaan](#penggunaan)
- [Screenshot](#screenshot)
- [Keamanan](#keamanan)
- [Kontribusi](#kontribusi)
- [Lisensi](#lisensi)

## Fitur Utama

### Dashboard & Monitoring
- ✅ **Dashboard Interaktif** - Ringkasan event aktif dengan progress tracking
- ✅ **Today's Tasks** - Task harian dengan tampilan kalendar
- ✅ **Activity Feed** - Log aktivitas real-time untuk semua user
- ✅ **Quick Actions** - Akses cepat untuk membuat event dan task
- ✅ **Notification System** - Badge notifikasi untuk update status

### Manajemen Event
- ✅ **Event Creation Wizard** - Panduan 3 langkah pembuatan event
- ✅ **Event Details Management** - Informasi lengkap event dengan edit in-place
- ✅ **Event Status Tracking** - Status Planning → In Progress → Completed
- ✅ **Event Budget Management** - Pengelolaan anggaran event
- ✅ **Multi-Event Support** - Dukungan multiple event secara bersamaan

### Task Management
- ✅ **Hierarchical Task System** - Task dengan sub-tasks dan milestones
- ✅ **Priority Levels** - Sistem prioritas Low, Medium, High, Urgent
- ✅ **Task Assignment** - Assign ke user individual atau divisi
- ✅ **Due Date Management** - Deadline tracking dengan calendar
- ✅ **Task Status Flow** - Todo → In Progress → Review → Done
- ✅ **Task Comments** - Sistem komentar untuk diskusi task

### Member & Division Management
- ✅ **Role-based Access Control** - Permission Owner, Admin, Member
- ✅ **Division Organization** - Struktur hierarki Event → Divisions → Members
- ✅ **Member Invitation System** - Undangan email dengan kode unik
- ✅ **Division Heads** - Assignment leadership untuk setiap divisi
- ✅ **Profile Management** - User profiles dengan avatar dan bio

### Communication & Collaboration
- ✅ **Real-time Chat** - Sistem chat terintegrasi untuk komunikasi tim
- ✅ **Meeting Integration** - Dukungan video conference
- ✅ **Presence System** - Tracking online status anggota
- ✅ **File Sharing** - Upload dan share dokumen event

### Dokumentasi & Audit
- ✅ **Activity Logging** - Comprehensive audit trail semua aktivitas
- ✅ **Document Management** - File uploads dengan Supabase Storage
- ✅ **Milestone Tracking** - Progress tracking untuk milestone besar
- ✅ **Export Capabilities** - Export data untuk reporting

### Modern UI/UX
- ✅ **Dark/Light Mode** - Theme switching dengan preference persistence
- ✅ **Responsive Design** - Mobile-first design untuk semua device
- ✅ **Smooth Animations** - Fluid animations dan transitions
- ✅ **Offline Support** - Basic offline functionality
- ✅ **Intuitive Navigation** - Bottom tab navigation dengan custom design

## Tech Stack

### Frontend
- **React Native 0.81.5** - Framework mobile cross-platform utama
- **Expo ~54.0.25** - Platform development dan deployment
- **TypeScript 5.3.0** - Type safety dan developer experience
- **React Navigation 6.x** - Navigation dan routing system

### Backend & Database
- **Supabase 2.45.0** - Backend-as-a-Service lengkap
  - PostgreSQL database dengan Row Level Security
  - Authentication (Email/Password + OAuth Google)
  - Real-time subscriptions untuk live updates
  - File storage untuk document uploads
  - Edge Functions untuk business logic

### UI & Styling
- **Expo Vector Icons** - Icon library untuk konsistensi UI
- **Expo Linear Gradient** - Gradient backgrounds dan effects
- **Custom Theme System** - Design token system dengan color palette
- **React Native SVG** - Vector graphics support

### Additional Libraries
- **AsyncStorage** - Local storage untuk session dan preferences
- **Expo Camera** - Camera access untuk profile pictures
- **Expo Image Picker** - Media selection dari gallery
- **Expo Document Picker** - File selection untuk documents
- **Expo Auth Session** - OAuth authentication flow

## Persyaratan Sistem

- **Node.js** >= 18.0.0
- **npm** atau **yarn** package manager
- **Expo CLI** untuk development
- **iOS Simulator** (untuk iOS development) atau **Android Emulator**
- **Supabase Account** untuk backend services

### Hardware Requirements
- **RAM**: Minimum 8GB (recommended 16GB+)
- **Storage**: 5GB free space untuk development
- **Network**: Stable internet untuk Supabase sync

## Instalasi

### 1. Clone Repository

```bash
git clone <repository-url>
cd committee-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Supabase

1. Buat project baru di [Supabase Dashboard](https://supabase.com)
2. Copy URL dan anon key dari project settings
3. Update file `app.json`:

```json
{
  "expo": {
    "extra": {
      "supabaseUrl": "your-supabase-url",
      "supabaseAnonKey": "your-supabase-anon-key"
    }
  }
}
```

### 4. Setup Database

Jalankan SQL migrations dalam urutan berikut di Supabase SQL Editor:

1. `database/database_setup_approach2.sql` - Schema utama
2. `database/milestone_system_migration.sql` - Sistem milestone
3. `database/invite_system_migration.sql` - Sistem undangan
4. `database/event_sections_migration.sql` - Event sections
5. `database/create_event_files_bucket.sql` - Storage setup

### 5. Setup Storage

Konfigurasi storage bucket permissions untuk file uploads.

### 6. Jalankan Development Server

```bash
npm start
```

Pilih platform:
- **iOS**: Press `i`
- **Android**: Press `a`
- **Web**: Press `w`

## Konfigurasi

### Environment Variables

Update file `app.json` dengan konfigurasi berikut:

```json
{
  "expo": {
    "scheme": "committeeapp",
    "extra": {
      "supabaseUrl": "https://your-project.supabase.co",
      "supabaseAnonKey": "your-anon-key"
    },
    "android": {
      "package": "com.yourorg.committeeapp"
    },
    "ios": {
      "bundleIdentifier": "com.yourorg.committeeapp"
    }
  }
}
```

### App Configuration

File `app.json` berisi konfigurasi Expo:

- **scheme**: Deep linking scheme
- **android.package**: Android package name
- **ios.bundleIdentifier**: iOS bundle identifier
- **permissions**: Required device permissions

### Database Configuration

Supabase project harus dikonfigurasi dengan:

- **Database Password**: Set strong password
- **Row Level Security**: Enabled untuk semua tables
- **Realtime**: Enabled untuk live features
- **Storage**: Public bucket untuk file uploads

## Fitur Berdasarkan Role

### Owner (Pemilik Event)
- 👑 **Full Control** - Akses penuh ke semua fitur
- 📝 **Event Creation** - Membuat dan mengelola event
- 👥 **Member Management** - Invite dan manage anggota
- 📊 **Full Analytics** - Dashboard lengkap dan reports
- ⚙️ **System Settings** - Konfigurasi aplikasi

### Admin
- 📝 **Event Management** - Edit event details
- 👥 **Member Oversight** - Approve member requests
- 📋 **Task Oversight** - Monitor dan assign tasks
- 📊 **Division Reports** - Analytics per divisi
- 💬 **Communication** - Full access ke chat system

### Member
- 📋 **Task Execution** - View dan update assigned tasks
- 💬 **Team Communication** - Participate dalam chat
- 📅 **Event Participation** - Join meetings dan activities
- 👤 **Profile Management** - Manage personal profile
- 📖 **Read Access** - View event documents

## Struktur Database

### Tabel Utama

#### 1. profiles
Profile user yang extends auth.users
```sql
- id: UUID (FK auth.users)
- full_name: TEXT
- avatar_url: TEXT
- phone: TEXT
- bio: TEXT
- created_at: TIMESTAMPTZ
```

#### 2. events
Informasi utama event
```sql
- id: UUID (PK)
- name: TEXT
- description: TEXT
- start_date: TIMESTAMPTZ
- end_date: TIMESTAMPTZ
- location: TEXT
- status: ENUM ('planning', 'in_progress', 'completed', 'cancelled')
- budget: DECIMAL(12,2)
- created_by: UUID (FK)
```

#### 3. divisions
Struktur organisasi dalam event
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- name: TEXT
- description: TEXT
- head_id: UUID (FK auth.users)
```

#### 4. event_members
Partisipasi dan role dalam event
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- user_id: UUID (FK)
- division_id: UUID (FK, nullable)
- role: ENUM ('owner', 'admin', 'member')
- joined_at: TIMESTAMPTZ
```

#### 5. tasks
Sistem manajemen tugas
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- title: TEXT
- description: TEXT
- status: ENUM ('todo', 'in_progress', 'review', 'done')
- priority: ENUM ('low', 'medium', 'high', 'urgent')
- due_date: TIMESTAMPTZ
- created_by: UUID (FK)
```

#### 6. task_assignees
Assignment tugas ke users/divisions
```sql
- id: UUID (PK)
- task_id: UUID (FK)
- user_id: UUID (FK, nullable)
- division_id: UUID (FK, nullable)
```

#### 7. activity_logs
Audit trail semua aktivitas
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- user_id: UUID (FK)
- action: TEXT
- entity_type: TEXT
- entity_id: UUID
- details: JSONB
```

#### 8. documents
File attachments untuk event dan tasks
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- task_id: UUID (FK, nullable)
- name: TEXT
- file_url: TEXT
- uploaded_by: UUID (FK)
```

### Relasi Database

```
events (1) ─── (n) event_members
events (1) ─── (n) divisions
events (1) ─── (n) tasks
events (1) ─── (n) activity_logs
events (1) ─── (n) documents

event_members (n) ─── (1) profiles
divisions (1) ─── (n) event_members
tasks (1) ─── (n) task_assignees
```

## Penggunaan

### First Time Setup

1. **Install & Launch** - Download dan buka aplikasi
2. **Onboarding** - Ikuti panduan awal 4 slide
3. **Authentication** - Register atau login dengan email/Google
4. **Profile Setup** - Lengkapi profile information
5. **Create/Join Event** - Buat event baru atau join existing

### Workflow Utama

#### Membuat Event Baru
1. Tap "+" button di Events screen
2. Ikuti 3-step wizard:
   - Step 1: Basic info (name, description)
   - Step 2: Date, location, budget
   - Step 3: Invite members
3. Event created dengan auto-assigned sebagai Owner

#### Mengelola Tasks
1. Akses Tasks tab dari bottom navigation
2. Tap "+" untuk create task baru
3. Assign ke individual atau division
4. Set priority dan due date
5. Track progress melalui status updates

#### Mengorganisir Team
1. Buat divisions di Event Details
2. Assign division heads
3. Invite members dengan email
4. Monitor participation melalui dashboard

## Screenshot

### 1. Splash Screen & Onboarding
![Onboarding](assets/images/onboarding-1.png)
*Splash screen dengan branding dan onboarding flow*

### 2. Authentication Screens
![Login](assets/images/onboarding-2.png)
*Email/password login dengan Google OAuth option*

### 3. Dashboard
![Dashboard](assets/images/onboarding-3.png)
*Main dashboard with event overview dan quick actions*

### 4. Event Management
![Events](assets/images/onboarding-4.png)
*Event list dan detail screens dengan full CRUD operations*

### 5. Task Management
![Tasks](assets/images/ilustrasi-belumaddevent.png)
*Task dashboard dengan priority indicators dan progress tracking*

### 6. Team Management
![Team](assets/images/hero-banner.png)
*Team member list dengan role badges dan division assignments*

## Keamanan

### Authentication Security
- **JWT Tokens** - Secure session management
- **OAuth 2.0** - Google social login integration
- **Password Policies** - Strong password requirements
- **Session Persistence** - Secure AsyncStorage implementation

### Data Security
- **Row Level Security** - Database-level access control
- **API Security** - Secure Supabase client configuration
- **Input Validation** - Client dan server-side validation
- **File Upload Security** - Secure storage dengan access controls

### Privacy & Compliance
- **Data Encryption** - End-to-end encryption untuk sensitive data
- **GDPR Compliance** - User data protection standards
- **Audit Logging** - Comprehensive activity monitoring
- **Secure File Storage** - Protected document access

### Mobile Security
- **Code Obfuscation** - Production builds obfuscation
- **Certificate Pinning** - API communication security
- **Secure Storage** - Encrypted local data storage
- **Permission Management** - Minimal required permissions

## Kontribusi

Kontribusi selalu diterima! Ikuti langkah berikut:

1. Fork repository ini
2. Buat branch fitur baru (`git checkout -b feature/AmazingFeature`)
3. Commit perubahan (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

### Development Guidelines
- Ikuti TypeScript best practices
- Gunakan meaningful component dan variable names
- Tambahkan JSDoc comments untuk complex functions
- Test changes pada iOS dan Android
- Follow standard React Native patterns

### Code Standards
- **TypeScript**: Strict mode enabled
- **ESLint**: Airbnb configuration
- **Prettier**: Code formatting
- **Husky**: Pre-commit hooks

## Lisensi

Project ini dilisensikan di bawah [MIT License](LICENSE.txt).

---

**Built with ❤️ using React Native & Supabase**

*Developed for efficient committee event management*
>>>>>>> feat/Meet:committee-app/README.md
