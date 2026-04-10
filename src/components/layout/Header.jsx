import { useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthContext'
import { getInitials } from '@/utils/formatters'
import { Menu, LogOut, Bell } from 'lucide-react'

const pageTitles = {
  '/': 'Dashboard',
  '/guru': 'Data Guru',
  '/siswa': 'Data Siswa',
  '/kelas': 'Data Kelas',
  '/mapel': 'Mata Pelajaran',
  '/absensi': 'Monitoring Absensi',
  '/jurnal': 'Jurnal Mengajar',
  '/nilai': 'Nilai',
  '/laporan': 'Laporan & Rekap',
  '/pengaturan': 'Pengaturan',
}

export default function Header({ collapsed, onToggle }) {
  const location = useLocation()
  const { userData, logout } = useAuth()
  const title = pageTitles[location.pathname] || 'Dashboard'

  return (
    <header className={`header ${collapsed ? 'collapsed' : ''}`}>
      <div className="header-left">
        <button className="header-toggle" onClick={onToggle} id="sidebar-toggle">
          <Menu size={18} />
        </button>
        <div>
          <h1 className="page-title">{title}</h1>
        </div>
      </div>

      <div className="header-right">
        <button className="header-toggle" id="notifications-btn" title="Notifikasi">
          <Bell size={18} />
        </button>

        <div className="user-menu" id="user-menu">
          <div className="user-avatar">
            {getInitials(userData?.name)}
          </div>
          <div className="user-info hide-mobile">
            <div className="user-name">{userData?.name || 'Admin'}</div>
            <div className="user-role">Administrator</div>
          </div>
          <button
            className="header-toggle"
            onClick={logout}
            title="Keluar"
            id="logout-btn"
            style={{ marginLeft: '4px' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  )
}
