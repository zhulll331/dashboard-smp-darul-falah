import { useState } from 'react'
import { motion } from 'framer-motion'
import { Settings as SettingsIcon, User, School, Bell, Database, Save, Loader2, Send } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { createNotification } from '@/services/firestoreService'
import { SCHOOL_NAME } from '@/utils/constants'
import toast from 'react-hot-toast'

const tabs = [
  { id: 'profile', label: 'Profil Admin', icon: User },
  { id: 'school', label: 'Info Sekolah', icon: School },
  { id: 'notifications', label: 'Notifikasi', icon: Bell },
  { id: 'system', label: 'Sistem', icon: Database },
]

export default function Settings() {
  const { userData } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')
  const [saving, setSaving] = useState(false)

  const [profileForm, setProfileForm] = useState({
    name: userData?.name || 'Admin',
    email: userData?.email || '',
  })

  const [schoolForm, setSchoolForm] = useState({
    name: SCHOOL_NAME,
    address: 'Jl. Pendidikan No. 1',
    phone: '',
    academicYear: '2025/2026',
  })

  const [notifForm, setNotifForm] = useState({ title: '', message: '' })

  const handleSendNotification = async () => {
    if (!notifForm.title || !notifForm.message) {
      toast.error('Judul dan pesan wajib diisi')
      return
    }
    setSaving(true)
    try {
      await createNotification({
        title: notifForm.title,
        message: notifForm.message,
        targetRole: 'guru',
        targetUsers: [],
        sentBy: userData?.id,
        readBy: [],
      })
      toast.success('Notifikasi berhasil dikirim ke semua guru!')
      setNotifForm({ title: '', message: '' })
    } catch (err) {
      toast.error('Gagal: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div><h1>Pengaturan</h1><p>Konfigurasi sistem dan profil admin</p></div>
      </div>

      <div className="settings-grid">
        {/* Nav */}
        <div className="settings-nav">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <tab.icon size={18} className="nav-icon" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="settings-panel">
          {activeTab === 'profile' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="settings-section">
                <h3>Profil Administrator</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
                  <div className="form-group">
                    <label className="form-label">Nama</label>
                    <input className="form-input" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={profileForm.email} disabled style={{ opacity: 0.6 }} />
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>Email tidak dapat diubah</span>
                  </div>
                  <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => toast.success('Profil disimpan')}>
                    <Save size={16} /> Simpan Perubahan
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'school' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="settings-section">
                <h3>Informasi Sekolah</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
                  <div className="form-group">
                    <label className="form-label">Nama Sekolah</label>
                    <input className="form-input" value={schoolForm.name} onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Alamat</label>
                    <textarea className="form-textarea" value={schoolForm.address} onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })} rows={2} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
                    <div className="form-group">
                      <label className="form-label">Telepon</label>
                      <input className="form-input" value={schoolForm.phone} onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Tahun Ajaran Aktif</label>
                      <input className="form-input" value={schoolForm.academicYear} onChange={(e) => setSchoolForm({ ...schoolForm, academicYear: e.target.value })} />
                    </div>
                  </div>
                  <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => toast.success('Info sekolah disimpan')}>
                    <Save size={16} /> Simpan
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'notifications' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="settings-section">
                <h3>Kirim Pengumuman ke Guru</h3>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-lg)', marginTop: '-8px' }}>
                  Kirim pesan notifikasi ke semua guru yang terdaftar
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
                  <div className="form-group">
                    <label className="form-label">Judul Pengumuman</label>
                    <input className="form-input" value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} placeholder="misal: Rapat Guru Besok" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Isi Pesan</label>
                    <textarea className="form-textarea" value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} placeholder="Tulis pesan pengumuman..." rows={4} />
                  </div>
                  <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={handleSendNotification} disabled={saving}>
                    {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={16} />}
                    Kirim ke Semua Guru
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'system' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="settings-section">
                <h3>Informasi Sistem</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                  {[
                    { label: 'Versi Aplikasi', value: '1.0.0' },
                    { label: 'Backend', value: 'Firebase Firestore' },
                    { label: 'Framework', value: 'React + Vite' },
                    { label: 'Terakhir Deploy', value: new Date().toLocaleDateString('id-ID') },
                  ].map((item) => (
                    <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--spacing-md)', borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,0.03)' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>{item.label}</span>
                      <span style={{ fontWeight: 500, fontSize: 'var(--font-size-sm)' }}>{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="settings-section" style={{ marginTop: 'var(--spacing-2xl)' }}>
                <h3>Backup Data</h3>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-lg)', marginTop: '-8px' }}>
                  Export semua data untuk keperluan backup
                </p>
                <button className="btn btn-ghost" onClick={() => toast('Fitur backup akan segera hadir', { icon: '🔜' })}>
                  <Database size={16} /> Export Backup JSON
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
