import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
    Users,
    Crown,
    Calendar,
    Globe,
    Monitor,
    MapPin,
    ExternalLink,
    Clock,
    UserCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const DUBAI_TZ = 'Asia/Dubai'

function isActive(deadline: string) {
    return new Date(deadline) > new Date(new Date().toLocaleString('en-US', { timeZone: DUBAI_TZ }))
}

function fmtDeadline(deadline: string) {
    return new Date(deadline).toLocaleDateString('en-AE', {
        timeZone: DUBAI_TZ,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

function daysUntil(deadline: string) {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: DUBAI_TZ }))
    return Math.ceil((new Date(deadline).getTime() - now.getTime()) / 86_400_000)
}

const MODE_META: Record<string, { icon: React.ElementType; cls: string; label: string }> = {
    online: { icon: Monitor, cls: 'text-blue-400 bg-blue-500/10 border-blue-500/20', label: 'Online' },
    offline: { icon: MapPin, cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20', label: 'In-person' },
    hybrid: { icon: Globe, cls: 'text-violet-400 bg-violet-500/10 border-violet-500/20', label: 'Hybrid' },
}

type TeamRow = {
    id: string
    team_name: string
    status: string
    max_members: number
    leader_user_id: string
    hackathon_id: string
    myRole: string
    team_members: { user_id: string }[]
    hackathons: {
        id: string
        title: string
        deadline: string
        mode: string
        links: string | null
    } | null
}

// ── Single team card ─────────────────────────────────────────
function TeamCard({ team }: { team: TeamRow }) {
    const hack = team.hackathons
    const active = hack ? isActive(hack.deadline) : false
    const days = hack ? daysUntil(hack.deadline) : 0
    const memberCount = team.team_members.length
    const spotsLeft = team.max_members - memberCount
    const isLeader = team.myRole === 'LEADER'
    const mode = hack ? (MODE_META[hack.mode] ?? MODE_META.online) : MODE_META.online
    const ModeIcon = mode.icon

    return (
        <div
            className={cn(
                // Glassmorphism bento card
                'relative flex flex-col gap-4 rounded-2xl border p-5',
                'bg-white/5 backdrop-blur-sm',
                'shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]',
                'transition-all duration-200 hover:bg-white/[0.07] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]',
                isLeader
                    ? 'border-amber-500/30'
                    : 'border-white/10'
            )}
        >
            {/* ── Header row ── */}
            <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-zinc-100 leading-tight">
                    {team.team_name}
                </h3>
                <Badge
                    variant="outline"
                    className={cn(
                        'text-[10px] shrink-0 gap-1 font-semibold',
                        isLeader
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                    )}
                >
                    {isLeader && <Crown className="h-2.5 w-2.5" />}
                    {isLeader ? 'Leader' : 'Member'}
                </Badge>
            </div>

            {/* ── Hackathon link ── */}
            {hack && (
                <Link
                    href={`/dashboard/hackathons/${hack.id}`}
                    className="block text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline truncate -mt-2"
                >
                    {hack.title}
                </Link>
            )}

            {/* ── Meta row ── */}
            <div className="flex items-center flex-wrap gap-3 text-xs text-zinc-200">
                <span className={cn('flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium', mode.cls)}>
                    <ModeIcon className="h-3 w-3" />
                    {mode.label}
                </span>
                <span className="flex items-center gap-1 text-zinc-200">
                    <Users className="h-3 w-3" />
                    {memberCount}/{team.max_members}
                </span>
                {spotsLeft > 0 && active && (
                    <span className="text-white font-bold">{spotsLeft} spot{spotsLeft !== 1 ? 's' : ''} left</span>
                )}
            </div>

            {/* ── Deadline ── */}
            {hack && (
                <div className={cn(
                    'flex items-center gap-1.5 text-xs',
                    active
                        ? (days <= 3 ? 'text-red-400' : days <= 7 ? 'text-amber-300' : 'text-zinc-200')
                        : 'text-zinc-400 line-through'
                )}>
                    {active ? <Clock className="h-3 w-3 shrink-0" /> : <Calendar className="h-3 w-3 shrink-0" />}
                    {active
                        ? days === 0 ? 'Closes today' : days === 1 ? 'Closes tomorrow' : `${days} days left`
                        : `Closed · ${fmtDeadline(hack.deadline)}`}
                </div>
            )}

            {/* ── Actions ── */}
            <div className="flex gap-2 mt-auto pt-1 border-t border-white/[0.06]">
                {hack && (
                    <Link href={`/dashboard/hackathons/${hack.id}`} className="flex-1">
                        <Button
                            variant="outline"
                            size="sm"
                            className="w-full h-8 text-xs border-white/10 bg-white/[0.04] hover:bg-white/[0.08] hover:text-white"
                        >
                            View Team
                        </Button>
                    </Link>
                )}
                {hack?.links && (
                    <a href={hack.links} target="_blank" rel="noopener noreferrer">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2.5 text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                    </a>
                )}
            </div>
        </div>
    )
}

// ── Section wrapper ──────────────────────────────────────────
function TeamSection({
    title,
    icon: Icon,
    iconClass,
    teams,
    emptyLabel,
}: {
    title: string
    icon: React.ElementType
    iconClass: string
    teams: TeamRow[]
    emptyLabel: string
}) {
    return (
        <section className="space-y-3">
            {/* Section header */}
            <div className="flex items-center gap-2.5">
                <div className={cn('flex h-7 w-7 items-center justify-center rounded-lg', iconClass)}>
                    <Icon className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold text-white tracking-tight">{title}</h2>
                <Badge
                    variant="outline"
                    className="ml-1 text-[10px] px-1.5 bg-white/[0.04] text-zinc-400 border-white/10"
                >
                    {teams.length}
                </Badge>
            </div>

            {teams.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-white/[0.07] bg-white/[0.02] px-5 py-4">
                    <p className="text-xs text-zinc-500">{emptyLabel}</p>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {teams.map((t) => <TeamCard key={t.id} team={t} />)}
                </div>
            )}
        </section>
    )
}

// ── Page ─────────────────────────────────────────────────────
export default async function MyTeamsPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return notFound()

    const { data: memberships } = await supabase
        .from('team_members')
        .select(`
      role,
      teams (
        id,
        team_name,
        status,
        max_members,
        leader_user_id,
        hackathon_id,
        hackathons (
          id,
          title,
          deadline,
          mode,
          links
        ),
        team_members ( user_id )
      )
    `)
        .eq('user_id', user.id)
        .order('role', { ascending: true })

    const teams: TeamRow[] = (memberships ?? [])
        .filter((m) => m.teams !== null)
        .map((m) => ({
            ...(m.teams as unknown as Omit<TeamRow, 'myRole'>),
            myRole: m.role as string,
        }))

    const leaderTeams = teams.filter((t) => t.myRole === 'LEADER')
    const memberTeams = teams.filter((t) => t.myRole !== 'LEADER')

    return (
        <div className="space-y-8">
            {/* ── Page header ── */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">My Teams</h1>
                <p className="mt-1 text-sm text-zinc-400">
                    Teams you lead or are a member of across all hackathons.
                </p>
            </div>

            {teams.length === 0 ? (
                // ── Global empty state ──
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.02] py-20 text-center">
                    <Users className="h-10 w-10 text-zinc-600 mb-3" />
                    <h3 className="text-sm font-semibold text-zinc-300">No teams yet</h3>
                    <p className="mt-1 text-xs text-zinc-500 max-w-xs leading-relaxed">
                        Browse an active hackathon, create a team or request to join one — it&apos;ll appear here.
                    </p>
                    <Link href="/dashboard" className="mt-4">
                        <Button size="sm" variant="outline" className="text-xs gap-1.5 border-white/10 hover:bg-white/[0.06]">
                            Browse Hackathons
                        </Button>
                    </Link>
                </div>
            ) : (
                // ── Bento grid with two sections ──
                <div className="space-y-8">
                    <TeamSection
                        title="Teams You Lead"
                        icon={Crown}
                        iconClass="bg-amber-500/15 text-amber-400"
                        teams={leaderTeams}
                        emptyLabel="You haven't created a team yet. Head to any active hackathon to get started."
                    />
                    <TeamSection
                        title="Teams You Joined"
                        icon={UserCheck}
                        iconClass="bg-blue-500/15 text-blue-400"
                        teams={memberTeams}
                        emptyLabel="You haven't joined any teams as a member yet."
                    />
                </div>
            )}
        </div>
    )
}
