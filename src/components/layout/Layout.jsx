import { useState } from 'react'
import { useLocation, NavLink } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'

export default function Layout({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  const toggleSidebar = () => {
    if (window.innerWidth <= 768) {
      setMobileOpen(!mobileOpen)
    } else {
      setSidebarCollapsed(!sidebarCollapsed)
    }
  }

  const closeMobile = () => setMobileOpen(false)

  return (
    <div className="app-layout">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobile}
      />

      {mobileOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 150,
          }}
          onClick={closeMobile}
        />
      )}

      <div className={`main-content ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <Header
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
        />
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  )
}
