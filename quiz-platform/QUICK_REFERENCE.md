# Quick Reference

Quick commands and code snippets for common tasks.

## Development Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## File Locations Quick Reference

### Key Configuration Files
```
package.json              - Dependencies
tsconfig.json             - TypeScript config
tailwind.config.ts        - Tailwind config
next.config.js            - Next.js config
middleware.ts             - Auth middleware
.env.local               - Environment variables (create this)
```

### App Structure
```
src/app/
  layout.tsx             - Root layout
  page.tsx               - Landing page
  globals.css            - Global styles
  auth/login/page.tsx    - Login page
  auth/signup/page.tsx   - Signup page
  dashboard/page.tsx     - Teacher dashboard
  api/auth/callback/route.ts - Auth callback
```

### Components
```
src/components/
  Header.tsx             - Site header
  LogoutButton.tsx       - Logout button
  TopicGrid.tsx          - Practice topics
  TestCodeInput.tsx      - Test code input
  ui/                    - shadcn/ui components
```

### Library Code
```
src/lib/
  utils.ts               - Helper functions
  supabase/client.ts     - Browser Supabase client
  supabase/server.ts     - Server Supabase client
  actions/auth.ts        - Auth server actions
```

## Common Code Patterns

### Creating a New Page

```typescript
// src/app/my-page/page.tsx
export default function MyPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold">My Page</h1>
    </div>
  )
}
```

### Creating a Server Action

```typescript
// src/lib/actions/my-actions.ts
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function myAction(formData: FormData) {
  const supabase = await createClient()
  
  const data = {
    field: formData.get('field') as string,
  }
  
  const { error } = await supabase
    .from('table_name')
    .insert(data)
  
  if (error) {
    return { error: error.message }
  }
  
  revalidatePath('/path-to-revalidate')
  return { success: true }
}
```

### Using Server Actions in Forms

```typescript
// In a server component
import { myAction } from '@/lib/actions/my-actions'

export default function MyForm() {
  return (
    <form action={myAction}>
      <input name="field" required />
      <button type="submit">Submit</button>
    </form>
  )
}
```

### Fetching Data in Server Component

```typescript
// src/app/my-page/page.tsx
import { createClient } from '@/lib/supabase/server'

export default async function MyPage() {
  const supabase = await createClient()
  
  const { data: items } = await supabase
    .from('table_name')
    .select('*')
  
  return (
    <div>
      {items?.map(item => (
        <div key={item.id}>{item.name}</div>
      ))}
    </div>
  )
}
```

### Creating a Client Component

```typescript
// src/components/MyComponent.tsx
'use client'

import { useState } from 'react'

export function MyComponent() {
  const [count, setCount] = useState(0)
  
  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  )
}
```

### Protected Page Pattern

```typescript
// src/app/protected/page.tsx
import { getUser } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'

export default async function ProtectedPage() {
  const user = await getUser()
  
  if (!user) {
    redirect('/auth/login')
  }
  
  return <div>Protected content</div>
}
```

## Database Queries

### Insert Data
```typescript
const { data, error } = await supabase
  .from('table_name')
  .insert({ column: 'value' })
  .select()
  .single()
```

### Query Data
```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('column', 'value')
```

### Update Data
```typescript
const { data, error } = await supabase
  .from('table_name')
  .update({ column: 'new_value' })
  .eq('id', id)
```

### Delete Data
```typescript
const { error } = await supabase
  .from('table_name')
  .delete()
  .eq('id', id)
```

## Styling Shortcuts

### Common Tailwind Classes
```
Container:     container mx-auto px-4
Spacing:       py-8 px-4 space-y-4
Text:          text-2xl font-bold text-primary
Button:        bg-primary text-white px-4 py-2 rounded-md
Card:          border rounded-lg shadow-sm p-6
Grid:          grid grid-cols-1 md:grid-cols-2 gap-4
Flex:          flex items-center justify-between
```

### Using shadcn/ui Components
```typescript
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Usage
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    <Label htmlFor="name">Name</Label>
    <Input id="name" />
    <Button>Submit</Button>
  </CardContent>
</Card>
```

## Environment Variables

### Required Variables
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Accessing in Code
```typescript
// Client-side (NEXT_PUBLIC_ prefix required)
const url = process.env.NEXT_PUBLIC_SUPABASE_URL

// Server-side (no prefix required)
const secret = process.env.MY_SECRET
```

## Debugging Tips

### Server Logs
```typescript
'use server'

export async function myAction() {
  console.log('This appears in terminal, not browser')
  // ...
}
```

### Client Logs
```typescript
'use client'

export function MyComponent() {
  console.log('This appears in browser console')
  // ...
}
```

### Error Handling
```typescript
try {
  const { data, error } = await supabase.from('table').select()
  if (error) throw error
  return { success: true, data }
} catch (error) {
  console.error('Error:', error)
  return { error: error.message }
}
```

## Git Commands

```bash
# Initial setup
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/username/repo.git
git push -u origin main

# Regular workflow
git add .
git commit -m "Description of changes"
git push
```

## Supabase CLI (Optional)

```bash
# Install
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-id

# Generate types
supabase gen types typescript --linked > src/types/database.types.ts

# Run migrations
supabase db push
```

## Common Issues & Fixes

### Issue: Module not found
```bash
rm -rf node_modules .next
npm install
```

### Issue: Build errors
```bash
npm run lint
# Fix any errors shown
npm run build
```

### Issue: Auth not working
1. Check .env.local has correct values
2. Verify Supabase redirect URLs
3. Clear browser cookies
4. Check middleware.ts is present

### Issue: Database errors
1. Verify RLS policies are created
2. Check user is authenticated
3. Verify table/column names match schema

## Useful VS Code Extensions

- ESLint
- Prettier
- Tailwind CSS IntelliSense
- TypeScript and JavaScript Language Features
- PostCSS Language Support

## Production Checklist

- [ ] All environment variables set in Vercel
- [ ] Database schema deployed to Supabase
- [ ] Redirect URLs updated in Supabase
- [ ] Build completes without errors
- [ ] Test auth flow in production
- [ ] Check browser console for errors
- [ ] Verify HTTPS is working

## Performance Tips

```typescript
// Parallel data fetching
const [user, stats] = await Promise.all([
  getUser(),
  getStats(),
])

// Conditional rendering
{user && <UserProfile user={user} />}

// Lazy loading
const HeavyComponent = dynamic(() => import('./HeavyComponent'))
```

## Adding shadcn/ui Components

```bash
# If you need more components
npx shadcn-ui@latest add [component-name]

# Examples:
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add toast
```

## Routes Quick Reference

```
/                          - Landing page (public)
/auth/login                - Login page
/auth/signup               - Signup page
/dashboard                 - Teacher dashboard (protected)
/api/auth/callback         - Auth callback (internal)
```

## Database Tables Quick Reference

```
profiles      - User roles and info
classes       - Teacher groups
quizzes       - Quiz definitions
assignments   - Assigned quizzes with codes
attempts      - Student submissions
```
