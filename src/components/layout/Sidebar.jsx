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
        relative flex flex-col h-full bg-vault-surface border-r border-vault-border
        transition-all duration-300 ease-in-out
        ${collapsed ? 'w-16' : 'w-60'}
      `}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-vault-border ${collapsed ? 'justify-center' : ''}`}>
        <span className="text-xl shrink-0">🔐</span>
        {!collapsed && (
          <span className="font-display text-xl text-vault-gold tracking-wide whitespace-nowrap">
            Mi Vault
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-1 px-2">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-lg
              font-body text-sm transition-all duration-200 group
              ${isActive
                ? 'bg-vault-gold/10 text-vault-gold border border-vault-gold/20'
                : 'text-vault-text-muted hover:bg-vault-border hover:text-vault-text'
              }
              ${collapsed ? 'justify-center' : ''}
            `}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && <span className="whitespace-nowrap">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-vault-border px-2 py-3 space-y-1">
        {!collapsed && (
          <p className="px-3 text-xs text-vault-text-muted truncate font-body mb-2">
            {user?.email}
          </p>
        )}
        <button
          onClick={signOut}
          title={collapsed ? 'Cerrar sesión' : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg w-full
            text-vault-text-muted hover:bg-red-900/20 hover:text-red-400
            font-body text-sm transition-all duration-200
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
        className="absolute -right-3 top-7 w-6 h-6 rounded-full
          bg-vault-border border border-vault-border
          flex items-center justify-center
          text-vault-text-muted hover:text-vault-gold hover:border-vault-gold/40
          transition-all duration-200 z-10"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  )
}
