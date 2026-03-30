'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export type CreateTeamState = {
    error?: string
    fieldErrors?: Record<string, string>
}

export type JoinRequestState = {
    error?: string
    success?: string
}

// ─────────────────────────────────────────────────────────────
//  createTeamAction  (unchanged)
// ─────────────────────────────────────────────────────────────
export async function createTeamAction(
    _prevState: CreateTeamState,
    formData: FormData
): Promise<CreateTeamState> {
    const supabase = await createClient()

    // ── Auth ────────────────────────────────────────────────────
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) return { error: 'You must be signed in.' }

    // ── Extract fields ──────────────────────────────────────────
    const hackathonId = (formData.get('hackathon_id') as string | null) ?? ''
    const teamName = (formData.get('team_name') as string | null)?.trim() ?? ''
    const maxMembersRaw = (formData.get('max_members') as string | null) ?? '4'
    const maxMembers = parseInt(maxMembersRaw, 10)

    // ── Validation (basic) ──────────────────────────────────────
    const fieldErrors: Record<string, string> = {}
    if (!hackathonId) fieldErrors.hackathon_id = 'Hackathon ID is missing.'
    if (!teamName) fieldErrors.team_name = 'Team name is required.'
    if (teamName.length > 60) fieldErrors.team_name = 'Team name must be 60 characters or fewer.'
    if (isNaN(maxMembers) || maxMembers < 2)
        fieldErrors.max_members = 'Team size must be at least 2.'
    if (Object.keys(fieldErrors).length > 0) return { fieldErrors }

    // ── Fetch hackathon to get max_team_size cap ────────────────
    const { data: hackathon } = await supabase
        .from('hackathons')
        .select('max_team_size, deadline')
        .eq('id', hackathonId)
        .single()

    if (!hackathon) return { error: 'Hackathon not found.' }

    const hackathonMaxSize = hackathon.max_team_size ?? 20
    if (maxMembers > hackathonMaxSize) {
        return {
            fieldErrors: {
                max_members: `Team size cannot exceed ${hackathonMaxSize} (set by the hackathon poster).`,
            },
        }
    }

    // ── Ensure profile row exists ────────────────────────────────
    const { error: profileError } = await supabase
        .from('profiles')
        .upsert(
            { user_id: user.id, college_email: user.email! },
            { onConflict: 'user_id', ignoreDuplicates: true }
        )
    if (profileError) {
        console.error('[createTeamAction] profile upsert failed:', profileError)
        return { error: `Profile error: ${profileError.message}` }
    }

    // ── Check user isn't already on a team for this hackathon ───
    const { data: existingMembership } = await supabase
        .from('team_members')
        .select('team_id, teams!inner(hackathon_id)')
        .eq('user_id', user.id)
        .eq('teams.hackathon_id', hackathonId)
        .maybeSingle()

    if (existingMembership) {
        return { error: 'You are already a member of a team for this hackathon.' }
    }

    // ── Create the team ─────────────────────────────────────────
    const { data: team, error: teamError } = await supabase
        .from('teams')
        .insert({
            hackathon_id: hackathonId,
            team_name: teamName,
            leader_user_id: user.id,
            max_members: maxMembers,
            status: 'OPEN',
        })
        .select('id')
        .single()

    if (teamError) {
        console.error('[createTeamAction] team insert failed:', {
            code: teamError.code,
            message: teamError.message,
            hint: teamError.hint,
        })
        if (teamError.code === '23505') {
            return { fieldErrors: { team_name: 'A team with that name already exists for this hackathon (case-insensitive).' } }
        }
        return { error: `Failed to create team (${teamError.code}): ${teamError.message}` }
    }

    // ── Auto-add creator as LEADER in team_members ──────────────
    const { error: memberError } = await supabase
        .from('team_members')
        .insert({
            team_id: team.id,
            user_id: user.id,
            role: 'LEADER',
        })

    if (memberError) {
        await supabase.from('teams').delete().eq('id', team.id)
        console.error('[createTeamAction] team_members insert failed:', memberError)
        return { error: `Team was created but leader assignment failed: ${memberError.message}` }
    }

    redirect(`/dashboard/hackathons/${hackathonId}`)
}

// ─────────────────────────────────────────────────────────────
//  requestToJoinAction  — student requests to join a team
// ─────────────────────────────────────────────────────────────
export async function requestToJoinAction(
    _prevState: JoinRequestState,
    formData: FormData
): Promise<JoinRequestState> {
    const supabase = await createClient()

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) return { error: 'You must be signed in.' }

    const teamId = (formData.get('team_id') as string | null) ?? ''
    const hackathonId = (formData.get('hackathon_id') as string | null) ?? ''
    if (!teamId || !hackathonId) return { error: 'Missing team or hackathon ID.' }

    // ── Guard: not already a member of any team for this hackathon ──
    const { data: existingMembership } = await supabase
        .from('team_members')
        .select('team_id, teams!inner(hackathon_id)')
        .eq('user_id', user.id)
        .eq('teams.hackathon_id', hackathonId)
        .maybeSingle()

    if (existingMembership) {
        return { error: 'You are already on a team for this hackathon.' }
    }

    // ── Guard: team must not be FULL ─────────────────────────────
    const { data: team } = await supabase
        .from('teams')
        .select('status, max_members, team_members(user_id)')
        .eq('id', teamId)
        .single()

    if (!team) return { error: 'Team not found.' }
    if (team.status === 'FULL' || (team.team_members?.length ?? 0) >= team.max_members) {
        return { error: 'This team is already full.' }
    }

    // ── Ensure profile row exists ─────────────────────────────────
    await supabase
        .from('profiles')
        .upsert(
            { user_id: user.id, college_email: user.email! },
            { onConflict: 'user_id', ignoreDuplicates: true }
        )

    // ── Insert join request ──────────────────────────────────────
    const { error: insertError } = await supabase
        .from('join_requests')
        .insert({ team_id: teamId, user_id: user.id, status: 'PENDING' })

    if (insertError) {
        if (insertError.code === '23505') {
            return { error: 'You already have a pending request for this team.' }
        }
        console.error('[requestToJoinAction] insert failed:', insertError)
        return { error: `Failed to send request: ${insertError.message}` }
    }

    revalidatePath(`/dashboard/hackathons/${hackathonId}`)
    return { success: 'Request sent! The team leader will review it.' }
}

// ─────────────────────────────────────────────────────────────
//  approveRequestAction  — leader approves, user becomes MEMBER
// ─────────────────────────────────────────────────────────────
export async function approveRequestAction(
    _prevState: JoinRequestState,
    formData: FormData
): Promise<JoinRequestState> {
    const supabase = await createClient()

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) return { error: 'You must be signed in.' }

    const requestId = (formData.get('request_id') as string | null) ?? ''
    const teamId = (formData.get('team_id') as string | null) ?? ''
    const requesterUserId = (formData.get('requester_user_id') as string | null) ?? ''
    const hackathonId = (formData.get('hackathon_id') as string | null) ?? ''

    if (!requestId || !teamId || !requesterUserId || !hackathonId) {
        return { error: 'Missing required fields.' }
    }

    // ── Verify caller is the team leader ─────────────────────────
    const { data: team } = await supabase
        .from('teams')
        .select('leader_user_id, max_members, team_members(user_id)')
        .eq('id', teamId)
        .single()

    if (!team) return { error: 'Team not found.' }
    if (team.leader_user_id !== user.id) return { error: 'Only the team leader can approve requests.' }

    const currentCount = team.team_members?.length ?? 0
    if (currentCount >= team.max_members) {
        return { error: 'Team is already full — cannot approve more members.' }
    }

    // ── Add requester as MEMBER ───────────────────────────────────
    const { error: memberError } = await supabase
        .from('team_members')
        .insert({ team_id: teamId, user_id: requesterUserId, role: 'MEMBER' })

    if (memberError) {
        // Already a member (23505) — still clean up the request
        if (memberError.code !== '23505') {
            console.error('[approveRequestAction] team_members insert failed:', memberError)
            return { error: `Failed to add member: ${memberError.message}` }
        }
    }

    // ── Delete the join_request row ───────────────────────────────
    const { error: deleteError } = await supabase
        .from('join_requests')
        .delete()
        .eq('id', requestId)

    if (deleteError) {
        console.error('[approveRequestAction] delete failed:', deleteError)
        return { error: `Member added but request cleanup failed: ${deleteError.message}` }
    }

    // ── If now full, set team status = FULL ───────────────────────
    if (currentCount + 1 >= team.max_members) {
        await supabase
            .from('teams')
            .update({ status: 'FULL' })
            .eq('id', teamId)
    }

    revalidatePath(`/dashboard/hackathons/${hackathonId}`)
    return { success: 'Member approved and added to the team!' }
}

// ─────────────────────────────────────────────────────────────
//  rejectRequestAction  — leader rejects, request is deleted
// ─────────────────────────────────────────────────────────────
export async function rejectRequestAction(
    _prevState: JoinRequestState,
    formData: FormData
): Promise<JoinRequestState> {
    const supabase = await createClient()

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) return { error: 'You must be signed in.' }

    const requestId = (formData.get('request_id') as string | null) ?? ''
    const teamId = (formData.get('team_id') as string | null) ?? ''
    const hackathonId = (formData.get('hackathon_id') as string | null) ?? ''

    if (!requestId || !teamId || !hackathonId) return { error: 'Missing required fields.' }

    // ── Verify caller is the team leader ─────────────────────────
    const { data: team } = await supabase
        .from('teams')
        .select('leader_user_id')
        .eq('id', teamId)
        .single()

    if (!team) return { error: 'Team not found.' }
    if (team.leader_user_id !== user.id) return { error: 'Only the team leader can reject requests.' }

    // ── Delete the join_request row ───────────────────────────────
    const { error: deleteError } = await supabase
        .from('join_requests')
        .delete()
        .eq('id', requestId)

    if (deleteError) {
        console.error('[rejectRequestAction] delete failed:', deleteError)
        return { error: `Failed to reject request: ${deleteError.message}` }
    }

    revalidatePath(`/dashboard/hackathons/${hackathonId}`)
    return { success: 'Request rejected.' }
}
