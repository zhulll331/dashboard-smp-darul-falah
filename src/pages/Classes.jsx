import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Edit, Trash2, X, Loader2, School, Users } from 'lucide-react'
import { getClasses, createClass, updateClass, deleteClass, getTeachers, getStudents } from '@/services/firestoreService'
import { useFirestoreData, useModal } from '@/hooks/useFirestore'
import toast from 'react-hot-toast'

export default function Classes() {
  const { data: classes, loading, refetch } = useFirestoreData(getClasses)
  const { data: teachers } = useFirestoreData(getTeachers)
  const { data: students } = useFirestoreData(getStudents)
  const { isOpen, editItem, open, close } = useModal()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', grade: 7, waliKelas: '', academicYear: '2025/2026' })

  useEffect(() => {
    if (editItem) {
      setForm({
        name: editItem.name || '',
        grade: editItem.grade || 7,
        waliKelas: editItem.waliKelas || '',
        academicYear: editItem.academicYear || '2025/2026',
      })
    } else {
      setForm({ name: '', grade: 7, waliKelas: '', academicYear: '2025/2026' })
    }
  }, [editItem])

  const handleSave = async () => {
    if (!form.name) { toast.error('Nama kelas wajib diisi'); return }
    setSaving(true)
    try {
      if (editItem) {
        await updateClass(editItem.id, form)
        toast.success('Kelas berhasil diperbarui')
      } else {
        await createClass(form)
        toast.success('Kelas baru ditambahkan')
      }
      close(); refetch()
    } catch (err) { toast.error('Gagal: ' + err.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async (cls) => {
    if (!confirm(`Hapus kelas ${cls.name}?`)) return
    try { await deleteClass(cls.id); toast.success('Kelas dihapus'); refetch() }
    catch (err) { toast.error('Gagal: ' + err.message) }
  }

  const getTeacherName = (id) => teachers.find((t) => t.id === id)?.name || '-'
  const getStudentCount = (classId) => students.filter((s) => s.classId === classId).length

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div><h1>Data Kelas</h1><p>Kelola kelas dan wali kelas</p></div>
        <button className="btn btn-primary" onClick={() => open()} id="add-class-btn">
          <Plus size={16} /> Tambah Kelas
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--spacing-lg)' }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '140px' }} />)}
        </div>
      ) : classes.length === 0 ? (
        <div className="empty-state">
          <School size={48} /><h3>Belum ada kelas</h3><p>Tambahkan kelas untuk mulai mengelola data</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--spacing-lg)' }}>
          {classes.map((cls) => (
            <motion.div key={cls.id} className="card card-hover" whileHover={{ scale: 1.01 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--spacing-lg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--accent-primary-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                    <School size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>{cls.name}</h3>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>Kelas {cls.grade} • {cls.academicYear}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '2px' }}>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => open(cls)}><Edit size={14} /></button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(cls)} style={{ color: 'var(--accent-danger)' }}><Trash2 size={14} /></button>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>
                  <Users size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  {getStudentCount(cls.id)} siswa
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  Wali: {getTeacherName(cls.waliKelas)}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {isOpen && (
        <div className="modal-overlay" onClick={close}>
          <motion.div className="modal-content" onClick={(e) => e.stopPropagation()} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Kelas' : 'Tambah Kelas Baru'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={close}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
                <div className="form-group">
                  <label className="form-label">Nama Kelas *</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="misal: 8B" />
                </div>
                <div className="form-group">
                  <label className="form-label">Tingkat</label>
                  <select className="form-select" value={form.grade} onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}>
                    <option value={7}>Kelas 7</option>
                    <option value={8}>Kelas 8</option>
                    <option value={9}>Kelas 9</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Wali Kelas</label>
                <select className="form-select" value={form.waliKelas} onChange={(e) => setForm({ ...form, waliKelas: e.target.value })}>
                  <option value="">Pilih Wali Kelas</option>
                  {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tahun Ajaran</label>
                <input className="form-input" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} placeholder="2025/2026" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={close}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                {editItem ? 'Simpan' : 'Tambah Kelas'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
