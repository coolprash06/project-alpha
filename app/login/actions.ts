'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

// PRD §7 — BITS domain allow-list (Triple Lock: Layer 2 — Server)
const ALLOWED_DOMAIN = 'dubai.bits-pilani.ac.in'

function isDomainAllowed(email: string): boolean {
    const trimmed = email.trim().toLowerCase()
    return trimmed.endsWith(`@${ALLOWED_DOMAIN}`)
}

/**
 * Send a Magic Link (OTP email) to the user.
 * Domain restriction is enforced HERE at the server — not just in the UI.
 * Supabase will send the OTP; user clicks the link or pastes the 6-digit code.
 */
export async function signInWithOtp(formData: FormData) {
    const email = (formData.get('email') as string | null)?.trim() ?? ''

    // Triple Lock Layer 2: Server-side domain validation
    if (!email || !isDomainAllowed(email)) {
        return {
            error: `Only @${ALLOWED_DOMAIN} email addresses are allowed.`,
        }
    }

    const supabase = await createClient()

    const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
            // Redirect target after the user clicks the magic link in their inbox
            emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/auth/callback`,
            shouldCreateUser: true,
        },
    })

    if (error) {
        return { error: error.message }
    }

    return { success: true }
}

/**
 * Sign out the current user and redirect to /login.
 */
export async function signOut() {
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect('/login')
}
