import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getUserProfile } from '@/lib/actions/auth'
import { Header } from '@/components/Header'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const profile = await getUserProfile()

    if (!profile) {
        redirect('/auth/login')
    }

    if (profile.role !== 'teacher') {
        // Redirect students back to home if they try to access dashboard
        redirect('/')
    }

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <div className="flex-1 container mx-auto px-4 py-8 flex">
                <aside className="w-64 pr-8 border-r hidden md:block">
                    <nav className="space-y-2">
                        <Link
                            href="/dashboard"
                            className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
                        >
                            Overview
                        </Link>
                        <Link
                            href="/dashboard/design"
                            className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium text-blue-600 bg-blue-50"
                        >
                            Design Quizzes
                        </Link>
                        <Link
                            href="/dashboard/assignments"
                            className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium text-gray-600"
                        >
                            Assignments
                        </Link>
                        <Link
                            href="/dashboard/grades"
                            className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium text-gray-600"
                        >
                            Grades
                        </Link>
                    </nav>
                </aside>
                <main className="flex-1 pl-0 md:pl-8">
                    {children}
                </main>
            </div>
        </div>
    )
}
