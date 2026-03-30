import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

/**
 * PRD §7 — Triple Lock Layer 2 (server-side domain re-validation at callback)
 * Even if someone fabricates a magic link URL directly, this callback
 * checks the resulting session email against the BITS domain before
 * allowing the session to persist.
 */
const ALLOWED_DOMAIN = 'dubai.bits-pilani.ac.in'

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const next = searchParams.get('next') ?? '/dashboard'

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)

        if (!error) {
            // Triple Lock Layer 2: Re-validate domain after session exchange
            const {
                data: { user },
            } = await supabase.auth.getUser()

            const email = user?.email ?? ''
            if (!email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)) {
                // Revoke the session immediately — non-BITS email slipped through
                await supabase.auth.signOut()
                return NextResponse.redirect(
                    `${origin}/login?error=domain_not_allowed`
                )
            }

            return NextResponse.redirect(`${origin}${next}`)
        }
    }

    // Return to login on error
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`)
}
