'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

const DUBAI_TZ = 'Asia/Dubai'

function isDubaiPast(deadlineLocalStr: string): boolean {
    const nowDubai = new Date(
        new Date().toLocaleString('en-US', { timeZone: DUBAI_TZ })
    )
    const inputDate = new Date(deadlineLocalStr)
    return inputDate <= nowDubai
}

export type PostHackathonState = {
    error?: string
    fieldErrors?: Record<string, string>
}

export async function postHackathonAction(
    _prevState: PostHackathonState,
    formData: FormData
): Promise<PostHackathonState> {
    const supabase = await createClient()

    // ── Auth check ──────────────────────────────────────────────
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return { error: 'You must be signed in to post a hackathon.' }
    }

    // ── Extract fields ──────────────────────────────────────────
    const title = (formData.get('title') as string | null)?.trim() ?? ''
    const organizer = (formData.get('organizer') as string | null)?.trim() ?? ''
    const mode = (formData.get('mode') as string | null) ?? ''
    const deadlineRaw = (formData.get('deadline') as string | null) ?? ''
    const description = (formData.get('description') as string | null)?.trim() ?? ''
    const links = (formData.get('links') as string | null)?.trim() ?? ''
    const tagsRaw = (formData.get('tags') as string | null)?.trim() ?? ''
    const maxTeamSizeRaw = (formData.get('max_team_size') as string | null) ?? '7'
    const maxTeamSize = parseInt(maxTeamSizeRaw, 10)

    // ── Field-level validation ──────────────────────────────────
    const fieldErrors: Record<string, string> = {}
    if (!title) fieldErrors.title = 'Title is required.'
    if (!organizer) fieldErrors.organizer = 'Organiser is required.'
    if (!['online', 'offline', 'hybrid'].includes(mode))
        fieldErrors.mode = 'Please select a valid mode.'
    if (!deadlineRaw) {
        fieldErrors.deadline = 'Deadline is required.'
    } else if (isDubaiPast(deadlineRaw)) {
        fieldErrors.deadline = 'Deadline must be in the future (Dubai time).'
    }
    if (links && !/^https?:\/\/.+/.test(links))
        fieldErrors.links = 'Link must be a valid URL starting with http(s)://.'
    if (isNaN(maxTeamSize) || maxTeamSize < 1 || maxTeamSize > 20)
        fieldErrors.max_team_size = 'Max team size must be between 1 and 20.'

    if (Object.keys(fieldErrors).length > 0) return { fieldErrors }

    // ── Ensure profile row exists (handles pre-migration signups) ─
    // The hackathons table has FK: posted_by_user_id → profiles.user_id
    // If the user signed up before migrations ran, the trigger never fired.
    // We upsert here so inserts never fail due to a missing profile row.
    const { error: profileError } = await supabase
        .from('profiles')
        .upsert(
            { user_id: user.id, college_email: user.email! },
            { onConflict: 'user_id', ignoreDuplicates: true }
        )

    if (profileError) {
        console.error('[postHackathonAction] profile upsert failed:', profileError)
        return {
            error: `Could not create your profile: ${profileError.message}. Make sure the SQL migrations have been run in Supabase.`,
        }
    }

    // ── Parse tags ──────────────────────────────────────────────
    const tags = tagsRaw
        ? tagsRaw
            .split(',')
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)
            .slice(0, 8)
        : []

    // ── Convert datetime-local → ISO (UTC) for TIMESTAMPTZ ─────
    const deadline = new Date(deadlineRaw).toISOString()

    // ── Insert hackathon ────────────────────────────────────────
    const { error: dbError } = await supabase.from('hackathons').insert({
        title,
        organizer,
        mode,
        deadline,
        description: description || null,
        links: links || null,
        tags,
        max_team_size: maxTeamSize,
        posted_by_user_id: user.id,
        last_edited_by_user_id: user.id,
    })

    if (dbError) {
        console.error('[postHackathonAction] hackathon insert failed:', {
            code: dbError.code,
            message: dbError.message,
            details: dbError.details,
            hint: dbError.hint,
        })
        return {
            error: `Failed to post hackathon (${dbError.code}): ${dbError.message}${dbError.hint ? ` — ${dbError.hint}` : ''}`,
        }
    }

    // ── Redirect on success ─────────────────────────────────────
    redirect('/dashboard')
}
