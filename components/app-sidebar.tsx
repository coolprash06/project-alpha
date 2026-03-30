'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { LayoutDashboard, Users, UserCircle, LogOut, Zap, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/utils/supabase/client'
import { useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'

const navItems = [
    { label: 'All Hackathons', href: '/dashboard', icon: LayoutDashboard },
    { label: 'My Teams', href: '/dashboard/my-teams', icon: Users },
    { label: 'Profile', href: '/dashboard/profile', icon: UserCircle },
]

interface AppSidebarProps {
    user: User
}

export function AppSidebar({ user }: AppSidebarProps) {
    const pathname = usePathname()
    const router = useRouter()
    const [mobileOpen, setMobileOpen] = useState(false)
    const initials = user.email?.slice(0, 2).toUpperCase() ?? 'BH'

    async function handleSignOut() {
        const supabase = createClient()
        await supabase.auth.signOut()
        router.push('/login')
    }

    const SidebarContent = () => (
        <nav className="flex h-full flex-col">
            {/* Brand */}
            <div className="flex items-center gap-2.5 px-4 py-4 border-b border-white/5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-[0_0_12px_rgba(37,99,235,0.5)]">
                    <Zap className="h-4 w-4" />
                </div>
                <div className="flex flex-col leading-none">
                    <span className="text-sm font-bold text-white">Hackathon Hub</span>
                    <span className="text-[10px] text-zinc-500">BITS Pilani Dubai</span>
                </div>
            </div>

            {/* Nav links */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                <p className="px-2 mb-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                    Navigation
                </p>
                {navItems.map((item) => {
                    const isActive =
                        item.href === '/dashboard'
                            ? pathname === '/dashboard'
                            : pathname.startsWith(item.href)
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                                isActive
                                    ? 'bg-[#003366]/70 text-white border-l-2 border-[#0055aa]'
                                    : 'text-zinc-100 hover:bg-white/5 hover:text-white border-l-2 border-transparent'
                            )}
                        >
                            <item.icon
                                className={cn(
                                    'h-4 w-4 shrink-0',
                                    isActive ? 'text-[#4d9fff]' : 'text-zinc-400'
                                )}
                            />
                            {item.label}
                        </Link>
                    )
                })}
            </div>

            {/* User footer */}
            <div className="border-t border-white/5 p-3 space-y-2">
                <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg">
                    <Avatar className="h-7 w-7 shrink-0">
                        <AvatarFallback className="bg-[#003366]/60 text-blue-300 text-[10px] font-bold">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col overflow-hidden">
                        <span className="truncate text-xs font-medium text-white/80">
                            {user.email}
                        </span>
                        <span className="text-[10px] text-zinc-400">Student</span>
                    </div>
                </div>
                <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors duration-150"
                >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                </button>
            </div>
        </nav>
    )

    return (
        <>
            {/* ── Desktop sidebar (fixed, w-64) — blends with charcoal bg ── */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#0d0d0f] md:flex border-r border-white/5">
                <SidebarContent />
            </aside>

            {/* ── Mobile toggle button ── */}
            <Button
                variant="ghost"
                size="icon"
                className="fixed top-3 left-3 z-40 md:hidden h-8 w-8 text-zinc-400 hover:text-white"
                onClick={() => setMobileOpen(true)}
            >
                <Menu className="h-4 w-4" />
            </Button>

            {/* ── Mobile drawer ── */}
            {mobileOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-40 bg-black/70 md:hidden"
                        onClick={() => setMobileOpen(false)}
                    />
                    {/* Drawer */}
                    <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-[#0d0d0f] shadow-2xl md:hidden border-r border-white/5">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-3 right-3 h-7 w-7 text-zinc-400 hover:text-white"
                            onClick={() => setMobileOpen(false)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                        <SidebarContent />
                    </aside>
                </>
            )}
        </>
    )
}
