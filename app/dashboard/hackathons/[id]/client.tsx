'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import {
    ArrowLeft,
    Calendar,
    Globe,
    MapPin,
    Monitor,
    Users,
    Plus,
    ExternalLink,
    AlertCircle,
    Loader2,
    Clock,
    Tag,
    Building2,
    Crown,
    CheckCircle2,
    XCircle,
    Send,
    Hourglass,
    Phone,
    Inbox,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
    createTeamAction,
    requestToJoinAction,
    approveRequestAction,
    rejectRequestAction,
    type CreateTeamState,
    type JoinRequestState,
} from './actions'
import { cn } from '@/lib/utils'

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

type Team = {
    id: string
    team_name: string
    status: string
    max_members: number
    leader_user_id: string
    team_members: { user_id: string; role: string }[]
}

type Hackathon = {
    id: string
    title: string
    organizer: string
    mode: string
    deadline: string
    description: string | null
    links: string | null
    tags: string[]
    max_team_size: number
    posted_by_user_id: string | null
    created_at: string
}

// ── Helpers ───────────────────────────────────────────────────
const DUBAI_TZ = 'Asia/Dubai'

function isActive(deadline: string) {
    return new Date(deadline) > new Date(new Date().toLocaleString('en-US', { timeZone: DUBAI_TZ }))
}

function daysUntil(deadline: string) {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: DUBAI_TZ }))
    return Math.ceil((new Date(deadline).getTime() - now.getTime()) / 86_400_000)
}

function formatDeadline(deadline: string) {
    return new Date(deadline).toLocaleDateString('en-AE', {
        timeZone: DUBAI_TZ,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })
}

const MODE_META: Record<string, { icon: React.ElementType; label: string; cls: string }> = {
    online: { icon: Monitor, label: 'Online', cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
    offline: { icon: MapPin, label: 'In-person', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
    hybrid: { icon: Globe, label: 'Hybrid', cls: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
}

const initialState: CreateTeamState = {}

// ── Main Component ─────────────────────────────────────────────
export default function HackathonDetailClient({
    hackathon,
    teams,
    currentUserId,
    userTeamId,
    pendingRequests,
    userPendingTeamIds,
}: {
    hackathon: Hackathon
    teams: Team[]
    currentUserId: string
    userTeamId: string | null
    pendingRequests: PendingRequest[]
    userPendingTeamIds: string[]
}) {
    const [state, formAction, isPending] = useActionState(createTeamAction, initialState)
    const fe = state.fieldErrors ?? {}

    // Max team size from hackathon — used to build preset buttons
    const maxSize = hackathon.max_team_size ?? 7
    // Build preset array: 2 up to min(maxSize, 7). If maxSize < 2, just show 2.
    const presets = Array.from({ length: Math.min(maxSize, 7) - 1 }, (_, i) => i + 2)
    const defaultSize = Math.min(4, maxSize)
    const [customSize, setCustomSize] = useState(false)
    const [selectedSize, setSelectedSize] = useState(defaultSize)

    const active = isActive(hackathon.deadline)
    const days = daysUntil(hackathon.deadline)
    const mode = MODE_META[hackathon.mode] ?? MODE_META.online
    const ModeIcon = mode.icon

    const deadlineColor =
        active && days <= 3 ? 'text-red-400' :
            active && days <= 7 ? 'text-amber-400' :
                active ? 'text-emerald-400' : 'text-muted-foreground'

    return (
        <div className="mx-auto max-w-3xl space-y-8">
            {/* Back */}
            <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-white transition-colors"
            >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to All Hackathons
            </Link>

            {/* ── Header card ──────────────────────────────────────── */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#141418] p-6 space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                {/* Title row */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-extrabold tracking-tight text-white leading-tight">
                            {hackathon.title}
                        </h1>
                        <div className="flex items-center gap-2 text-sm text-zinc-400">
                            <Building2 className="h-3.5 w-3.5" />
                            {hackathon.organizer}
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={cn('flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium', mode.cls)}>
                            <ModeIcon className="h-3.5 w-3.5" />
                            {mode.label}
                        </span>
                        <Badge
                            variant="outline"
                            className={cn(
                                'text-xs',
                                active
                                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                    : 'bg-slate-500/15 text-slate-400 border-slate-500/30'
                            )}
                        >
                            {active ? 'Open' : 'Closed'}
                        </Badge>
                    </div>
                </div>

                <Separator className="border-white/5" />

                {/* Meta grid */}
                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-start gap-2.5">
                        <Clock className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                        <div>
                            <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">Deadline</p>
                            <p className={cn('font-medium', deadlineColor)}>
                                {active
                                    ? days === 0 ? 'Closes today'
                                        : days === 1 ? 'Closes tomorrow'
                                            : `${days} days left`
                                    : 'Registration closed'}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">{formatDeadline(hackathon.deadline)}</p>
                        </div>
                    </div>

                    {hackathon.links && (
                        <div className="flex items-start gap-2.5">
                            <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                            <div>
                                <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">Official Link</p>
                                <a
                                    href={hackathon.links}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-400 hover:text-blue-300 hover:underline truncate block max-w-[220px] text-sm"
                                >
                                    {hackathon.links.replace(/^https?:\/\//, '')}
                                </a>
                            </div>
                        </div>
                    )}
                </div>

                {/* Description */}
                {hackathon.description && (
                    <div className="text-sm text-zinc-400 leading-relaxed whitespace-pre-line">
                        {hackathon.description}
                    </div>
                )}

                {/* Tags */}
                {hackathon.tags && hackathon.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-muted-foreground mt-0.5" />
                        {hackathon.tags.map((tag) => (
                            <span
                                key={tag}
                                className="rounded-md bg-white/[0.04] border border-white/[0.08] px-2 py-0.5 text-[11px] text-zinc-400 capitalize"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* ── Teams section ─────────────────────────────────────── */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-white">Teams</h2>
                        <Badge variant="outline" className="text-[10px] px-1.5 bg-blue-500/10 text-blue-400 border-blue-500/20">
                            {teams.length}
                        </Badge>
                    </div>
                </div>

                {/* Existing teams grid */}
                {teams.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {teams.map((team) => {
                            const memberCount = team.team_members.length
                            const spotsLeft = team.max_members - memberCount
                            const isUserTeam = team.id === userTeamId
                            const isFull = team.status === 'FULL' || spotsLeft <= 0

                            return (
                                <Card
                                    key={team.id}
                                    className={cn(
                                        'border transition-all duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]',
                                        isUserTeam
                                            ? 'border-[#0055aa]/50 bg-[#003366]/10 shadow-[0_0_20px_rgba(0,85,170,0.15)]'
                                            : 'border-white/[0.08] bg-[#141418] hover:border-white/20'
                                    )}
                                >
                                    <CardHeader className="pb-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <CardTitle className="text-sm font-semibold text-foreground">
                                                {team.team_name}
                                                {isUserTeam && (
                                                    <span className="ml-2 text-[10px] font-normal text-blue-400 bg-blue-500/10 rounded-full px-1.5 py-0.5">
                                                        Your Team
                                                    </span>
                                                )}
                                            </CardTitle>
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    'text-[10px] shrink-0',
                                                    isFull
                                                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                )}
                                            >
                                                {isFull ? 'Full' : `${spotsLeft} spot${spotsLeft !== 1 ? 's' : ''} left`}
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <Users className="h-3.5 w-3.5" />
                                            {memberCount} / {team.max_members} members
                                        </div>
                                        {/* ── Join button area ── */}
                                        {!isUserTeam && !userTeamId && active && !isFull && (
                                            <JoinButton
                                                teamId={team.id}
                                                hackathonId={hackathon.id}
                                                hasPendingRequest={userPendingTeamIds.includes(team.id)}
                                            />
                                        )}
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.02] py-10 text-center">
                        <Users className="h-8 w-8 text-zinc-600 mb-2" />
                        <p className="text-sm font-semibold text-white/70">No teams yet</p>
                        <p className="mt-1 text-xs text-zinc-500 max-w-xs">
                            Be the first to create a team for this hackathon.
                        </p>
                    </div>
                )}

                {/* ── Leader: pending requests panel ──────────────────── */}
                {teams.some((t) => t.leader_user_id === currentUserId) && (
                    <PendingRequestsPanel
                        requests={pendingRequests}
                        hackathonId={hackathon.id}
                        currentUserId={currentUserId}
                        teams={teams}
                    />
                )}

                {/* ── Create Team form ─────────────────────────────────── */}
                {active && !userTeamId && (
                    <div className="rounded-2xl border border-white/[0.08] bg-[#141418] p-5 space-y-4 mt-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Plus className="h-4 w-4 text-blue-400" />
                            Create a New Team
                        </h3>

                        {/* Global error */}
                        {state.error && (
                            <div className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-xs text-red-400">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                {state.error}
                            </div>
                        )}

                        <form action={formAction} className="space-y-4">
                            {/* Hidden hackathon ID */}
                            <input type="hidden" name="hackathon_id" value={hackathon.id} />

                            {/* Team Name */}
                            <div>
                                <Label className="text-xs font-medium text-foreground">
                                    Team Name <span className="text-red-500">*</span>
                                </Label>
                                {fe.team_name && <FieldError msg={fe.team_name} />}
                                <Input
                                    name="team_name"
                                    placeholder="e.g. Binary Builders"
                                    maxLength={60}
                                    className={cn('mt-1.5 h-8 text-sm', fe.team_name && 'border-red-500')}
                                />
                            </div>

                            {/* Max Members */}
                            <div>
                                <Label className="text-xs font-medium text-foreground">
                                    Max Team Size
                                </Label>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    Up to {maxSize} members (set by hackathon poster)
                                </p>
                                {fe.max_members && <FieldError msg={fe.max_members} />}
                                <div className="mt-1.5 flex flex-wrap gap-2">
                                    {presets.map((n) => (
                                        <button
                                            key={n}
                                            type="button"
                                            onClick={() => { setSelectedSize(n); setCustomSize(false) }}
                                            className={cn(
                                                'flex h-8 w-10 items-center justify-center rounded-lg border-2 text-sm font-semibold transition-all',
                                                !customSize && selectedSize === n
                                                    ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                                                    : 'border-border/60 bg-background text-muted-foreground hover:border-border hover:text-foreground'
                                            )}
                                        >
                                            {n}
                                        </button>
                                    ))}
                                    {/* Custom button — allows any value 2..maxSize */}
                                    <button
                                        type="button"
                                        onClick={() => setCustomSize(true)}
                                        className={cn(
                                            'flex h-8 items-center justify-center rounded-lg border-2 px-3 text-sm font-semibold transition-all',
                                            customSize
                                                ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                                                : 'border-border/60 bg-background text-muted-foreground hover:border-border hover:text-foreground'
                                        )}
                                    >
                                        Custom
                                    </button>
                                </div>
                                {/* Hidden field for preset selection */}
                                {!customSize && (
                                    <input type="hidden" name="max_members" value={selectedSize} />
                                )}
                                {/* Visible number input for custom */}
                                {customSize && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <Input
                                            name="max_members"
                                            type="number"
                                            min={2}
                                            max={maxSize}
                                            defaultValue={Math.min(maxSize, 5)}
                                            className={cn('w-20 h-8 text-sm', fe.max_members && 'border-red-500')}
                                        />
                                        <span className="text-xs text-muted-foreground">members (2 – {maxSize})</span>
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={isPending}
                                className="w-full inline-flex items-center justify-center gap-2
                                    h-9 px-4 rounded-lg text-sm font-semibold text-white
                                    bg-gradient-to-r from-blue-600 to-indigo-600
                                    shadow-[0_0_18px_rgba(99,102,241,0.4)]
                                    hover:from-blue-500 hover:to-indigo-500
                                    hover:shadow-[0_0_26px_rgba(99,102,241,0.6)]
                                    disabled:opacity-50 disabled:cursor-not-allowed
                                    transition-all duration-200"
                            >
                                {isPending ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Creating…
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-4 w-4" />
                                        Create Team &amp; Join as Leader
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                )}

                {/* User is already on a team */}
                {active && userTeamId && (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-400 flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 shrink-0" />
                        You&apos;re already on a team for this hackathon.
                    </div>
                )}

                {/* Hackathon closed */}
                {!active && (
                    <div className="rounded-xl border border-border/40 bg-muted/20 p-4 text-xs text-muted-foreground flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        Registration has closed — teams can no longer be created or joined.
                    </div>
                )}
            </section>
        </div>
    )
}

function FieldError({ msg }: { msg: string }) {
    return (
        <p className="mt-1 flex items-center gap-1 text-[11px] text-red-400">
            <AlertCircle className="h-3 w-3 shrink-0" />
            {msg}
        </p>
    )
}

// ─────────────────────────────────────────────────────────────
//  JoinButton  — shown on each team card for non-members
// ─────────────────────────────────────────────────────────────
function JoinButton({
    teamId,
    hackathonId,
    hasPendingRequest,
}: {
    teamId: string
    hackathonId: string
    hasPendingRequest: boolean
}) {
    const [state, formAction, isPending] = useActionState<JoinRequestState, FormData>(
        requestToJoinAction,
        {}
    )

    // After a successful submission the page re-renders (revalidatePath),
    // so hasPendingRequest becomes true — showing the "Pending" badge.
    if (hasPendingRequest) {
        return (
            <div className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-[11px] text-amber-400">
                <Hourglass className="h-3 w-3 shrink-0" />
                Request Pending
            </div>
        )
    }

    return (
        <form action={formAction} className="mt-1.5">
            <input type="hidden" name="team_id" value={teamId} />
            <input type="hidden" name="hackathon_id" value={hackathonId} />
            {state.error && (
                <p className="mb-1 text-[10px] text-red-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    {state.error}
                </p>
            )}
            <button
                type="submit"
                disabled={isPending}
                className="w-full inline-flex items-center justify-center gap-1.5
                    h-7 px-3 rounded-lg text-[11px] font-semibold text-white/80
                    border border-white/10 bg-white/[0.04]
                    hover:bg-white/[0.08] hover:border-white/20 hover:text-white
                    disabled:opacity-50 disabled:cursor-not-allowed
                    transition-all duration-150"
            >
                {isPending ? (
                    <><Loader2 className="h-3 w-3 animate-spin" />Sending…</>
                ) : (
                    <><Send className="h-3 w-3" />Request to Join</>
                )}
            </button>
        </form>
    )
}

// ─────────────────────────────────────────────────────────────
//  ApproveButton / RejectButton  — leader actions per request
// ─────────────────────────────────────────────────────────────
function ApproveButton({
    requestId,
    teamId,
    requesterUserId,
    hackathonId,
}: {
    requestId: string
    teamId: string
    requesterUserId: string
    hackathonId: string
}) {
    const [state, formAction, isPending] = useActionState<JoinRequestState, FormData>(
        approveRequestAction,
        {}
    )
    return (
        <form action={formAction}>
            <input type="hidden" name="request_id" value={requestId} />
            <input type="hidden" name="team_id" value={teamId} />
            <input type="hidden" name="requester_user_id" value={requesterUserId} />
            <input type="hidden" name="hackathon_id" value={hackathonId} />
            {state.error && (
                <p className="text-[10px] text-red-400">{state.error}</p>
            )}
            <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-semibold
                    text-emerald-400 border border-emerald-500/30 bg-emerald-500/10
                    hover:bg-emerald-500/20 hover:border-emerald-500/50
                    disabled:opacity-50 disabled:cursor-not-allowed
                    transition-all duration-150"
            >
                {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                Approve
            </button>
        </form>
    )
}

function RejectButton({
    requestId,
    teamId,
    hackathonId,
}: {
    requestId: string
    teamId: string
    hackathonId: string
}) {
    const [state, formAction, isPending] = useActionState<JoinRequestState, FormData>(
        rejectRequestAction,
        {}
    )
    return (
        <form action={formAction}>
            <input type="hidden" name="request_id" value={requestId} />
            <input type="hidden" name="team_id" value={teamId} />
            <input type="hidden" name="hackathon_id" value={hackathonId} />
            {state.error && (
                <p className="text-[10px] text-red-400">{state.error}</p>
            )}
            <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-semibold
                    text-red-400 border border-red-500/30 bg-red-500/10
                    hover:bg-red-500/20 hover:border-red-500/50
                    disabled:opacity-50 disabled:cursor-not-allowed
                    transition-all duration-150"
            >
                {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
                Reject
            </button>
        </form>
    )
}

// ─────────────────────────────────────────────────────────────
//  PendingRequestsPanel  — leader dashboard for join requests
// ─────────────────────────────────────────────────────────────
function PendingRequestsPanel({
    requests,
    hackathonId,
    currentUserId,
    teams,
}: {
    requests: PendingRequest[]
    hackathonId: string
    currentUserId: string
    teams: Team[]
}) {
    // Only show requests for teams this user leads
    const myTeamIds = new Set(
        teams.filter((t) => t.leader_user_id === currentUserId).map((t) => t.id)
    )
    const myRequests = requests.filter((r) => myTeamIds.has(r.team_id))

    // If this user doesn't lead any team here, don't render anything
    if (myTeamIds.size === 0) return null

    // ── Empty state ───────────────────────────────────────────────
    if (myRequests.length === 0) {
        return (
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6
                shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] flex flex-col items-center gap-3 text-center">
                {/* Icon ring */}
                <div className="flex h-11 w-11 items-center justify-center rounded-full
                    border border-amber-500/20 bg-amber-500/[0.07]">
                    <Inbox className="h-5 w-5 text-amber-400/60" />
                </div>
                {/* Primary label */}
                <p className="text-sm font-semibold text-zinc-400">
                    No pending requests yet
                </p>
                {/* Sub-text */}
                <p className="text-xs text-zinc-500 max-w-[220px] leading-relaxed">
                    Students will appear here once they request to join your squad.
                </p>
            </div>
        )
    }

    // Group requests by team for cleaner display
    const byTeam = new Map<string, PendingRequest[]>()
    for (const req of myRequests) {
        if (!byTeam.has(req.team_id)) byTeam.set(req.team_id, [])
        byTeam.get(req.team_id)!.push(req)
    }

    return (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 space-y-4
            shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            {/* Header */}
            <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">Pending Join Requests</h3>
                <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 bg-amber-500/10 text-amber-400 border-amber-500/20"
                >
                    {myRequests.length}
                </Badge>
            </div>

            <Separator className="border-white/5" />

            {/* Requests grouped by team */}
            <div className="space-y-5">
                {Array.from(byTeam.entries()).map(([teamId, reqs]) => {
                    const team = teams.find((t) => t.id === teamId)
                    return (
                        <div key={teamId} className="space-y-2.5">
                            {/* Team label */}
                            {byTeam.size > 1 && team && (
                                <p className="text-[11px] text-zinc-500 uppercase tracking-wider font-medium">
                                    {team.team_name}
                                </p>
                            )}

                            {reqs.map((req) => {
                                const profile = req.profiles
                                const displayName = profile?.name || profile?.college_email?.split('@')[0] || 'Unknown'
                                const email = profile?.college_email ?? ''

                                // Time ago helper
                                const minutesAgo = Math.floor(
                                    (Date.now() - new Date(req.created_at).getTime()) / 60000
                                )
                                const timeAgo =
                                    minutesAgo < 1 ? 'just now' :
                                        minutesAgo < 60 ? `${minutesAgo}m ago` :
                                            minutesAgo < 1440 ? `${Math.floor(minutesAgo / 60)}h ago` :
                                                `${Math.floor(minutesAgo / 1440)}d ago`

                                return (
                                    <div
                                        key={req.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl
                                            border border-white/[0.06] bg-[#141418] px-4 py-3"
                                    >
                                        {/* Requester info */}
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-white truncate">
                                                {profile?.name || profile?.college_email?.split('@')[0] || 'Unknown'}
                                            </p>
                                            <p className="text-[11px] text-zinc-400 truncate">
                                                {profile?.college_email ?? ''}
                                            </p>
                                            <p className="text-[10px] text-zinc-600 mt-0.5">{timeAgo}</p>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            {/* Call button — only if student has consented and provided a number */}
                                            {profile?.consent && profile?.phone_number && (
                                                <a
                                                    href={`tel:${profile.phone_number}`}
                                                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-semibold
                                                        text-blue-300 border border-blue-500/30 bg-blue-500/10
                                                        hover:bg-blue-500/20 hover:border-blue-500/50
                                                        shadow-[0_0_8px_rgba(59,130,246,0.15)]
                                                        hover:shadow-[0_0_14px_rgba(59,130,246,0.3)]
                                                        transition-all duration-150"
                                                    title={`Call ${profile.phone_number}`}
                                                >
                                                    <Phone className="h-3 w-3" />
                                                    Call
                                                </a>
                                            )}
                                            <ApproveButton
                                                requestId={req.id}
                                                teamId={req.team_id}
                                                requesterUserId={req.user_id}
                                                hackathonId={hackathonId}
                                            />
                                            <RejectButton
                                                requestId={req.id}
                                                teamId={req.team_id}
                                                hackathonId={hackathonId}
                                            />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

