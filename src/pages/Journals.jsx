import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, Search, Eye, X, CheckCircle2, Calendar } from 'lucide-react'
import { getJournals, updateJournal, getTeachers, getClasses, getSubjects } from '@/services/firestoreService'
import { useFirestoreData, useSearch } from '@/hooks/useFirestore'
import { formatDate, formatDateTime, truncateText } from '@/utils/formatters'
import toast from 'react-hot-toast'

export default function Journals() {
  const { data: journals, loading, refetch } = useFirestoreData(getJournals)
  const { data: teachers } = useFirestoreData(getTeachers)
  const { data: classes } = useFirestoreData(getClasses)
  const { data: subjects } = useFirestoreData(getSubjects)
  const [selectedJournal, setSelectedJournal] = useState(null)
  const [filterTeacher, setFilterTeacher] = useState('')

  const getTeacherName = (id) => teachers.find((t) => t.id === id)?.name || '-'
  const getClassName = (id) => classes.find((c) => c.id === id)?.name || '-'
  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || '-'

  const filtered = filterTeacher
    ? journals.filter((j) => j.teacherId === filterTeacher)
    : journals

  const handleVerify = async (journal) => {
    try {
      await updateJournal(journal.id, { verified: true, verifiedAt: new Date() })
      toast.success('Jurnal diverifikasi ✓')
      refetch()
      if (selectedJournal?.id === journal.id) {
        setSelectedJournal({ ...journal, verified: true })
      }
    } catch (err) {
      toast.error('Gagal: ' + err.message)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div><h1>Jurnal Mengajar</h1><p>Verifikasi dan pantau jurnal mengajar guru</p></div>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <select className="form-select" value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)} style={{ maxWidth: '220px' }}>
            <option value="">Semua Guru</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="toolbar-right">
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
            {filtered.length} jurnal
          </span>
        </div>
      </div>

      {loading ? (
        <div>{[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '56px', margin: '4px 0' }} />)}</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <FileText size={48} /><h3>Belum ada jurnal mengajar</h3><p>Jurnal akan muncul saat guru mengisi melalui aplikasi mobile</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Guru</th>
                <th>Kelas</th>
                <th>Mata Pelajaran</th>
                <th>Ringkasan Materi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((journal) => (
                <tr key={journal.id}>
                  <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{formatDate(journal.date)}</td>
                  <td style={{ fontWeight: 500 }}>{getTeacherName(journal.teacherId)}</td>
                  <td><span className="badge badge-primary">{getClassName(journal.classId)}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{getSubjectName(journal.subjectId)}</td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: '250px' }} className="truncate">{truncateText(journal.material, 60)}</td>
                  <td>
                    {journal.verified ? (
                      <span className="badge badge-success"><CheckCircle2 size={10} /> Verified</span>
                    ) : (
                      <span className="badge badge-warning">Belum</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setSelectedJournal(journal)}>
                        <Eye size={14} />
                      </button>
                      {!journal.verified && (
                        <button className="btn btn-success btn-sm" onClick={() => handleVerify(journal)}>
                          <CheckCircle2 size={14} /> Verifikasi
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selectedJournal && (
        <div className="modal-overlay" onClick={() => setSelectedJournal(null)}>
          <motion.div className="modal-content" onClick={(e) => e.stopPropagation()} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ maxWidth: '580px' }}>
            <div className="modal-header">
              <h2>Detail Jurnal Mengajar</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedJournal(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Guru</span><div style={{ fontWeight: 500 }}>{getTeacherName(selectedJournal.teacherId)}</div></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Tanggal</span><div style={{ fontWeight: 500 }}>{formatDate(selectedJournal.date, 'EEEE, dd MMMM yyyy')}</div></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Kelas</span><div style={{ fontWeight: 500 }}>{getClassName(selectedJournal.classId)}</div></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Mata Pelajaran</span><div style={{ fontWeight: 500 }}>{getSubjectName(selectedJournal.subjectId)}</div></div>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Ringkasan Materi</span>
                <div style={{ marginTop: '4px', padding: 'var(--spacing-lg)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-sm)', lineHeight: 1.7 }}>
                  {selectedJournal.material || 'Tidak ada catatan materi'}
                </div>
              </div>
              {selectedJournal.notes && (
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Catatan Tambahan</span>
                  <div style={{ marginTop: '4px', padding: 'var(--spacing-lg)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-sm)', lineHeight: 1.7 }}>
                    {selectedJournal.notes}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {selectedJournal.verified ? (
                  <span className="badge badge-success" style={{ padding: '8px 16px' }}><CheckCircle2 size={14} /> Sudah Diverifikasi</span>
                ) : (
                  <button className="btn btn-success" onClick={() => { handleVerify(selectedJournal); setSelectedJournal(null) }}>
                    <CheckCircle2 size={16} /> Verifikasi Jurnal Ini
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
