import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, Edit, Trash2, UserCheck, UserX, X, Loader2, Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react'
import { getTeachers, createTeacher, updateTeacher, deleteTeacher, getSubjects, bulkCreateTeachers } from '@/services/firestoreService'
import { useFirestoreData, useModal, useSearch } from '@/hooks/useFirestore'
import { useDropzone } from 'react-dropzone'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'

export default function Teachers() {
  const { data: teachers, loading, refetch } = useFirestoreData(getTeachers)
  const { data: subjects } = useFirestoreData(getSubjects)
  const { query, setQuery, filtered } = useSearch(teachers, ['name', 'email', 'nip'])
  const { isOpen, editItem, open, close } = useModal()
  const [saving, setSaving] = useState(false)
  const [showImporter, setShowImporter] = useState(false)
  const [importData, setImportData] = useState([])
  const [importing, setImporting] = useState(false)

  const [form, setForm] = useState({
    name: '', email: '', nip: '', phone: '', subjectIds: [],
  })

  useEffect(() => {
    if (editItem) {
      setForm({
        name: editItem.name || '',
        email: editItem.email || '',
        nip: editItem.nip || '',
        phone: editItem.phone || '',
        subjectIds: editItem.subjectIds || editItem.subjects || [],
      })
    } else {
      setForm({ name: '', email: '', nip: '', phone: '', subjectIds: [] })
    }
  }, [editItem])

  const handleSave = async () => {
    if (!form.name || !form.email) {
      toast.error('Nama dan email wajib diisi')
      return
    }
    setSaving(true)
    try {
      if (editItem) {
        await updateTeacher(editItem.id, form)
        toast.success('Data guru berhasil diperbarui')
      } else {
        await createTeacher(form)
        toast.success('Guru baru berhasil ditambahkan')
      }
      close()
      refetch()
    } catch (err) {
      toast.error('Gagal menyimpan: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (teacher) => {
    if (!confirm(`Yakin ingin menghapus ${teacher.name}?`)) return
    try {
      await deleteTeacher(teacher.id)
      toast.success('Guru berhasil dihapus')
      refetch()
    } catch (err) {
      toast.error('Gagal menghapus: ' + err.message)
    }
  }

  const handleToggleActive = async (teacher) => {
    try {
      await updateTeacher(teacher.id, { isActive: !teacher.isActive })
      toast.success(teacher.isActive ? 'Akun dinonaktifkan' : 'Akun diaktifkan')
      refetch()
    } catch (err) {
      toast.error('Gagal: ' + err.message)
    }
  }

  const getSubjectNames = (ids = []) => {
    return ids.map((id) => subjects.find((s) => s.id === id)?.name || id).join(', ')
  }

  // ─── Excel Import ───
  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const data = XLSX.utils.sheet_to_json(ws)

        const parsed = data.map((row, i) => ({
          _row: i + 2,
          name: String(row['Nama'] || row['nama'] || row['NAMA'] || '').trim(),
          email: String(row['Email'] || row['email'] || row['EMAIL'] || '').trim(),
          nip: String(row['NIP'] || row['nip'] || '').trim(),
          phone: String(row['Telepon'] || row['telepon'] || row['HP'] || row['hp'] || '').trim(),
          subjectIds: [],
          _valid: true,
          _error: '',
        }))

        parsed.forEach((row) => {
          if (!row.name) { row._valid = false; row._error = 'Nama kosong' }
          else if (!row.email) { row._valid = false; row._error = 'Email kosong' }
          else if (!/\S+@\S+\.\S+/.test(row.email)) { row._valid = false; row._error = 'Email tidak valid' }
          const dupEmail = teachers.find((t) => t.email === row.email)
          if (dupEmail) { row._valid = false; row._error = 'Email sudah terdaftar' }
          if (row.nip) {
            const dupNip = teachers.find((t) => t.nip === row.nip)
            if (dupNip) { row._valid = false; row._error = 'NIP sudah ada' }
          }
        })

        setImportData(parsed)
        toast.success(`${parsed.length} baris data terbaca`)
      } catch (err) {
        toast.error('Gagal membaca file: ' + err.message)
      }
    }
    reader.readAsArrayBuffer(file)
  }, [teachers])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
  })

  const handleImport = async () => {
    const valid = importData.filter((r) => r._valid)
    if (valid.length === 0) {
      toast.error('Tidak ada data valid untuk diimport')
      return
    }
    setImporting(true)
    try {
      const cleaned = valid.map(({ _row, _valid, _error, ...rest }) => rest)
      await bulkCreateTeachers(cleaned)
      toast.success(`${cleaned.length} guru berhasil diimport!`)
      setImportData([])
      setShowImporter(false)
      refetch()
    } catch (err) {
      toast.error('Gagal import: ' + err.message)
    } finally {
      setImporting(false)
    }
  }

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ['Nama', 'Email', 'NIP', 'Telepon'],
      ['Alif Kurniawan, S.Pd.', 'alif@darulfalah.sch.id', '198705122015031001', '08123456789'],
      ['Dewi Lestari, M.Pd.', 'dewi@darulfalah.sch.id', '199002152018012002', '08198765432'],
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Guru')
    XLSX.writeFile(wb, 'template_import_guru.xlsx')
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div>
          <h1>Data Guru</h1>
          <p>Kelola akun dan data guru</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost" onClick={() => setShowImporter(!showImporter)} id="import-teacher-btn">
            <Upload size={16} /> Import Excel
          </button>
          <button className="btn btn-primary" onClick={() => open()} id="add-teacher-btn">
            <Plus size={16} /> Tambah Guru
          </button>
        </div>
      </div>

      {/* Excel Importer */}
      {showImporter && (
        <motion.div
          className="card"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          style={{ marginBottom: 'var(--spacing-2xl)', overflow: 'hidden' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
            <h3 style={{ fontSize: 'var(--font-size-base)', fontWeight: 600 }}>
              <FileSpreadsheet size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
              Import Massal Guru
            </h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-ghost btn-sm" onClick={downloadTemplate}>
                <Download size={14} /> Template
              </button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setShowImporter(false); setImportData([]) }}>
                <X size={16} />
              </button>
            </div>
          </div>

          {importData.length === 0 ? (
            <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
              <input {...getInputProps()} />
              <Upload size={40} className="dropzone-icon" />
              <p className="dropzone-text">
                {isDragActive ? 'Lepaskan file di sini...' : 'Drag & drop file Excel/CSV, atau klik untuk memilih'}
              </p>
              <p className="dropzone-hint">Kolom wajib: Nama, Email. Opsional: NIP, Telepon</p>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-md)' }}>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                  {importData.filter((r) => r._valid).length} valid dari {importData.length} baris
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setImportData([])}>Reset</button>
                  <button className="btn btn-success btn-sm" onClick={handleImport} disabled={importing}>
                    {importing ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <CheckCircle2 size={14} />}
                    Import {importData.filter((r) => r._valid).length} Guru
                  </button>
                </div>
              </div>
              <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Baris</th>
                      <th>Nama</th>
                      <th>Email</th>
                      <th>NIP</th>
                      <th>Telepon</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importData.map((row, i) => (
                      <tr key={i} style={{ opacity: row._valid ? 1 : 0.5 }}>
                        <td>{row._row}</td>
                        <td>{row.name || <em style={{ color: 'var(--accent-danger)' }}>kosong</em>}</td>
                        <td>{row.email || <em style={{ color: 'var(--accent-danger)' }}>kosong</em>}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{row.nip || '-'}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{row.phone || '-'}</td>
                        <td>
                          {row._valid ? (
                            <span className="badge badge-success"><CheckCircle2 size={10} /> Valid</span>
                          ) : (
                            <span className="badge badge-danger"><AlertCircle size={10} /> {row._error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-bar">
            <Search size={16} className="search-icon" />
            <input
              placeholder="Cari nama, email, NIP..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              id="teacher-search"
            />
          </div>
        </div>
        <div className="toolbar-right">
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
            {filtered.length} guru
          </span>
        </div>
      </div>

      {loading ? (
        <div className="table-container">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: '56px', margin: '4px 0' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <UserX size={48} />
          <h3>Belum ada data guru</h3>
          <p>Klik tombol "Tambah Guru" atau "Import Excel" untuk menambahkan data</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>NIP</th>
                <th>Email</th>
                <th>Telepon</th>
                <th>Mata Pelajaran</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((teacher) => (
                <tr key={teacher.id}>
                  <td style={{ fontWeight: 500 }}>{teacher.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{teacher.nip || '-'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{teacher.email}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{teacher.phone || '-'}</td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: '200px' }} className="truncate">
                    {getSubjectNames(teacher.subjectIds || teacher.subjects) || '-'}
                  </td>
                  <td>
                    <span className={`badge ${teacher.isActive !== false ? 'badge-success' : 'badge-danger'}`}>
                      {teacher.isActive !== false ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-ghost btn-icon" onClick={() => open(teacher)} title="Edit">
                        <Edit size={14} />
                      </button>
                      <button className="btn btn-ghost btn-icon" onClick={() => handleToggleActive(teacher)} title={teacher.isActive !== false ? 'Nonaktifkan' : 'Aktifkan'}>
                        {teacher.isActive !== false ? <UserX size={14} /> : <UserCheck size={14} />}
                      </button>
                      <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(teacher)} title="Hapus" style={{ color: 'var(--accent-danger)' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {isOpen && (
        <div className="modal-overlay" onClick={close}>
          <motion.div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
          >
            <div className="modal-header">
              <h2>{editItem ? 'Edit Guru' : 'Tambah Guru Baru'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={close}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Nama Lengkap *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Masukkan nama lengkap" />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="guru@darulfalah.sch.id" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
                <div className="form-group">
                  <label className="form-label">NIP</label>
                  <input className="form-input" value={form.nip} onChange={(e) => setForm({ ...form, nip: e.target.value })} placeholder="Nomor Induk Pegawai" />
                </div>
                <div className="form-group">
                  <label className="form-label">Telepon</label>
                  <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="08xxxxxxxxxx" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Mata Pelajaran</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {subjects.map((subj) => {
                    const selected = form.subjectIds.includes(subj.id)
                    return (
                      <button key={subj.id} type="button" className={`badge ${selected ? 'badge-primary' : 'badge-neutral'}`}
                        style={{ cursor: 'pointer', padding: '6px 12px', fontSize: '13px' }}
                        onClick={() => {
                          setForm({
                            ...form,
                            subjectIds: selected
                              ? form.subjectIds.filter((s) => s !== subj.id)
                              : [...form.subjectIds, subj.id],
                          })
                        }}
                      >
                        {subj.name}
                      </button>
                    )
                  })}
                  {subjects.length === 0 && (
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>
                      Belum ada mata pelajaran. Tambahkan di menu Mata Pelajaran.
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={close}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : null}
                {editItem ? 'Simpan Perubahan' : 'Tambah Guru'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
