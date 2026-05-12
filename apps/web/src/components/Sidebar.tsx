import { NavLink, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { api } from "../lib/api"

const navItems = [
  { to: "/", label: "Studies", icon: IconStudies, exact: true },
  { to: "/team", label: "Team", icon: IconTeam, exact: false },
]

export function Sidebar() {
  const navigate = useNavigate()
  const { auth, setAuth } = useAuth()

  async function logout() {
    await api.auth.logout()
    setAuth(null)
  }

  return (
    <aside className="w-56 bg-zinc-900 flex flex-col h-full shrink-0">
      {/* Logo + org name */}
      <div className="px-5 py-5 border-b border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 bg-brand-500 rounded flex items-center justify-center shrink-0">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 1v8M4 6l3 3 3-3M3 12h8" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-white font-semibold text-sm tracking-tight leading-tight">Lampstand</div>
            {auth && (
              <div className="text-zinc-500 text-[11px] truncate leading-tight mt-0.5">{auth.org.name}</div>
            )}
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ to, label, icon: Icon, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                isActive
                  ? "bg-zinc-700 text-white font-medium"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              }`
            }
          >
            <Icon />
            {label}
          </NavLink>
        ))}

        {auth?.role === "admin" && (
          <button
            onClick={() => navigate("/create")}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors mt-1"
          >
            <IconPlus />
            Create New Study
          </button>
        )}
      </nav>

      {/* User footer */}
      {auth && (
        <div className="px-4 py-3 border-t border-zinc-800 flex items-center gap-2.5">
          <div className="w-6 h-6 bg-zinc-700 rounded-full flex items-center justify-center shrink-0 text-[11px] font-semibold text-zinc-300">
            {auth.user.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-zinc-300 truncate leading-tight">{auth.user.name}</div>
            <div className="text-[11px] text-zinc-600 capitalize leading-tight">{auth.role}</div>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="text-zinc-600 hover:text-zinc-400 transition-colors shrink-0"
          >
            <IconLogout />
          </button>
        </div>
      )}
    </aside>
  )
}

function IconStudies() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="shrink-0">
      <rect x="1.5" y="1.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="8.5" y="1.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="1.5" y="8.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="8.5" y="8.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2"/>
    </svg>
  )
}

function IconPlus() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="shrink-0">
      <path d="M7.5 2v11M2 7.5h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}

function IconLogout() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
      <path d="M5 2H2.5A1.5 1.5 0 001 3.5v7A1.5 1.5 0 002.5 12H5M9 9.5l3-2.5-3-2.5M13 7H5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function IconTeam() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="shrink-0">
      <circle cx="5.5" cy="4.5" r="2" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M1 13c0-2.21 2.015-4 4.5-4s4.5 1.79 4.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
      <circle cx="11" cy="4.5" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M13 13c0-1.657-1.343-3-3-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
