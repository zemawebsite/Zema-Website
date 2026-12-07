'use client'

import { logout } from '@/lib/actions/auth'
import { Button } from '@/components/ui/button'

export function LogoutButton() {
    return (
        <form action={logout}>
            <Button variant="outline" type="submit">
                Logout
            </Button>
        </form>
    )
}
