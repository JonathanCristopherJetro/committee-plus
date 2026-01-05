# Committee+ - Event Management Mobile App

## 📱 Overview

Committee+ adalah aplikasi mobile untuk manajemen event komite yang dibangun dengan React Native Expo. Aplikasi ini dirancang untuk membantu tim komite dalam mengorganisir dan mengelola event secara efisien, dengan fitur-fitur lengkap untuk manajemen tugas, anggota, divisi, dan dokumentasi.

## 🛠️ Tech Stack

### Frontend
- **React Native 0.81.5** - Framework mobile cross-platform
- **Expo ~54.0.0** - Platform development dan deployment
- **TypeScript 5.3.0** - Type-safe JavaScript
- **React Navigation 6.x** - Navigation dan routing

### Backend & Database
- **Supabase** - Backend-as-a-Service
  - PostgreSQL database
  - Authentication (Email/Password + OAuth)
  - Real-time subscriptions
  - Row Level Security (RLS)
  - File storage

### UI & Styling
- **Expo Vector Icons** - Icon library
- **Expo Linear Gradient** - Gradient backgrounds
- **Custom Theme System** - Consistent design tokens
- **Responsive Design** - Mobile-first approach

### Development Tools
- **Expo CLI** - Development server
- **TypeScript Compiler** - Type checking
- **ESLint** - Code linting
- **Prettier** - Code formatting

## 📁 Project Structure

```
committee-app/
├── android/                 # Android native code
├── assets/                  # Static assets (images, fonts)
│   ├── fonts/              # Custom fonts (Product Sans)
│   └── images/             # App icons and illustrations
├── components/             # Reusable UI components
│   ├── common/            # Shared components (Button, Input, Icon)
│   ├── onboarding/        # Onboarding-specific components
│   └── specific/          # Feature-specific components
├── constants/              # App constants and configuration
│   ├── onboardingData.ts  # Onboarding content
│   └── theme.ts          # Design tokens and theme
├── database/               # Database setup scripts
├── navigation/             # Navigation configuration
│   ├── AppNavigator.tsx   # Root navigator with auth flow
│   ├── AuthNavigator.tsx  # Authentication screens
│   ├── MainNavigator.tsx  # Main app screens
│   └── types.ts          # Navigation type definitions
├── screens/                # Screen components
│   ├── auth/              # Authentication screens
│   ├── events/            # Event management screens
│   ├── main/              # Main app screens
│   └── OnboardingScreen.tsx
├── services/               # API services and business logic
│   ├── supabase.ts        # Supabase client configuration
│   ├── eventService.ts    # Event CRUD operations
│   ├── taskService.ts     # Task management
│   ├── memberService.ts   # Member management
│   └── profileService.ts  # User profile management
├── types/                  # TypeScript type definitions
│   └── database.types.ts  # Database schema types
├── utils/                  # Utility functions
│   └── onboarding.ts      # Onboarding logic
├── App.js                 # App entry point
├── app.json               # Expo configuration
├── package.json           # Dependencies and scripts
└── tsconfig.json          # TypeScript configuration
```

## 🔐 Authentication Flow

### User Journey
```
Splash Screen → Onboarding → Authentication → Main App
```

### Authentication Methods
1. **Email & Password**
   - Registration with email verification
   - Login with email/password
   - Password reset functionality

2. **Google OAuth**
   - Seamless social login
   - Automatic profile creation
   - Secure token management

### Session Management
- Persistent sessions with AsyncStorage
- Automatic token refresh
- Real-time auth state monitoring
- Secure logout functionality

## 🗄️ Database Schema

### Core Tables

#### 1. profiles
Extends Supabase auth.users with additional profile information.
```sql
- id: UUID (FK to auth.users)
- full_name: TEXT
- avatar_url: TEXT
- phone: TEXT
- bio: TEXT
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

#### 2. events
Main event information and metadata.
```sql
- id: UUID (PK)
- name: TEXT
- description: TEXT
- start_date: TIMESTAMPTZ
- end_date: TIMESTAMPTZ
- location: TEXT
- status: ENUM ('planning', 'in_progress', 'completed', 'cancelled')
- budget: DECIMAL(12,2)
- created_by: UUID (FK to auth.users)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

#### 3. divisions
Organizational structure within events.
```sql
- id: UUID (PK)
- event_id: UUID (FK to events)
- name: TEXT
- description: TEXT
- head_id: UUID (FK to auth.users)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

#### 4. event_members
Event participation and roles.
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- user_id: UUID (FK to auth.users)
- division_id: UUID (FK to divisions, nullable)
- role: ENUM ('owner', 'admin', 'member')
- joined_at: TIMESTAMPTZ
```

#### 5. tasks
Task management within events.
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- title: TEXT
- description: TEXT
- status: ENUM ('todo', 'in_progress', 'review', 'done')
- priority: ENUM ('low', 'medium', 'high', 'urgent')
- due_date: TIMESTAMPTZ
- created_by: UUID (FK)
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

#### 6. task_assignees
Task assignment relationships.
```sql
- id: UUID (PK)
- task_id: UUID (FK)
- user_id: UUID (FK, nullable)
- division_id: UUID (FK, nullable)
- assigned_at: TIMESTAMPTZ
```

#### 7. task_comments
Task discussion and communication.
```sql
- id: UUID (PK)
- task_id: UUID (FK)
- user_id: UUID (FK)
- content: TEXT
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

#### 8. documents
File attachments for events and tasks.
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- task_id: UUID (FK, nullable)
- name: TEXT
- file_url: TEXT
- file_type: TEXT
- file_size: BIGINT
- uploaded_by: UUID (FK)
- uploaded_at: TIMESTAMPTZ
```

#### 9. activity_logs
Audit trail for all user actions.
```sql
- id: UUID (PK)
- event_id: UUID (FK)
- user_id: UUID (FK)
- action: TEXT
- entity_type: TEXT
- entity_id: UUID
- details: JSONB
- created_at: TIMESTAMPTZ
```

### Security & Performance
- **Row Level Security (RLS)** enabled on all tables
- **Database indexes** for optimal query performance
- **Foreign key constraints** with cascade deletes
- **Triggers** for automatic timestamp updates
- **Deferrable constraints** to handle circular dependencies

## 🎯 Core Features

### 1. Dashboard
- **Event Overview**: Active events with progress tracking
- **Today's Tasks**: Daily task summary with calendar view
- **Activity Feed**: Real-time activity logs
- **Quick Actions**: Fast access to create events/tasks
- **Notifications**: Unread notification badges

### 2. Event Management
- **Create Event Wizard**: 3-step guided event creation
  - Step 1: Basic Information (name, description)
  - Step 2: Date, Location & Leader selection
  - Step 3: Budget setting (optional)
- **Event Details**: Comprehensive event information
- **Edit Mode**: In-place editing with validation
- **Event Status**: Planning → In Progress → Completed

### 3. Task Management
- **Task Creation**: Assign to users or divisions
- **Status Tracking**: Todo → In Progress → Review → Done
- **Priority Levels**: Low, Medium, High, Urgent
- **Due Dates**: Calendar-based deadline management
- **Comments**: Task discussion threads

### 4. Member Management
- **Role-based Access**: Owner, Admin, Member permissions
- **Division Assignment**: Organize members by responsibility
- **Invitation System**: Email-based member invites
- **Profile Management**: User profiles with avatars

### 5. Division Management
- **Hierarchical Structure**: Event → Divisions → Members
- **Division Heads**: Leadership assignment
- **Task Distribution**: Assign tasks to entire divisions

### 6. Document Management
- **File Upload**: Support for various file types
- **Event Attachments**: Documents linked to events
- **Task Attachments**: Files specific to tasks
- **Secure Storage**: Supabase Storage integration

### 7. Activity Logging
- **Comprehensive Audit**: All user actions tracked
- **Real-time Updates**: Live activity feeds
- **Entity Tracking**: Changes to events, tasks, members

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI
- Supabase account

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd committee-app
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure Supabase**
```bash
# Copy environment variables
cp .env.example .env

# Update with your Supabase credentials
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. **Setup Database**
```bash
# Run the database setup script in Supabase SQL Editor
# File: database/database_setup_approach2.sql
```

5. **Start development server**
```bash
npm start
# or
expo start
```

### Available Scripts
```json
{
  "start": "expo start",
  "android": "expo run:android",
  "ios": "expo run:ios",
  "web": "expo start --web"
}
```

## 📱 App Architecture

### Navigation Structure
```
AppNavigator (Root)
├── SplashScreen
├── OnboardingScreen
├── AuthNavigator
│   ├── LoginScreen
│   ├── RegisterScreen
│   └── ResetPasswordScreen
└── MainNavigator
    ├── DashboardScreen
    ├── TasksScreen
    ├── EventsScreen
    ├── ChatScreen
    └── ProfileScreen
```

### State Management
- **Local State**: React useState/useEffect hooks
- **Server State**: Direct Supabase queries
- **Global State**: Context API for theme/auth state
- **Persistent State**: AsyncStorage for user preferences

### Component Architecture
- **Atomic Design**: Atoms → Molecules → Organisms
- **Reusable Components**: Button, Input, Icon, Modal
- **Screen Components**: Feature-specific screens
- **Custom Hooks**: Business logic abstraction

## 🎨 Design System

### Color Palette
```typescript
const COLORS = {
  primary: '#007AFF',
  primaryLight: '#4DA3FF',
  secondary: '#6B7280',
  success: '#10B981',
  danger: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',
  background: '#FFFFFF',
  backgroundSecondary: '#F9FAFB',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  card: '#FFFFFF',
  // ... more colors
};
```

### Typography
- **Primary Font**: Product Sans (Regular, Medium, Bold)
- **Font Sizes**: 12px to 32px scale
- **Line Heights**: 1.2 to 1.6 ratio

### Spacing System
- **Base Unit**: 4px
- **Scale**: xs (8px), sm (12px), md (16px), lg (24px), xl (32px), xxl (48px)

### Component Library
- **Input**: Text input with validation states
- **Button**: Primary, secondary, and ghost variants
- **Icon**: Consistent iconography with Expo Vector Icons
- **Modal**: Overlay dialogs and bottom sheets
- **Card**: Content containers with shadows

## 🔒 Security Features

### Authentication Security
- **JWT Tokens**: Secure token-based authentication
- **OAuth Integration**: Google social login
- **Session Management**: Automatic token refresh
- **Password Policies**: Strong password requirements

### Data Security
- **Row Level Security**: Database-level access control
- **API Security**: Secure Supabase client configuration
- **Input Validation**: Client and server-side validation
- **SQL Injection Prevention**: Parameterized queries

### Privacy & Compliance
- **Data Encryption**: End-to-end encryption for sensitive data
- **GDPR Compliance**: User data protection
- **Audit Logging**: Comprehensive activity tracking

## 📊 Performance Optimization

### Code Splitting
- **Route-based Splitting**: Screens loaded on demand
- **Component Lazy Loading**: Heavy components loaded asynchronously
- **Asset Optimization**: Compressed images and fonts

### Database Optimization
- **Indexes**: Strategic indexing for query performance
- **Query Optimization**: Efficient Supabase queries
- **Caching**: Local caching with AsyncStorage
- **Real-time Updates**: Selective subscriptions

### Mobile Optimization
- **Fast Refresh**: Hot reloading during development
- **Bundle Splitting**: Optimized bundle sizes
- **Memory Management**: Efficient state management
- **Battery Optimization**: Minimal background processes

## 🧪 Testing Strategy

### Unit Testing
- **Component Testing**: Jest + React Testing Library
- **Utility Testing**: Pure function testing
- **Service Testing**: API service mocking

### Integration Testing
- **Navigation Testing**: Screen flow validation
- **API Integration**: Supabase service testing
- **Database Testing**: Schema validation

### E2E Testing
- **User Flows**: Complete user journey testing
- **Cross-platform**: iOS and Android testing
- **Performance Testing**: Load and stress testing

## 🚀 Deployment

### Expo Build Process
```bash
# Build for production
expo build:android
expo build:ios

# Submit to stores
expo submit --platform android
expo submit --platform ios
```

### Environment Configuration
- **Development**: Local Supabase instance
- **Staging**: Staging Supabase project
- **Production**: Production Supabase project

### CI/CD Pipeline
- **Automated Testing**: Pre-deployment test suite
- **Code Quality**: ESLint and TypeScript checks
- **Build Optimization**: Bundle analysis and optimization
- **Release Management**: Version tagging and changelog

## 📈 Future Enhancements

### Planned Features
- [ ] **Real-time Chat**: Integrated messaging system
- [ ] **Push Notifications**: Event and task reminders
- [ ] **Calendar Integration**: Google Calendar sync
- [ ] **Analytics Dashboard**: Event performance metrics
- [ ] **Offline Mode**: Local data synchronization
- [ ] **Multi-language Support**: Internationalization
- [ ] **Dark Mode**: Theme switching capability
- [ ] **Advanced Reporting**: Export capabilities

### Technical Improvements
- [ ] **State Management**: Redux Toolkit integration
- [ ] **API Caching**: React Query implementation
- [ ] **Error Boundaries**: Comprehensive error handling
- [ ] **Performance Monitoring**: Real-time performance tracking
- [ ] **Automated Testing**: Increased test coverage
- [ ] **Code Splitting**: Dynamic imports optimization

## 👥 Contributing

### Development Workflow
1. **Fork** the repository
2. **Create** feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** changes (`git commit -m 'Add amazing feature'`)
4. **Push** to branch (`git push origin feature/amazing-feature`)
5. **Open** Pull Request

### Code Standards
- **TypeScript**: Strict type checking enabled
- **ESLint**: Airbnb configuration
- **Prettier**: Consistent code formatting
- **Conventional Commits**: Standardized commit messages

### Branch Strategy
- `main`: Production-ready code
- `develop`: Integration branch
- `feature/*`: Feature development
- `bugfix/*`: Bug fixes
- `hotfix/*`: Critical fixes

## 📄 License

This project is licensed under the MIT License - see the [LICENSE.txt](LICENSE.txt) file for details.

## 🙏 Acknowledgments

- **Expo Team** for the amazing development platform
- **Supabase Team** for the powerful backend-as-a-service
- **React Native Community** for the excellent framework
- **Open Source Contributors** for their valuable contributions

## 📞 Support

For support and questions:
- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/discussions)
- **Email**: support@committee-app.com

---

**Built with ❤️ using React Native & Supabase**
