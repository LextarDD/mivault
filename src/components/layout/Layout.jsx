import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="h-screen p-3 bg-vault-bg overflow-hidden">
      <div className="flex h-full rounded-2xl border border-white/[0.06] shadow-mac overflow-hidden bg-vault-bg/80">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-6 py-8 animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
