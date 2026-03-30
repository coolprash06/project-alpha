'use client'

import { useState, useTransition } from 'react'
import { signInWithOtp } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { AlertCircle, CheckCircle2, Loader2, Zap } from 'lucide-react'

const ALLOWED_DOMAIN = 'dubai.bits-pilani.ac.in'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [result, setResult] = useState<{ error?: string; success?: boolean } | null>(null)
    const [isPending, startTransition] = useTransition()

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setResult(null)

        // Triple Lock Layer 1: UI pre-validation (not a substitute for server check)
        if (!email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)) {
            setResult({ error: `Only @${ALLOWED_DOMAIN} email addresses permitted.` })
            return
        }

        const formData = new FormData()
        formData.set('email', email)

        startTransition(async () => {
            const res = await signInWithOtp(formData)
            setResult(res)
        })
    }

    const domainOk = email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)
    const showDomainHint = email.length > 3 && email.includes('@') && !domainOk

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 flex items-center justify-center p-4">
            {/* Background decoration */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl" />
            </div>

            <div className="relative w-full max-w-md">
                {/* Logo / brand header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-full px-4 py-1.5 mb-6 backdrop-blur">
                        <Zap className="h-3.5 w-3.5 text-blue-400" />
                        <span className="text-xs font-medium text-slate-300 tracking-wide uppercase">
                            Campus-Only Access
                        </span>
                    </div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">
                        Hackathon Hub
                    </h1>
                    <p className="mt-1 text-slate-400 text-sm">
                        BITS Pilani Dubai Campus
                    </p>
                </div>

                <Card className="bg-slate-900/80 border-slate-700/50 shadow-2xl backdrop-blur">
                    <CardHeader className="pb-4">
                        <CardTitle className="text-white text-lg">Sign in to continue</CardTitle>
                        <CardDescription className="text-slate-400">
                            We&apos;ll send a magic link to your college inbox.
                        </CardDescription>
                    </CardHeader>

                    <form onSubmit={handleSubmit}>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-slate-300 text-sm">
                                    College Email
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder={`you@${ALLOWED_DOMAIN}`}
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value)
                                        setResult(null)
                                    }}
                                    required
                                    disabled={isPending || result?.success}
                                    className="bg-slate-800/60 border-slate-600 text-white placeholder:text-slate-500 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors"
                                />
                                {/* Inline domain hint */}
                                {showDomainHint && (
                                    <p className="flex items-center gap-1.5 text-xs text-amber-400">
                                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                        Must be a <span className="font-semibold">@{ALLOWED_DOMAIN}</span> address
                                    </p>
                                )}
                            </div>

                            {/* Server error */}
                            {result?.error && (
                                <div className="flex items-start gap-2.5 rounded-lg bg-red-950/60 border border-red-800/50 px-3 py-2.5">
                                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                                    <p className="text-sm text-red-300">{result.error}</p>
                                </div>
                            )}

                            {/* Success state */}
                            {result?.success && (
                                <div className="flex items-start gap-2.5 rounded-lg bg-emerald-950/60 border border-emerald-700/50 px-3 py-2.5">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-medium text-emerald-300">
                                            Magic link sent!
                                        </p>
                                        <p className="text-xs text-emerald-400/80 mt-0.5">
                                            Check your college email and click the link to sign in.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>

                        <CardFooter className="flex flex-col gap-3 pt-2">
                            <Button
                                type="submit"
                                disabled={isPending || !email || result?.success}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium transition-all duration-200 disabled:opacity-50"
                            >
                                {isPending ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Sending magic link…
                                    </>
                                ) : result?.success ? (
                                    <>
                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                        Email sent — check your inbox
                                    </>
                                ) : (
                                    'Send Magic Link'
                                )}
                            </Button>

                            <p className="text-center text-xs text-slate-500 px-2">
                                Access restricted to{' '}
                                <span className="text-slate-400 font-medium">
                                    @{ALLOWED_DOMAIN}
                                </span>{' '}
                                email addresses only.
                            </p>
                        </CardFooter>
                    </form>
                </Card>

                <p className="text-center text-xs text-slate-600 mt-6">
                    BITS Pilani Dubai Campus · Hackathon Discovery &amp; Team Formation Hub
                </p>
            </div>
        </div>
    )
}
