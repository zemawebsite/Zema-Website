# Setup Guide

Complete step-by-step guide to get the quiz platform running locally and deployed to production.

## Local Development Setup

### Step 1: Install Dependencies

```bash
cd quiz-platform
npm install
```

This will install all required packages including:
- Next.js 15
- React 19
- Supabase client libraries
- Tailwind CSS
- shadcn/ui components
- TypeScript

### Step 2: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Choose your organization
4. Enter project details:
   - Name: quiz-platform
   - Database Password: (choose a strong password)
   - Region: Choose closest to your users
5. Click "Create new project"
6. Wait for project initialization (2-3 minutes)

### Step 3: Get Supabase Credentials

Once your project is ready:

1. Go to Settings > API
2. Copy these values:
   - Project URL (under "Project URL")
   - anon/public key (under "Project API keys")

### Step 4: Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 5: Setup Database Schema

1. Open your Supabase project dashboard
2. Click on "SQL Editor" in the left sidebar
3. Click "New query"
4. Copy the entire contents of `DATABASE_SCHEMA.sql`
5. Paste into the SQL editor
6. Click "Run" or press Cmd/Ctrl + Enter
7. Verify success - you should see "Success. No rows returned"

### Step 6: Verify Database Setup

1. Go to "Table Editor" in Supabase dashboard
2. You should see these tables:
   - profiles
   - classes
   - quizzes
   - assignments
   - attempts

### Step 7: Configure Authentication

1. In Supabase dashboard, go to Authentication > URL Configuration
2. Add Site URL: `http://localhost:3000`
3. Add Redirect URLs:
   - `http://localhost:3000/api/auth/callback`

### Step 8: Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Step 9: Test the Application

1. **Test Landing Page:**
   - You should see the topic grid
   - Test code input should be visible

2. **Test Signup:**
   - Go to /auth/signup
   - Create a teacher account
   - Should redirect to /dashboard

3. **Test Login:**
   - Log out
   - Go to /auth/login
   - Log in with the account you created
   - Should redirect to /dashboard

## Production Deployment

### Deploy to Vercel

#### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/quiz-platform.git
git push -u origin main
```

#### Step 2: Import to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "Import Project"
3. Select your GitHub repository
4. Configure project:
   - Framework Preset: Next.js
   - Root Directory: ./
   - Build Command: (leave default)
   - Output Directory: (leave default)

#### Step 3: Add Environment Variables

In Vercel project settings, add:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
```

#### Step 4: Deploy

Click "Deploy" - Vercel will build and deploy your app.

#### Step 5: Update Supabase Auth URLs

1. Go to your Supabase project
2. Authentication > URL Configuration
3. Update:
   - Site URL: `https://your-domain.vercel.app`
   - Redirect URLs: Add `https://your-domain.vercel.app/api/auth/callback`

### Post-Deployment Verification

1. Visit your Vercel URL
2. Test signup/login flow
3. Verify dashboard access
4. Check browser console for errors

## Troubleshooting

### Common Issues

**Issue: "fetch failed" or connection errors**
- Check environment variables are set correctly
- Verify Supabase project is running (not paused)
- Check NEXT_PUBLIC_SUPABASE_URL doesn't have trailing slash

**Issue: "Invalid API key"**
- Verify you're using the `anon` key, not the `service_role` key
- Check for whitespace in .env.local

**Issue: "Row Level Security policy violation"**
- Check RLS policies were created correctly
- Run DATABASE_SCHEMA.sql again
- Verify user is authenticated when accessing protected resources

**Issue: Redirect loops**
- Clear browser cookies
- Check middleware.ts is properly configured
- Verify auth callback route exists

**Issue: "Module not found" errors**
- Run `npm install` again
- Delete `node_modules` and `.next` folders, then reinstall
- Check import paths use `@/` alias

### Enable Supabase Logs

1. Go to Supabase Dashboard > Logs
2. Select "API" to see request logs
3. Check for auth errors or policy violations

## Optional: Generate TypeScript Types

To get the latest database types:

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-id

# Generate types
supabase gen types typescript --linked > src/types/database.types.ts
```

## Development Tips

### Hot Reload Issues

If changes aren't reflecting:
```bash
# Delete .next folder and restart
rm -rf .next
npm run dev
```

### Database Changes

After modifying the database schema:
1. Update `DATABASE_SCHEMA.sql`
2. Run the new migration in Supabase SQL Editor
3. Regenerate types (if using Supabase CLI)

### Debugging Server Actions

Add console.logs in server actions - they'll appear in the terminal, not browser console:

```typescript
'use server'

export async function myAction() {
  console.log('This appears in terminal')
  // ...
}
```

## Next Steps

After successful setup:

1. Review `ARCHITECTURE.md` for system design
2. Read through the codebase to understand patterns
3. Start building the quiz creation interface
4. Implement question generation logic
5. Build the quiz-taking experience

## Support

For issues:
- Check Vercel deployment logs
- Review Supabase API logs
- Check browser console for client-side errors
- Verify environment variables are set correctly
