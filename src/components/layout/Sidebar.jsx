import { NavLink } from 'react-router-dom'
import { LayoutDashboard, PlusCircle, Clock, Tag, ChevronLeft, ChevronRight, LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Estado general' },
  { to: '/add',        icon: PlusCircle,      label: 'Añadir gasto'   },
  { to: '/history',    icon: Clock,           label: 'Historial'       },
  { to: '/categories', icon: Tag,             label: 'Tipos de gasto'  },
]

export default function Sidebar({ collapsed, onToggle }) {
  const { user, signOut } = useAuth()

  return (
    <aside
      className={`
        relative flex flex-col h-full bg-vault-surface/50 backdrop-blur-mac border-r border-white/[0.06]
        transition-all duration-300 ease-in-out
        ${collapsed ? 'w-16' : 'w-60'}
      `}
    >
      {/* Traffic lights (window controls) */}
      <div className={`flex items-center gap-2 px-4 pt-4 ${collapsed ? 'justify-center' : ''}`}>
        <span className="traffic-dot bg-[#ff5f57]" />
        <span className="traffic-dot bg-[#febc2e]" />
        <span className="traffic-dot bg-[#28c840]" />
      </div>

      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 pt-3 pb-5 mb-1 border-b border-white/[0.05] ${collapsed ? 'justify-center' : ''}`}>
        <span className="text-xl shrink-0">🔐</span>
        {!collapsed && (
          <span className="font-display text-xl text-vault-gold tracking-wide whitespace-nowrap">
            Mi Vault
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2 space-y-0.5 px-2">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2 rounded-lg
              font-body text-sm transition-all duration-150 group
              ${isActive
                ? 'bg-gradient-to-b from-vault-gold/20 to-vault-gold/[0.07] text-vault-gold shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_0_0_1px_rgba(201,168,76,0.15)]'
                : 'text-vault-text-muted hover:bg-white/[0.05] hover:text-vault-text'
              }
              ${collapsed ? 'justify-center' : ''}
            `}
            title={collapsed ? label : undefined}
          >
            <Icon size={17} className="shrink-0" />
            {!collapsed && <span className="whitespace-nowrap">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/[0.05] px-2 py-3 space-y-1">
        {!collapsed && (
          <p className="px-3 text-xs text-vault-text-muted truncate font-body mb-2">
            {user?.email}
          </p>
        )}
        <button
          onClick={signOut}
          title={collapsed ? 'Cerrar sesión' : undefined}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg w-full
            text-vault-text-muted hover:bg-red-500/10 hover:text-red-400
            font-body text-sm transition-all duration-150
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-16 w-6 h-6 rounded-full
          bg-vault-surface border border-white/[0.08] shadow-mac-sm
          flex items-center justify-center
          text-vault-text-muted hover:text-vault-gold hover:border-vault-gold/40
          transition-all duration-200 z-10"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  )
}
