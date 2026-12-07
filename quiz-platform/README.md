# Quiz Platform - ThatQuiz.org Clone

An educational quiz platform built with Next.js 15, TypeScript, Supabase, and shadcn/ui.

## Features

- Public landing page with topic-based practice quizzes
- Test code system for assigned quizzes
- Email/password authentication with Supabase
- Student progress tracking
- Server-side rendering and server actions
- Full TypeScript support
- Modern UI with Tailwind CSS and shadcn/ui

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Authentication**: Supabase Auth
- **Database**: Supabase PostgreSQL
- **Deployment**: Vercel-ready

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A Supabase account and project

### Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Copy the environment variables template:

```bash
cp .env.local.example .env.local
```

3. Update `.env.local` with your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Database Setup

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Run the SQL script from `DATABASE_SCHEMA.sql` (see below)
4. Verify tables are created in the Table Editor

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                        # Next.js App Router pages
│   ├── auth/                  # Authentication pages

│   ├── api/auth/callback/     # Supabase auth callback
│   └── page.tsx               # Landing page
├── components/                # React components
│   ├── ui/                    # shadcn/ui components
│   ├── Header.tsx
│   ├── TopicGrid.tsx
│   └── TestCodeInput.tsx
├── lib/                       # Utilities and configurations
│   ├── supabase/              # Supabase clients
│   ├── actions/               # Server actions
│   └── utils.ts
└── types/                     # TypeScript type definitions
```

## Database Schema

See `DATABASE_SCHEMA.sql` for the complete database setup including:
- User profiles with roles
- Classes (teacher groups)
- Quizzes (teacher-created tests)
- Assignments (quizzes assigned with codes)
- Attempts (student submissions)
- Row Level Security policies

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the repository in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Update Supabase Redirect URLs

In Supabase Dashboard > Authentication > URL Configuration, add:
- `https://your-domain.vercel.app/api/auth/callback`

## Development Roadmap

- [ ] Quiz builder UI for teachers
- [ ] Question generation for procedural quizzes
- [ ] Assignment creation with code generation
- [ ] Quiz taking interface with timer
- [ ] Gradebook and analytics
- [ ] Student progress tracking
- [ ] Export results to CSV

## License

MIT
