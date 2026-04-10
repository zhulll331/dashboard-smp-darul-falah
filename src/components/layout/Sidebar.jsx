import { NavLink } from 'react-router-dom'
import { NAV_ITEMS, SCHOOL_NAME } from '@/utils/constants'
import {
  LayoutDashboard, Users, GraduationCap, School, BookOpen,
  ClipboardCheck, FileText, Award, BarChart3, Settings
} from 'lucide-react'

const iconMap = {
  LayoutDashboard, Users, GraduationCap, School, BookOpen,
  ClipboardCheck, FileText, Award, BarChart3, Settings,
}

export default function Sidebar({ collapsed, mobileOpen, onCloseMobile }) {
  const classes = [
    'sidebar',
    collapsed ? 'collapsed' : '',
    mobileOpen ? 'mobile-open' : '',
  ].filter(Boolean).join(' ')

  return (
    <aside className={classes}>
      <div className="sidebar-brand">
        <div className="brand-icon">
          <img src="/logo.png" alt="Logo" />
        </div>
        <div className="brand-text">
          <h2>{SCHOOL_NAME}</h2>
          <span>Manajemen Guru</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item, index) => {
          if (item.section) {
            return (
              <div key={`section-${index}`} className="nav-section-label">
                {item.section}
              </div>
            )
          }

          const Icon = iconMap[item.icon]
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={onCloseMobile}
            >
              {Icon && <Icon size={20} className="nav-icon" />}
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{
          fontSize: 'var(--font-size-xs)',
          color: 'var(--text-muted)',
          textAlign: collapsed ? 'center' : 'left',
          padding: '0 var(--spacing-sm)',
          lineHeight: 1.6,
        }}>
          {!collapsed && (
            <>
              <span>© 2026 {SCHOOL_NAME}</span>
              <br />
              <span style={{ opacity: 0.7 }}>Powered by Zhull Dev</span>
            </>
          )}
        </div>
      </div>
    </aside>
  )
}
