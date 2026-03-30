import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
    Calendar,
    ExternalLink,
    Globe,
    Monitor,
    MapPin,
    PlusCircle,
    Search,
    Code2,
    Cpu,
    Brain,
    Rocket,
    Shield,
    Database,
    Layers,
    Zap,
    Trophy,
    Laptop,
    Users,
    ChartBar,
} from 'lucide-react'

// PRD §9 — all deadline comparisons use Asia/Dubai
const DUBAI_TZ = 'Asia/Dubai'

function isActiveHackathon(deadline: string): boolean {
    const now = new Date(
        new Date().toLocaleString('en-US', { timeZone: DUBAI_TZ })
    )
    return new Date(deadline) > now
}

function formatDeadline(deadline: string): string {
    return new Date(deadline).toLocaleDateString('en-AE', {
        timeZone: DUBAI_TZ,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })
}

function daysUntil(deadline: string): number {
    const now = new Date(
        new Date().toLocaleString('en-US', { timeZone: DUBAI_TZ })
    )
    const diff = new Date(deadline).getTime() - now.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

// Mode display icons (badge)
const MODE_ICONS: Record<string, React.ReactNode> = {
    online: <Monitor className="h-3 w-3" />,
    offline: <MapPin className="h-3 w-3" />,
    hybrid: <Globe className="h-3 w-3" />,
}

// Badge pill colors per mode
const MODE_BADGE_COLORS: Record<string, string> = {
    online: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    offline: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    hybrid: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
}

// 2px top border accent per mode
const MODE_TOP_BORDER: Record<string, string> = {
    online: 'border-t-blue-500',
    offline: 'border-t-emerald-500',
    hybrid: 'border-t-purple-500',
}

// ── LanX-style Feature Icon ──
// Map tag keywords → Lucide icon + glow color
type IconEntry = { icon: React.ComponentType<{ className?: string }>; glow: string; bg: string }

const TAG_ICON_MAP: Array<{ keywords: string[]; entry: IconEntry }> = [
    {
        keywords: ['ai', 'ml', 'machine learning', 'llm', 'genai', 'intelligence'],
        entry: { icon: Brain, glow: 'shadow-[0_0_16px_rgba(167,139,250,0.5)]', bg: 'bg-violet-500/15 border-violet-500/30' }
    },
    {
        keywords: ['web', 'frontend', 'fullstack', 'react', 'next'],
        entry: { icon: Laptop, glow: 'shadow-[0_0_16px_rgba(59,130,246,0.5)]', bg: 'bg-blue-500/15 border-blue-500/30' }
    },
    {
        keywords: ['security', 'cyber', 'crypto', 'blockchain'],
        entry: { icon: Shield, glow: 'shadow-[0_0_16px_rgba(34,197,94,0.5)]', bg: 'bg-emerald-500/15 border-emerald-500/30' }
    },
    {
        keywords: ['data', 'analytics', 'database', 'sql'],
        entry: { icon: Database, glow: 'shadow-[0_0_16px_rgba(251,191,36,0.5)]', bg: 'bg-amber-500/15 border-amber-500/30' }
    },
    {
        keywords: ['hardware', 'iot', 'embedded', 'robotics', 'chip'],
        entry: { icon: Cpu, glow: 'shadow-[0_0_16px_rgba(251,146,60,0.5)]', bg: 'bg-orange-500/15 border-orange-500/30' }
    },
    {
        keywords: ['startup', 'business', 'product', 'pitch'],
        entry: { icon: Rocket, glow: 'shadow-[0_0_16px_rgba(244,63,94,0.5)]', bg: 'bg-rose-500/15 border-rose-500/30' }
    },
    {
        keywords: ['open source', 'devops', 'cloud', 'api', 'backend'],
        entry: { icon: Code2, glow: 'shadow-[0_0_16px_rgba(59,130,246,0.5)]', bg: 'bg-blue-500/15 border-blue-500/30' }
    },
    {
        keywords: ['team', 'collaboration', 'social'],
        entry: { icon: Users, glow: 'shadow-[0_0_16px_rgba(34,197,94,0.5)]', bg: 'bg-emerald-500/15 border-emerald-500/30' }
    },
    {
        keywords: ['finance', 'fintech', 'payment'],
        entry: { icon: ChartBar, glow: 'shadow-[0_0_16px_rgba(167,139,250,0.5)]', bg: 'bg-violet-500/15 border-violet-500/30' }
    },
    {
        keywords: ['layer', 'platform'],
        entry: { icon: Layers, glow: 'shadow-[0_0_16px_rgba(59,130,246,0.5)]', bg: 'bg-blue-500/15 border-blue-500/30' }
    },
    {
        keywords: ['speed', 'performance', 'fast'],
        entry: { icon: Zap, glow: 'shadow-[0_0_16px_rgba(251,191,36,0.5)]', bg: 'bg-amber-500/15 border-amber-500/30' }
    },
]

const DEFAULT_ICON_ENTRY: IconEntry = {
    icon: Trophy,
    glow: 'shadow-[0_0_16px_rgba(99,102,241,0.5)]',
    bg: 'bg-indigo-500/15 border-indigo-500/30',
}

function resolveIconEntry(tags: string[]): IconEntry {
    const tagStr = tags.join(' ').toLowerCase()
    for (const { keywords, entry } of TAG_ICON_MAP) {
        if (keywords.some((kw) => tagStr.includes(kw))) return entry
    }
    return DEFAULT_ICON_ENTRY
}

type Hackathon = {
    id: string
    title: string
    organizer: string
    mode: string
    deadline: string
    description: string
    tags: string[]
    links: string | null
    posted_by_user_id: string | null
}

export default async function DashboardPage() {
    const supabase = await createClient()

    const { data: hackathons, error } = await supabase
        .from('hackathons')
        .select('*')
        .order('deadline', { ascending: true })

    const activeHackathons = (hackathons ?? []).filter((h: Hackathon) =>
        isActiveHackathon(h.deadline)
    )
    const pastHackathons = (hackathons ?? []).filter(
        (h: Hackathon) => !isActiveHackathon(h.deadline)
    )

    const isEmpty = !hackathons || hackathons.length === 0
    const dbNotReady = !!error

    return (
        <div className="space-y-8">
            {/* Page header */}
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-white">
                        All Hackathons
                    </h1>
                    <p className="mt-1 text-sm text-zinc-400">
                        Discover hackathons posted by BITS Dubai students and alumni.
                    </p>
                </div>
                <Link href="/dashboard/post">
                    {/* Premium gradient button */}
                    <button className="inline-flex items-center gap-2 shrink-0 px-4 py-2 rounded-lg text-sm font-semibold text-white
                        bg-gradient-to-r from-blue-600 to-indigo-600
                        shadow-[0_0_20px_rgba(99,102,241,0.45)]
                        hover:from-blue-500 hover:to-indigo-500
                        hover:shadow-[0_0_28px_rgba(99,102,241,0.65)]
                        transition-all duration-200">
                        <PlusCircle className="h-4 w-4" />
                        Post Hackathon
                    </button>
                </Link>
            </div>

            {/* Stats row — bento mini cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                    { label: 'Active', value: activeHackathons.length, color: 'text-emerald-400' },
                    { label: 'Past', value: pastHackathons.length, color: 'text-zinc-400' },
                    { label: 'Total', value: (hackathons ?? []).length, color: 'text-blue-400' },
                ].map((stat) => (
                    <div
                        key={stat.label}
                        className="rounded-xl border border-white/[0.08] bg-[#141418] p-4
                            shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                    >
                        <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{stat.label}</p>
                        <p className={`mt-1 text-2xl font-bold ${stat.color}`}>
                            {stat.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* DB setup notice */}
            {dbNotReady && (
                <div className="rounded-xl border border-amber-700/40 bg-amber-950/30 p-4 text-sm text-amber-300">
                    <strong className="font-semibold">Database not yet set up.</strong>{' '}
                    Run the SQL migration in your Supabase SQL Editor to create the{' '}
                    <code className="rounded bg-amber-900/40 px-1 font-mono text-xs">hackathons</code>{' '}
                    table.
                </div>
            )}

            {/* Active hackathons — Bento grid */}
            <section>
                <div className="flex items-center gap-3 mb-5">
                    <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                        Active
                    </h2>
                    <Badge
                        variant="outline"
                        className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px] px-1.5"
                    >
                        {activeHackathons.length}
                    </Badge>
                </div>

                {isEmpty || activeHackathons.length === 0 ? (
                    <EmptyState
                        icon={<Search className="h-8 w-8 text-zinc-600" />}
                        title="No active hackathons"
                        description="Be the first to post one! Hackathons you or others add will appear here."
                    />
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {activeHackathons.map((h: Hackathon) => (
                            <HackathonCard key={h.id} hackathon={h} active />
                        ))}
                    </div>
                )}
            </section>

            {pastHackathons.length > 0 && (
                <>
                    <Separator className="border-white/5" />
                    <section>
                        <div className="flex items-center gap-3 mb-5">
                            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
                                Past
                            </h2>
                            <Badge
                                variant="outline"
                                className="bg-zinc-500/15 text-zinc-400 border-zinc-500/30 text-[10px] px-1.5"
                            >
                                {pastHackathons.length}
                            </Badge>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 opacity-55">
                            {pastHackathons.map((h: Hackathon) => (
                                <HackathonCard key={h.id} hackathon={h} active={false} />
                            ))}
                        </div>
                    </section>
                </>
            )}
        </div>
    )
}

/* ── Sub-components ── */

function HackathonCard({
    hackathon: h,
    active,
}: {
    hackathon: Hackathon
    active: boolean
}) {
    const days = daysUntil(h.deadline)
    const iconEntry = resolveIconEntry(h.tags ?? [])
    const IconComponent = iconEntry.icon

    // Urgency overrides the top-border color
    const urgencyBorder =
        active && days <= 3
            ? 'border-t-red-500'
            : active && days <= 7
                ? 'border-t-amber-500'
                : MODE_TOP_BORDER[h.mode] ?? MODE_TOP_BORDER.online

    return (
        <Card
            className={[
                'group flex flex-col',
                'bg-[#141418]',
                'border border-white/[0.08] rounded-xl',
                'border-t-2', urgencyBorder,
                // LanX-style inner glow
                'shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.5)]',
                // Hover: border brightens to BITS Blue glow
                'transition-all duration-300',
                'hover:border-[#0055aa]/60 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_0_28px_rgba(0,85,170,0.2)] hover:-translate-y-0.5',
            ].join(' ')}
        >
            <CardHeader className="pb-3">
                {/* ── LanX Feature Icon ── */}
                <div className="mb-3">
                    <div
                        className={[
                            'inline-flex items-center justify-center',
                            'h-10 w-10 rounded-lg border',
                            iconEntry.bg,
                            iconEntry.glow,
                            'transition-all duration-300 group-hover:scale-105',
                        ].join(' ')}
                    >
                        <IconComponent className="h-5 w-5 text-white/80" />
                    </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                        {/* LanX-style bold title */}
                        <h3 className="font-bold text-base leading-snug text-white line-clamp-2 tracking-tight">
                            {h.title}
                        </h3>
                        <p className="text-xs text-zinc-500 font-medium">{h.organizer}</p>
                    </div>
                    {/* Mode badge */}
                    <div
                        className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${MODE_BADGE_COLORS[h.mode] ?? MODE_BADGE_COLORS.online
                            }`}
                    >
                        {MODE_ICONS[h.mode]}
                        <span className="capitalize">{h.mode}</span>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="flex-1 space-y-3 pb-3">
                {h.description && (
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                        {h.description}
                    </p>
                )}

                {/* Tags */}
                {h.tags && h.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {h.tags.slice(0, 4).map((tag: string) => (
                            <span
                                key={tag}
                                className="rounded-md bg-white/[0.04] border border-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-zinc-400"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                )}

                {/* Deadline */}
                <div className="flex items-center gap-1.5 text-xs">
                    <Calendar className="h-3 w-3 text-zinc-500 shrink-0" />
                    {active ? (
                        <span
                            className={
                                days <= 3
                                    ? 'text-red-400 font-semibold'
                                    : days <= 7
                                        ? 'text-amber-400 font-semibold'
                                        : 'text-zinc-400'
                            }
                        >
                            {days === 0
                                ? 'Closes today'
                                : days === 1
                                    ? 'Closes tomorrow'
                                    : `${days} days left`}{' '}
                            · {formatDeadline(h.deadline)}
                        </span>
                    ) : (
                        <span className="text-zinc-500">
                            Closed · {formatDeadline(h.deadline)}
                        </span>
                    )}
                </div>
            </CardContent>

            <CardFooter className="pt-0 gap-2">
                {/* Premium gradient "View Details" button */}
                <Link href={`/dashboard/hackathons/${h.id}`} className="flex-1">
                    <button className="w-full inline-flex items-center justify-center
                        h-8 px-3 rounded-lg text-xs font-semibold text-white
                        bg-gradient-to-r from-blue-600 to-indigo-600
                        shadow-[0_0_14px_rgba(99,102,241,0.35)]
                        hover:from-blue-500 hover:to-indigo-500
                        hover:shadow-[0_0_22px_rgba(99,102,241,0.55)]
                        transition-all duration-200">
                        View Details
                    </button>
                </Link>
                {h.links && (
                    <a
                        href={h.links}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center
                            h-8 w-8 rounded-lg border border-white/[0.08]
                            text-zinc-500 hover:text-white hover:bg-white/5 hover:border-white/20
                            transition-all duration-150"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                )}
            </CardFooter>
        </Card>
    )
}

function EmptyState({
    icon,
    title,
    description,
}: {
    icon: React.ReactNode
    title: string
    description: string
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.02] py-16 text-center">
            <div className="mb-3">{icon}</div>
            <h3 className="text-sm font-semibold text-white/70">{title}</h3>
            <p className="mt-1 text-xs text-zinc-500 max-w-xs">{description}</p>
        </div>
    )
}
