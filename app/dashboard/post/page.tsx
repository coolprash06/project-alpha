'use client'

import { useActionState, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { postHackathonAction, type PostHackathonState } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    ArrowLeft,
    Calendar,
    Globe,
    MapPin,
    Monitor,
    Plus,
    Tag,
    Users,
    Link as LinkIcon,
    AlertCircle,
    Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const MODES = [
    { value: 'online', label: 'Online', icon: Monitor, color: 'text-blue-500' },
    { value: 'offline', label: 'In-person', icon: MapPin, color: 'text-amber-500' },
    { value: 'hybrid', label: 'Hybrid', icon: Globe, color: 'text-violet-500' },
] as const

// Dubai localtime min — we build it client-side so the check matches server
function getDubaiMin(): string {
    const now = new Date()
    // Shift to Dubai local time
    const dubai = new Date(
        now.toLocaleString('en-US', { timeZone: 'Asia/Dubai' })
    )
    // Add 15 min buffer so the user can't submit right at "now"
    dubai.setMinutes(dubai.getMinutes() + 15)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${dubai.getFullYear()}-${pad(dubai.getMonth() + 1)}-${pad(dubai.getDate())}T${pad(dubai.getHours())}:${pad(dubai.getMinutes())}`
}

const initialState: PostHackathonState = {}
const PRESET_SIZES = [2, 3, 4, 5, 6, 7] as const

export default function PostHackathonPage() {
    const [state, formAction, isPending] = useActionState(postHackathonAction, initialState)
    const fe = state.fieldErrors ?? {}
    const formRef = useRef<HTMLFormElement>(null)
    const dubaiMin = getDubaiMin()
    const [customSize, setCustomSize] = useState(false)
    const [selectedPreset, setSelectedPreset] = useState<number>(7)

    return (
        <div className="mx-auto max-w-2xl">
            {/* Page header */}
            <div className="mb-8">
                <Link
                    href="/dashboard"
                    className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to All Hackathons
                </Link>
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    Post a Hackathon
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Share a hackathon with the BITS Dubai community. Deadlines use{' '}
                    <span className="font-medium text-foreground">Asia/Dubai (GMT+4)</span>.
                </p>
            </div>

            {/* Global error */}
            {state.error && (
                <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-400">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{state.error}</span>
                </div>
            )}

            <form ref={formRef} action={formAction} className="space-y-6">
                {/* ── Title ── */}
                <Field label="Hackathon Title" required error={fe.title}>
                    <Input
                        name="title"
                        placeholder="e.g. Google Solution Challenge 2025"
                        maxLength={120}
                        className={cn('mt-1.5', fe.title && 'border-red-500 focus-visible:ring-red-500')}
                    />
                </Field>

                {/* ── Organiser ── */}
                <Field label="Organiser" required error={fe.organizer}>
                    <Input
                        name="organizer"
                        placeholder="e.g. Google, Devfolio, MLH"
                        maxLength={80}
                        className={cn('mt-1.5', fe.organizer && 'border-red-500 focus-visible:ring-red-500')}
                    />
                </Field>

                {/* ── Mode ── */}
                <div>
                    <Label className="text-sm font-medium text-foreground">
                        Hackathon Mode <span className="text-red-500">*</span>
                    </Label>
                    {fe.mode && <FieldError msg={fe.mode} />}
                    <div className="mt-2 grid grid-cols-3 gap-3">
                        {MODES.map((m) => (
                            <label
                                key={m.value}
                                className="relative cursor-pointer"
                            >
                                <input
                                    type="radio"
                                    name="mode"
                                    value={m.value}
                                    defaultChecked={m.value === 'online'}
                                    className="peer sr-only"
                                />
                                <div
                                    className={cn(
                                        'flex flex-col items-center gap-2 rounded-xl border-2 border-border/60 bg-card p-4 text-sm font-medium text-muted-foreground transition-all duration-150',
                                        'peer-checked:border-blue-500 peer-checked:bg-blue-500/5 peer-checked:text-foreground',
                                        'hover:border-border hover:text-foreground'
                                    )}
                                >
                                    <m.icon className={cn('h-5 w-5', m.color)} />
                                    {m.label}
                                </div>
                            </label>
                        ))}
                    </div>
                </div>

                {/* ── Deadline ── */}
                <Field label="Registration Deadline" required error={fe.deadline} hint="Dubai time (GMT+4)">
                    <div className="relative mt-1.5">
                        <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            name="deadline"
                            type="datetime-local"
                            min={dubaiMin}
                            className={cn(
                                'pl-9',
                                fe.deadline && 'border-red-500 focus-visible:ring-red-500'
                            )}
                        />
                    </div>
                </Field>

                {/* ── Description ── */}
                <Field label="Description" error={fe.description} hint="Optional — what's the hackathon about?">
                    <textarea
                        name="description"
                        rows={4}
                        maxLength={800}
                        placeholder="Brief overview, prizes, themes, eligibility…"
                        className={cn(
                            'mt-1.5 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring',
                            fe.description && 'border-red-500 focus:ring-red-500'
                        )}
                    />
                </Field>

                {/* ── Link ── */}
                <Field label="Registration / Info Link" error={fe.links} hint="Optional — must start with https://">
                    <div className="relative mt-1.5">
                        <LinkIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            name="links"
                            type="url"
                            placeholder="https://devfolio.co/hackathon/xyz"
                            className={cn(
                                'pl-9',
                                fe.links && 'border-red-500 focus-visible:ring-red-500'
                            )}
                        />
                    </div>
                </Field>

                {/* ── Tags ── */}
                <Field label="Tags" error={fe.tags} hint="Optional — comma-separated, max 8 (e.g. AI, Web3, Climate)">
                    <div className="relative mt-1.5">
                        <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            name="tags"
                            placeholder="AI, Web3, Healthcare, Climate"
                            className="pl-9"
                        />
                    </div>
                </Field>

                {/* ── Max Team Size ── */}
                <div>
                    <Label className="text-sm font-medium text-foreground">
                        Max Team Size <span className="text-red-500">*</span>
                    </Label>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                        Teams created for this hackathon cannot exceed this size.
                    </p>
                    {fe.max_team_size && <FieldError msg={fe.max_team_size} />}
                    <div className="mt-2 flex flex-wrap gap-2">
                        {PRESET_SIZES.map((n) => (
                            <button
                                key={n}
                                type="button"
                                onClick={() => { setSelectedPreset(n); setCustomSize(false) }}
                                className={cn(
                                    'flex h-9 w-12 items-center justify-center rounded-lg border-2 text-sm font-semibold transition-all',
                                    !customSize && selectedPreset === n
                                        ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                                        : 'border-border/60 bg-card text-muted-foreground hover:border-border hover:text-foreground'
                                )}
                            >
                                {n}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => setCustomSize(true)}
                            className={cn(
                                'flex h-9 items-center justify-center rounded-lg border-2 px-3 text-sm font-semibold transition-all',
                                customSize
                                    ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                                    : 'border-border/60 bg-card text-muted-foreground hover:border-border hover:text-foreground'
                            )}
                        >
                            Custom
                        </button>
                    </div>
                    {/* Hidden field carries the selected value */}
                    {!customSize && (
                        <input type="hidden" name="max_team_size" value={selectedPreset} />
                    )}
                    {/* Visible input when Custom is chosen */}
                    {customSize && (
                        <div className="mt-2 flex items-center gap-2">
                            <Input
                                name="max_team_size"
                                type="number"
                                min={2}
                                max={20}
                                defaultValue={8}
                                className={cn('w-24 h-9 text-sm', fe.max_team_size && 'border-red-500')}
                            />
                            <span className="text-xs text-muted-foreground">members (2 – 20)</span>
                        </div>
                    )}
                </div>

                {/* ── Submit ── */}
                <div className="flex items-center gap-3 pt-2">
                    <Button
                        type="submit"
                        disabled={isPending}
                        className="gap-2 bg-blue-600 hover:bg-blue-500 text-white min-w-36"
                    >
                        {isPending ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Posting…
                            </>
                        ) : (
                            <>
                                <Plus className="h-4 w-4" />
                                Post Hackathon
                            </>
                        )}
                    </Button>
                    <Link href="/dashboard">
                        <Button type="button" variant="ghost" className="text-muted-foreground">
                            Cancel
                        </Button>
                    </Link>
                </div>
            </form>
        </div>
    )
}

/* ── Helpers ── */

function Field({
    label,
    required,
    error,
    hint,
    children,
}: {
    label: string
    required?: boolean
    error?: string
    hint?: string
    children: React.ReactNode
}) {
    return (
        <div>
            <Label className="text-sm font-medium text-foreground">
                {label}
                {required && <span className="text-red-500 ml-0.5">*</span>}
            </Label>
            {hint && <p className="text-[11px] text-muted-foreground mt-0.5">{hint}</p>}
            {children}
            {error && <FieldError msg={error} />}
        </div>
    )
}

function FieldError({ msg }: { msg: string }) {
    return (
        <p className="mt-1 flex items-center gap-1 text-xs text-red-400">
            <AlertCircle className="h-3 w-3 shrink-0" />
            {msg}
        </p>
    )
}
