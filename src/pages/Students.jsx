import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, Edit, Trash2, Upload, Download, X, Loader2, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react'
import { getStudents, getClasses, createStudent, updateStudent, deleteStudent, bulkCreateStudents } from '@/services/firestoreService'
import { useFirestoreData, useModal, useSearch } from '@/hooks/useFirestore'
import { useDropzone } from 'react-dropzone'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'

export default function Students() {
  const { data: students, loading, refetch } = useFirestoreData(getStudents)
  const { data: classes } = useFirestoreData(getClasses)
  const { query, setQuery, filtered: searchFiltered } = useSearch(students, ['name', 'nis'])
  const { isOpen, editItem, open, close } = useModal()
  const [saving, setSaving] = useState(false)
  const [filterClass, setFilterClass] = useState('')
  const [showImporter, setShowImporter] = useState(false)
  const [importData, setImportData] = useState([])
  const [importing, setImporting] = useState(false)

  const filtered = filterClass
    ? searchFiltered.filter((s) => s.classId === filterClass)
    : searchFiltered

  const [form, setForm] = useState({
    name: '', nis: '', classId: '', gender: 'L', parentPhone: '',
  })

  useEffect(() => {
    if (editItem) {
      setForm({
        name: editItem.name || '',
        nis: editItem.nis || '',
        classId: editItem.classId || '',
        gender: editItem.gender || 'L',
        parentPhone: editItem.parentPhone || '',
      })
    } else {
      setForm({ name: '', nis: '', classId: '', gender: 'L', parentPhone: '' })
    }
  }, [editItem])

  const handleSave = async () => {
    if (!form.name || !form.nis) {
      toast.error('Nama dan NIS wajib diisi')
      return
    }
    setSaving(true)
    try {
      if (editItem) {
        await updateStudent(editItem.id, form)
        toast.success('Data siswa berhasil diperbarui')
      } else {
        await createStudent(form)
        toast.success('Siswa baru berhasil ditambahkan')
      }
      close()
      refetch()
    } catch (err) {
      toast.error('Gagal menyimpan: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (student) => {
    if (!confirm(`Yakin ingin menghapus ${student.name}?`)) return
    try {
      await deleteStudent(student.id)
      toast.success('Siswa berhasil dihapus')
      refetch()
    } catch (err) {
      toast.error('Gagal menghapus: ' + err.message)
    }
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
          nis: String(row['NIS'] || row['nis'] || '').trim(),
          gender: String(row['JK'] || row['jk'] || row['Gender'] || row['gender'] || 'L').trim().toUpperCase(),
          classId: '',
          parentPhone: String(row['Telepon Ortu'] || row['telepon_ortu'] || row['HP'] || '').trim(),
          _valid: true,
          _error: '',
        }))

        parsed.forEach((row) => {
          if (!row.name) { row._valid = false; row._error = 'Nama kosong' }
          if (!row.nis) { row._valid = false; row._error = 'NIS kosong' }
          const dup = students.find((s) => s.nis === row.nis)
          if (dup) { row._valid = false; row._error = 'NIS sudah ada' }
        })

        setImportData(parsed)
        toast.success(`${parsed.length} baris data terbaca`)
      } catch (err) {
        toast.error('Gagal membaca file: ' + err.message)
      }
    }
    reader.readAsArrayBuffer(file)
  }, [students])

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
      await bulkCreateStudents(cleaned)
      toast.success(`${cleaned.length} siswa berhasil diimport!`)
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
      ['Nama', 'NIS', 'JK', 'Telepon Ortu'],
      ['Ahmad Fauzi', '12345', 'L', '08123456789'],
      ['Siti Aminah', '12346', 'P', '08198765432'],
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Siswa')
    XLSX.writeFile(wb, 'template_import_siswa.xlsx')
  }

  const getClassName = (classId) => classes.find((c) => c.id === classId)?.name || '-'

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div>
          <h1>Data Siswa</h1>
          <p>Kelola data siswa dan import massal via Excel</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost" onClick={() => setShowImporter(!showImporter)} id="import-btn">
            <Upload size={16} /> Import Excel
          </button>
          <button className="btn btn-primary" onClick={() => open()} id="add-student-btn">
            <Plus size={16} /> Tambah Siswa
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
              Import Massal Siswa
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
              <p className="dropzone-hint">Mendukung .xlsx, .xls, .csv</p>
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
                    Import {importData.filter((r) => r._valid).length} Siswa
                  </button>
                </div>
              </div>
              <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Baris</th>
                      <th>Nama</th>
                      <th>NIS</th>
                      <th>JK</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importData.map((row, i) => (
                      <tr key={i} style={{ opacity: row._valid ? 1 : 0.5 }}>
                        <td>{row._row}</td>
                        <td>{row.name || <em style={{ color: 'var(--accent-danger)' }}>kosong</em>}</td>
                        <td>{row.nis || <em style={{ color: 'var(--accent-danger)' }}>kosong</em>}</td>
                        <td>{row.gender}</td>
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
            <input placeholder="Cari nama atau NIS..." value={query} onChange={(e) => setQuery(e.target.value)} id="student-search" />
          </div>
          <select className="form-select" value={filterClass} onChange={(e) => setFilterClass(e.target.value)} style={{ maxWidth: '180px' }}>
            <option value="">Semua Kelas</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
        <div className="toolbar-right">
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
            {filtered.length} siswa
          </span>
        </div>
      </div>

      {loading ? (
        <div>{[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '56px', margin: '4px 0' }} />)}</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <GraduationCapIcon size={48} />
          <h3>Belum ada data siswa</h3>
          <p>Tambahkan siswa secara manual atau import via Excel</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>NIS</th>
                <th>Kelas</th>
                <th>JK</th>
                <th>Telepon Ortu</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((student) => (
                <tr key={student.id}>
                  <td style={{ fontWeight: 500 }}>{student.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{student.nis}</td>
                  <td><span className="badge badge-primary">{getClassName(student.classId)}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{student.parentPhone || '-'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-ghost btn-icon" onClick={() => open(student)} title="Edit"><Edit size={14} /></button>
                      <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(student)} title="Hapus" style={{ color: 'var(--accent-danger)' }}><Trash2 size={14} /></button>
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
          <motion.div className="modal-content" onClick={(e) => e.stopPropagation()} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Siswa' : 'Tambah Siswa Baru'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={close}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Nama Lengkap *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Masukkan nama siswa" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
                <div className="form-group">
                  <label className="form-label">NIS *</label>
                  <input className="form-input" value={form.nis} onChange={(e) => setForm({ ...form, nis: e.target.value })} placeholder="Nomor Induk Siswa" />
                </div>
                <div className="form-group">
                  <label className="form-label">Jenis Kelamin</label>
                  <select className="form-select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Kelas</label>
                <select className="form-select" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                  <option value="">Pilih Kelas</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Telepon Orang Tua</label>
                <input className="form-input" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} placeholder="08xxxxxxxxxx" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={close}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                {editItem ? 'Simpan' : 'Tambah Siswa'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}

function GraduationCapIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  )
}
