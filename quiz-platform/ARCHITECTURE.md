# Architecture Documentation

## Overview

This is a full-stack quiz platform built with Next.js 15 App Router, mirroring the structure and flow of ThatQuiz.org. The application uses server-side rendering by default with strategic client components for interactivity.

## Architecture Principles

1. **Server-First**: Use server components by default for optimal performance
2. **Progressive Enhancement**: Client components only where needed
3. **Type Safety**: Full TypeScript coverage with Supabase-generated types
4. **Security**: Row Level Security (RLS) enforced at database level
5. **Scalability**: Stateless design, ready for Vercel edge deployment

## Application Flow

### Authentication Flow

```
┌─────────────┐
│   visitor   │
└──────┬──────┘
       │
       ├──────► /auth/signup ──► Create account + profile
       │              │
       │              └──► Redirect to /dashboard
       │
       └──────► /auth/login ──► Sign in
                      │
                      └──► Redirect to /dashboard
```

**Implementation Details:**
- Middleware intercepts all requests
- Checks Supabase session cookie
- Redirects unauthenticated users from `/dashboard/*`
- Redirects authenticated users from `/auth/*` to `/dashboard`

### Quiz Flow

```
┌──────────────┐
│ Landing Page │
└──────┬───────┘
       │
       ├──── Select Topic ────► /quiz/practice/[topic] (procedural quiz)
       │
       └──── Enter Code ─────► /quiz/[code] (assigned quiz)
                                     │
                                     ├──► Fetch assignment
                                     ├──► Render questions
                                     ├──► Submit answers
                                     └──► Store attempt in DB
```

### Teacher Workflow

```
┌───────────────┐
│    Teacher    │
└───────┬───────┘
        │
        ├──► Create Quiz ──► Define settings & questions
        │
        ├──► Assign Quiz ─┬─► Select class
        │                 ├─► Generate unique code
        │                 └─► Set options (due date, etc.)
        │
        └──► View Results ──► Gradebook with analytics
```

## Data Architecture

### Database Schema

```
auth.users (Supabase managed)
    │
    └──► profiles (1:1)
            ├── role: 'student' | 'teacher'
            └── full_name

teachers ──► classes (1:many)
              └── assignments (1:many)
                    ├── quiz_id ──► quizzes
                    ├── code (unique)
                    └── attempts (1:many)
                          ├── user_id (nullable for practice)
                          ├── score
                          └── answers (JSONB)
```

### Type System

```typescript
// Database types auto-generated from Supabase schema
Database.public.Tables.profiles.Row
Database.public.Tables.quizzes.Row
...

// Application types build on database types
type QuizWithQuestions = Database['public']['Tables']['quizzes']['Row'] & {
  questions: Question[]
}
```

## Component Architecture

### Server vs Client Components

**Server Components (default):**
- `Header` - Fetches user auth state
- `page.tsx` files - Main route components
- Layout components

**Client Components ('use client'):**
- `LogoutButton` - Interactive form submission
- `TestCodeInput` - Form with local state
- Any component using hooks (useState, useEffect, etc.)

### Component Hierarchy

```
RootLayout
├── Header (Server)
│   └── LogoutButton (Client)
└── Page Routes
    ├── Home
    │   ├── TopicGrid (Server)
    │   └── TestCodeInput (Client)
    ├── Auth Pages (Server with forms)
    └── Dashboard (Server, protected by middleware)
```

## Data Fetching Patterns

### Server Actions

**Location:** `src/lib/actions/*.ts`

**Purpose:** 
- Authenticate users
- CRUD operations on database
- Form handling with progressive enhancement

**Example:**
```typescript
'use server'

export async function login(formData: FormData) {
  const supabase = await createClient()
  // ... auth logic
  redirect('/dashboard')
}
```

### Server Components

**Pattern:** Direct database queries in RSC

```typescript
export default async function DashboardPage() {
  const profile = await getUserProfile() // Server action
  return <div>Welcome {profile.full_name}</div>
}
```

## Authentication System

### Supabase Auth Implementation

**Client Types:**
1. **Browser Client** (`lib/supabase/client.ts`)
   - Used in client components
   - Auth state changes, sign out

2. **Server Client** (`lib/supabase/server.ts`)
   - Used in server components/actions
   - Cookie-based session management
   - Next.js 15 async cookies support

3. **Middleware Client** (`lib/supabase/middleware.ts`)
   - Request-level auth checks
   - Session refresh
   - Route protection

### Session Management

```
Request ──► Middleware ──► Refresh session
                │
                ├──► Protected route? ──► Check auth ──► Redirect if needed
                │
                └──► Continue to page
```

## Security Model

### Row Level Security (RLS)

**Principle:** Database-level authorization

**Examples:**
```sql
-- Teachers can only see their own quizzes
CREATE POLICY "Teachers can view own quizzes"
  ON quizzes FOR SELECT
  USING (auth.uid() = teacher_id);

-- Students can view any assignment (by code)
CREATE POLICY "Students can view assignments"
  ON assignments FOR SELECT
  USING (true);
```

### Client-Server Boundary

**Never trust client input:**
- All mutations via server actions
- Auth checks in server actions
- RLS as final enforcement layer

## File Structure Rationale

```
src/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # Root layout with fonts, providers
│   ├── page.tsx           # Public landing page
│   ├── auth/              # Auth pages (login, signup)
│   ├── dashboard/         # Protected teacher area
│   │   ├── layout.tsx    # Dashboard-specific layout
│   │   └── page.tsx      # Dashboard home
│   └── api/              # Route handlers
│       └── auth/callback/ # OAuth callback
│
├── components/
│   ├── ui/               # shadcn/ui primitives (Button, Card, etc.)
│   └── *.tsx            # App-specific components
│
├── lib/
│   ├── supabase/        # Supabase client factories
│   ├── actions/         # Server actions grouped by domain
│   └── utils.ts         # Shared utilities
│
└── types/
    └── database.types.ts # Generated from Supabase CLI
```

## State Management

**Philosophy:** Use server state where possible

1. **URL State** - Search params, route params
2. **Server State** - Database via server components
3. **Client State** - Only for UI interactions (local useState)
4. **Form State** - Server actions with progressive enhancement

**No global state library needed** - React Server Components handle most state

## Performance Optimization

### Rendering Strategy

- **Static where possible** - Landing page, auth pages
- **Dynamic where needed** - Dashboard, user-specific content
- **Streaming** - Use Suspense for slow data fetching

### Data Fetching

```typescript
// Parallel data fetching in RSC
async function DashboardPage() {
  const [profile, stats] = await Promise.all([
    getUserProfile(),
    getTeacherStats(),
  ])
  // ...
}
```

### Caching

- Server action results automatically cached by Next.js
- Use `revalidatePath()` after mutations
- Supabase real-time subscriptions for live updates (future)

## Deployment Architecture

```
Vercel Edge Network
    │
    ├──► Static Assets (CDN)
    ├──► Next.js App (Serverless Functions)
    └──► API Routes

Supabase Cloud
    │
    ├──► PostgreSQL Database
    ├──► Auth Service
    └──► Storage (future: file uploads)
```

## Future Enhancements

### Phase 2: Quiz Builder
- Rich text editor for questions
- Image upload support
- Question templates

### Phase 3: Analytics
- Student progress tracking
- Performance dashboards
- Report generation

### Phase 4: Real-time Features
- Live quiz sessions
- Instant feedback
- Collaborative features

## Development Guidelines

### Adding a New Feature

1. **Database:** Add tables/columns in Supabase
2. **Types:** Run `supabase gen types typescript` to update types
3. **Server Actions:** Create actions in `lib/actions/`
4. **UI:** Build page/components using shadcn/ui
5. **RLS:** Ensure proper security policies

### Testing Strategy

- **Unit Tests:** Utility functions, helpers
- **Integration Tests:** Server actions with test database
- **E2E Tests:** Critical user flows (Playwright)

### Code Quality

- ESLint for code standards
- TypeScript strict mode
- Prettier for formatting
- Pre-commit hooks with Husky
