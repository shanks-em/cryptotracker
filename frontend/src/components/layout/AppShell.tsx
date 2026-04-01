'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth.store'

// ─── Icônes SVG inline (pas de dépendance externe) ───────────
const IconDashboard = () => (
  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6z
         M14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6z
         M4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z
         M14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
)

const IconPortfolio = () => (
  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2
         m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
  </svg>
)

const IconTransactions = () => (
  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
  </svg>
)

const IconLogout = () => (
  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
)

// ─── Navigation items ─────────────────────────────────────────
const NAV = [
  { href: '/dashboard',    label: 'Dashboard',    Icon: IconDashboard },
  { href: '/portfolio',    label: 'Portfolios',   Icon: IconPortfolio },
  { href: '/transactions', label: 'Transactions', Icon: IconTransactions },
]

// ─── Sidebar ──────────────────────────────────────────────────
function Sidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuthStore()

  return (
    <aside className="w-56 min-h-screen bg-[#161B27] border-r border-[#2D3748]
                      flex flex-col shrink-0">

      {/* Logo */}
      <div className="px-5 py-4 border-b border-[#2D3748]">
        <span className="text-lg font-bold tracking-tight">
          <span className="text-blue-500">Crypto</span>
          <span className="text-white">Tracker</span>
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`
                flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium
                transition-colors duration-150
                ${active
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-600/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#1C2333]'
                }
              `}
            >
              <Icon />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User info + Logout */}
      <div className="px-3 py-4 border-t border-[#2D3748] space-y-1">
        {user && (
          <div className="px-3 py-2 mb-1">
            <p className="text-sm font-medium text-slate-200 truncate">{user.username}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
        )}
        <button
          onClick={logout}
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium
                     text-slate-400 hover:text-red-400 hover:bg-red-500/10
                     transition-colors duration-150 w-full"
        >
          <IconLogout />
          Sign out
        </button>
      </div>
    </aside>
  )
}

// ─── AppShell ─────────────────────────────────────────────────
export function AppShell({ children }: { children: React.ReactNode }) {
  const { hydrate } = useAuthStore()

  // Vérifie le token au montage
  useEffect(() => {
    hydrate()
  }, [hydrate])

  return (
    <div className="flex min-h-screen bg-[#0F1117]">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-6 py-6">
          {children}
        </div>
      </main>
    </div>
  )
}
