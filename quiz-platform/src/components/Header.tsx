import Link from 'next/link'
import { getUser } from '@/lib/actions/auth'
import { Button } from '@/components/ui/button'
import { LogoutButton } from './LogoutButton'

export async function Header() {
    const user = await getUser()

    return (
        <header className="border-b">
            <div className="container mx-auto px-4 py-4 flex items-center justify-between">
                <Link href="/" className="text-2xl font-bold text-primary">
                    QuizPlatform
                </Link>

                <nav className="flex items-center gap-4">
                    {user ? (
                        <>

                            <LogoutButton />
                        </>
                    ) : (
                        <>
                            <Link href="/auth/login">
                                <Button variant="ghost">Login</Button>
                            </Link>
                            <Link href="/auth/signup">
                                <Button>Sign Up</Button>
                            </Link>
                        </>
                    )}
                </nav>
            </div>
        </header>
    )
}
