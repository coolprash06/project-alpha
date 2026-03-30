import type { Metadata } from 'next'
import { AppSidebar } from '@/components/app-sidebar'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
    title: 'Dashboard – BITS Hackathon Hub',
}

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    // Triple Lock Layer 2 — server guard on every dashboard route
    if (!user) redirect('/login')

    return (
        // Force dark mode for the entire dashboard
        <div className="dark flex min-h-screen bg-[#0d0d0f]">
            {/* Sidebar — seamlessly blends into charcoal background */}
            <AppSidebar user={user} />

            {/* Main content — offset by sidebar width */}
            <div className="flex flex-1 flex-col min-w-0 md:ml-64 relative">
                {/* ── LanX-style radial spotlight gradients ── */}
                {/* Top-left indigo spotlight */}
                <div
                    className="pointer-events-none fixed top-0 left-64 w-[700px] h-[500px] opacity-25"
                    style={{
                        background: 'radial-gradient(ellipse at 20% 20%, #4f46e5 0%, transparent 65%)',
                        zIndex: 0,
                    }}
                />
                {/* Top-right blue spotlight */}
                <div
                    className="pointer-events-none fixed top-0 right-0 w-[600px] h-[450px] opacity-20"
                    style={{
                        background: 'radial-gradient(ellipse at 80% 10%, #2563eb 0%, transparent 65%)',
                        zIndex: 0,
                    }}
                />
                {/* Centre deepviolet ambient */}
                <div
                    className="pointer-events-none fixed top-1/3 left-1/2 -translate-x-1/2 w-[900px] h-[400px] opacity-10"
                    style={{
                        background: 'radial-gradient(ellipse at 50% 50%, #7c3aed 0%, transparent 70%)',
                        zIndex: 0,
                    }}
                />

                <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-white/5 bg-[#0d0d0f]/95 backdrop-blur px-6">
                    <span className="text-sm font-semibold text-white/70 tracking-tight">
                        BITS Pilani Dubai · Hackathon Hub
                    </span>
                </header>

                <main className="relative z-[1] flex-1 p-6 overflow-auto">
                    {children}
                </main>
            </div>
        </div>
    )
}
