import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import HackathonDetailClient from './client'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params
    const supabase = await createClient()
    const { data } = await supabase
        .from('hackathons')
        .select('title, organizer')
        .eq('id', id)
        .single()
    return {
        title: data ? `${data.title} — BITS Hackathon Hub` : 'Hackathon Detail',
    }
}

export default async function HackathonDetailPage({ params }: Props) {
    const { id } = await params
    const supabase = await createClient()

    // ── Auth ──────────────────────────────────────────────────
    const {
        data: { user },
    } = await supabase.auth.getUser()
    if (!user) return notFound()

    // ── Hackathon ────────────────────────────────────────────
    const { data: hackathon, error: hackErr } = await supabase
        .from('hackathons')
        .select('*')
        .eq('id', id)
        .single()

    if (hackErr || !hackathon) return notFound()

    // ── Teams + member counts for this hackathon ─────────────
    const { data: teams } = await supabase
        .from('teams')
        .select(`
      id,
      team_name,
      status,
      max_members,
      leader_user_id,
      team_members ( user_id, role )
    `)
        .eq('hackathon_id', id)
        .order('created_at', { ascending: true })

    const teamIds = (teams ?? []).map((t) => t.id)

    // ── Pending join requests for all teams on this hackathon ─
    // Fetched only when there are teams — the RLS policy ensures
    // each user only sees requests for teams they lead or submitted
    const { data: allPendingRequests } = teamIds.length > 0
        ? await supabase
            .from('join_requests')
            .select(`
          id,
          team_id,
          user_id,
          created_at,
          profiles ( name, college_email, phone_number, consent )
        `)
            .in('team_id', teamIds)
            .eq('status', 'PENDING')
            .order('created_at', { ascending: true })
        : { data: [] }

    // ── Is the current user already on a team here? ──────────
    const userTeam = (teams ?? []).find((t) =>
        t.team_members.some((m: { user_id: string }) => m.user_id === user.id)
    )

    type PendingRequest = {
        id: string
        team_id: string
        user_id: string
        created_at: string
        profiles: {
            name: string | null
            college_email: string
            phone_number: string | null
            consent: boolean | null
        } | null
    }

    // ── Which teams does the current user have a pending request for? ─
    const userPendingTeamIds = new Set(
        (allPendingRequests ?? [])
            .filter((r) => r.user_id === user.id)
            .map((r) => r.team_id)
    )

    return (
        <HackathonDetailClient
            hackathon={hackathon}
            teams={teams ?? []}
            currentUserId={user.id}
            userTeamId={userTeam?.id ?? null}
            pendingRequests={(allPendingRequests ?? []).map((r) => ({
                ...r,
                // Supabase returns profiles as array for joins; normalise to single object
                profiles: Array.isArray(r.profiles) ? (r.profiles[0] ?? null) : r.profiles,
            })) as PendingRequest[]}
            userPendingTeamIds={Array.from(userPendingTeamIds)}
        />
    )
}
