'use client'

import { useActionState, useEffect, useRef } from 'react'
import { UserCircle, CheckCircle2, AlertCircle, Loader2, Save } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { updateProfileAction, type ProfileState } from './actions'
import { cn } from '@/lib/utils'

const initial: ProfileState = {}

interface ProfileFormProps {
    email: string
    defaultName: string | null
    defaultPhone: string | null
    defaultConsent: boolean
}

export default function ProfileForm({
    email,
    defaultName,
    defaultPhone,
    defaultConsent,
}: ProfileFormProps) {
    const [state, formAction, isPending] = useActionState<ProfileState, FormData>(
        updateProfileAction,
        initial
    )

    // Scroll success / error into view
    const bannerRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        if ((state.success || state.error) && bannerRef.current) {
            bannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
    }, [state.success, state.error])

    return (
        <div className="space-y-6 max-w-lg">
            {/* ── Page header ── */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">Profile</h1>
                <p className="mt-1 text-sm text-zinc-400">
                    Your campus identity on the Hackathon Hub.
                </p>
            </div>

            {/* ── Identity card (read-only) ── */}
            <Card className="border-white/[0.08] bg-[#141418]">
                <CardHeader className="pb-3">
                    <CardTitle className="text-[11px] font-semibold text-zinc-300 uppercase tracking-widest">
                        Identity
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-blue-400">
                            <UserCircle className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-white">{email}</p>
                            <p className="text-xs text-zinc-400">College Email (always visible)</p>
                        </div>
                    </div>

                    <Separator className="border-white/[0.06]" />

                    <div className="space-y-1.5 text-xs text-zinc-200 leading-relaxed">
                        <p>📌 Your college email is always shown on hackathon posts, team cards, and join requests — per PRD privacy policy.</p>
                        <p>🔒 Your phone number is shared only with team leaders on request, and with teammates after approval.</p>
                    </div>
                </CardContent>
            </Card>

            {/* ── Edit profile form ── */}
            <form action={formAction}>
                <Card className="border-white/[0.08] bg-[#141418]">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-[11px] font-semibold text-zinc-300 uppercase tracking-widest">
                            Edit Profile
                        </CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-5">
                        {/* Success / error banner */}
                        {(state.success || state.error) && (
                            <div
                                ref={bannerRef}
                                className={cn(
                                    'flex items-center gap-2.5 rounded-lg px-4 py-3 text-sm font-medium',
                                    state.success
                                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                                        : 'bg-red-500/10 border border-red-500/30 text-red-300'
                                )}
                            >
                                {state.success
                                    ? <CheckCircle2 className="h-4 w-4 shrink-0" />
                                    : <AlertCircle className="h-4 w-4 shrink-0" />
                                }
                                {state.success ? 'Profile updated successfully!' : state.error}
                            </div>
                        )}

                        {/* Full Name */}
                        <div className="space-y-1.5">
                            <label
                                htmlFor="full_name"
                                className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider"
                            >
                                Full Name
                            </label>
                            <input
                                id="full_name"
                                name="full_name"
                                type="text"
                                defaultValue={defaultName ?? ''}
                                placeholder="e.g. Arjun Mehta"
                                className={cn(
                                    'w-full rounded-lg border border-white/10 bg-white/[0.04]',
                                    'px-3 py-2.5 text-sm text-white placeholder:text-zinc-600',
                                    'focus:outline-none focus:ring-1 focus:ring-blue-500/60 focus:border-blue-500/40',
                                    'transition-colors duration-150'
                                )}
                            />
                        </div>

                        {/* Phone Number */}
                        <div className="space-y-1.5">
                            <label
                                htmlFor="phone_number"
                                className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider"
                            >
                                Phone Number
                            </label>
                            <input
                                id="phone_number"
                                name="phone_number"
                                type="tel"
                                defaultValue={defaultPhone ?? ''}
                                placeholder="e.g. +971 50 123 4567"
                                className={cn(
                                    'w-full rounded-lg border border-white/10 bg-white/[0.04]',
                                    'px-3 py-2.5 text-sm text-white placeholder:text-zinc-600',
                                    'focus:outline-none focus:ring-1 focus:ring-blue-500/60 focus:border-blue-500/40',
                                    'transition-colors duration-150'
                                )}
                            />
                            <p className="text-[11px] text-zinc-500">
                                Shared with your team leader only after you give consent below.
                            </p>
                        </div>

                        <Separator className="border-white/[0.06]" />

                        {/* Consent checkbox */}
                        <label
                            htmlFor="consent"
                            className="flex items-start gap-3 cursor-pointer group"
                        >
                            <input
                                id="consent"
                                name="consent"
                                type="checkbox"
                                defaultChecked={defaultConsent}
                                className={cn(
                                    'mt-0.5 h-4 w-4 shrink-0',
                                    'appearance-none rounded border border-white/20 bg-white/[0.04]',
                                    'checked:bg-blue-600 checked:border-blue-500',
                                    'hover:border-white/40 transition-colors duration-150 cursor-pointer',
                                    // checkmark via background SVG
                                    'checked:bg-[url(\'data:image/svg+xml,%3csvg viewBox=%270 0 16 16%27 fill=%27white%27 xmlns=%27http://www.w3.org/2000/svg%27%3e%3cpath d=%27M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z%27/%3e%3c/svg%3e\')] checked:bg-center checked:bg-no-repeat'
                                )}
                            />
                            <span className="text-sm text-zinc-200 leading-snug">
                                I consent to sharing my contact info (phone number) with team
                                leaders when I request to join or am invited to a team.
                            </span>
                        </label>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isPending}
                            className={cn(
                                'w-full flex items-center justify-center gap-2',
                                'h-10 rounded-lg text-sm font-semibold',
                                'bg-blue-600 hover:bg-blue-500 text-white',
                                'disabled:opacity-50 disabled:cursor-not-allowed',
                                'transition-all duration-150 shadow-[0_0_20px_rgba(37,99,235,0.3)]'
                            )}
                        >
                            {isPending
                                ? <><Loader2 className="h-4 w-4 animate-spin" />Saving…</>
                                : <><Save className="h-4 w-4" />Save Profile</>
                            }
                        </button>
                    </CardContent>
                </Card>
            </form>
        </div>
    )
}
