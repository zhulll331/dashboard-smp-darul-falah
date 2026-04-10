import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Edit, Trash2, X, Loader2, BookOpen } from 'lucide-react'
import { getSubjects, createSubject, updateSubject, deleteSubject } from '@/services/firestoreService'
import { useFirestoreData, useModal } from '@/hooks/useFirestore'
import toast from 'react-hot-toast'

export default function Subjects() {
  const { data: subjects, loading, refetch } = useFirestoreData(getSubjects)
  const { isOpen, editItem, open, close } = useModal()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', code: '', gradeCategories: [{ name: 'Tugas', weight: 30 }, { name: 'UTS', weight: 30 }, { name: 'UAS', weight: 40 }] })

  useEffect(() => {
    if (editItem) {
      setForm({
        name: editItem.name || '',
        code: editItem.code || '',
        gradeCategories: editItem.gradeCategories || [{ name: 'Tugas', weight: 30 }, { name: 'UTS', weight: 30 }, { name: 'UAS', weight: 40 }],
      })
    } else {
      setForm({ name: '', code: '', gradeCategories: [{ name: 'Tugas', weight: 30 }, { name: 'UTS', weight: 30 }, { name: 'UAS', weight: 40 }] })
    }
  }, [editItem])

  const handleSave = async () => {
    if (!form.name) { toast.error('Nama mata pelajaran wajib diisi'); return }
    const totalWeight = form.gradeCategories.reduce((sum, c) => sum + Number(c.weight), 0)
    if (totalWeight !== 100) { toast.error(`Total bobot harus 100% (sekarang ${totalWeight}%)`); return }
    setSaving(true)
    try {
      if (editItem) {
        await updateSubject(editItem.id, form)
        toast.success('Mata pelajaran diperbarui')
      } else {
        await createSubject(form)
        toast.success('Mata pelajaran ditambahkan')
      }
      close(); refetch()
    } catch (err) { toast.error('Gagal: ' + err.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async (subj) => {
    if (!confirm(`Hapus ${subj.name}?`)) return
    try { await deleteSubject(subj.id); toast.success('Dihapus'); refetch() }
    catch (err) { toast.error('Gagal: ' + err.message) }
  }

  const updateCategory = (index, field, value) => {
    const cats = [...form.gradeCategories]
    cats[index] = { ...cats[index], [field]: field === 'weight' ? Number(value) : value }
    setForm({ ...form, gradeCategories: cats })
  }

  const addCategory = () => setForm({ ...form, gradeCategories: [...form.gradeCategories, { name: '', weight: 0 }] })
  const removeCategory = (index) => setForm({ ...form, gradeCategories: form.gradeCategories.filter((_, i) => i !== index) })

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div><h1>Mata Pelajaran</h1><p>Kelola mata pelajaran dan bobot nilai</p></div>
        <button className="btn btn-primary" onClick={() => open()} id="add-subject-btn">
          <Plus size={16} /> Tambah Mapel
        </button>
      </div>

      {loading ? (
        <div>{[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '56px', margin: '4px 0' }} />)}</div>
      ) : subjects.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={48} /><h3>Belum ada mata pelajaran</h3><p>Tambahkan mata pelajaran untuk mulai mengelola kurikulum</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Kode</th>
                <th>Kategori Nilai</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((subj) => (
                <tr key={subj.id}>
                  <td style={{ fontWeight: 500 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', background: 'var(--accent-info-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-info)' }}>
                        <BookOpen size={16} />
                      </div>
                      {subj.name}
                    </div>
                  </td>
                  <td><span className="badge badge-neutral">{subj.code || '-'}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {(subj.gradeCategories || []).map((cat, i) => (
                        <span key={i} className="badge badge-primary" style={{ fontSize: '11px' }}>
                          {cat.name} ({cat.weight}%)
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-ghost btn-icon" onClick={() => open(subj)}><Edit size={14} /></button>
                      <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(subj)} style={{ color: 'var(--accent-danger)' }}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isOpen && (
        <div className="modal-overlay" onClick={close}>
          <motion.div className="modal-content" onClick={(e) => e.stopPropagation()} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ maxWidth: '560px' }}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={close}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--spacing-lg)' }}>
                <div className="form-group">
                  <label className="form-label">Nama Mata Pelajaran *</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="misal: Bahasa Inggris" />
                </div>
                <div className="form-group">
                  <label className="form-label">Kode</label>
                  <input className="form-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="misal: ENG" />
                </div>
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label">Kategori Nilai & Bobot</label>
                  <button className="btn btn-ghost btn-sm" onClick={addCategory} type="button"><Plus size={12} /> Tambah</button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {form.gradeCategories.map((cat, i) => (
                    <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input className="form-input" value={cat.name} onChange={(e) => updateCategory(i, 'name', e.target.value)} placeholder="Nama kategori" style={{ flex: 2 }} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flex: 1 }}>
                        <input className="form-input" type="number" value={cat.weight} onChange={(e) => updateCategory(i, 'weight', e.target.value)} min={0} max={100} style={{ textAlign: 'center' }} />
                        <span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>%</span>
                      </div>
                      {form.gradeCategories.length > 1 && (
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => removeCategory(i)} style={{ color: 'var(--accent-danger)' }}><X size={14} /></button>
                      )}
                    </div>
                  ))}
                  <div style={{ fontSize: 'var(--font-size-xs)', color: form.gradeCategories.reduce((s, c) => s + Number(c.weight), 0) === 100 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                    Total: {form.gradeCategories.reduce((s, c) => s + Number(c.weight), 0)}% {form.gradeCategories.reduce((s, c) => s + Number(c.weight), 0) === 100 ? '✓' : '(harus 100%)'}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={close}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                {editItem ? 'Simpan' : 'Tambah'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
