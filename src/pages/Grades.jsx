import { useState } from 'react'
import { motion } from 'framer-motion'
import { Award, Download, Calendar, Filter, X } from 'lucide-react'
import { getGradesByClass, getClasses, getSubjects, getStudents } from '@/services/firestoreService'
import { useFirestoreData } from '@/hooks/useFirestore'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'

// Helper to format a Firestore Timestamp or JS Date to a readable date string
const formatDate = (dateVal) => {
  if (!dateVal) return '-'
  // Firestore Timestamp has .toDate() method
  const d = dateVal.toDate ? dateVal.toDate() : new Date(dateVal)
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

// Helper to get YYYY-MM-DD string from Firestore date for comparison
const toDateString = (dateVal) => {
  if (!dateVal) return ''
  const d = dateVal.toDate ? dateVal.toDate() : new Date(dateVal)
  return d.toISOString().split('T')[0]
}

export default function Grades() {
  const { data: classes } = useFirestoreData(getClasses)
  const { data: subjects } = useFirestoreData(getSubjects)
  const { data: students } = useFirestoreData(getStudents)
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')
  const [grades, setGrades] = useState([])
  const [loading, setLoading] = useState(false)

  // Date filter states
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const loadGrades = async () => {
    if (!selectedClass || !selectedSubject) return
    setLoading(true)
    try {
      const data = await getGradesByClass(selectedClass, selectedSubject)
      setGrades(data)
    } catch (err) {
      toast.error('Gagal memuat nilai: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // Apply date filter on the loaded grades
  const filteredGrades = grades.filter((g) => {
    if (!dateFrom && !dateTo) return true
    const gDate = toDateString(g.date || g.createdAt)
    if (!gDate) return true
    if (dateFrom && gDate < dateFrom) return false
    if (dateTo && gDate > dateTo) return false
    return true
  })

  const classStudents = students.filter((s) => s.classId === selectedClass)
  const selectedSubjectData = subjects.find((s) => s.id === selectedSubject)

  // Derive categories from filtered grade data
  const derivedCategories = [...new Set(filteredGrades.map((g) => g.category).filter(Boolean))]

  const getGrade = (studentId, category) => {
    return filteredGrades.find((g) => g.studentId === studentId && g.category === category)
  }

  const clearDateFilter = () => {
    setDateFrom('')
    setDateTo('')
  }

  const hasDateFilter = dateFrom || dateTo

  const exportToExcel = () => {
    if (!classStudents.length) return
    const className = classes.find((c) => c.id === selectedClass)?.name || ''
    const subjectName = selectedSubjectData?.name || ''

    // Build a descriptive date range string for filename
    let dateLabel = ''
    if (dateFrom && dateTo) {
      dateLabel = `_${dateFrom}_sd_${dateTo}`
    } else if (dateFrom) {
      dateLabel = `_dari_${dateFrom}`
    } else if (dateTo) {
      dateLabel = `_sampai_${dateTo}`
    } else {
      dateLabel = `_semua`
    }

    const rows = classStudents.map((student) => {
      const row = { 'Nama': student.name, 'NIS': student.nis }
      derivedCategories.forEach((cat) => {
        const g = getGrade(student.id, cat)
        row[cat] = g ? g.score : '-'
        // Add date column for each category
        row[`Tanggal ${cat}`] = g ? formatDate(g.date || g.createdAt) : '-'
      })
      // Calculate average
      let totalScore = 0, count = 0
      derivedCategories.forEach((cat) => {
        const g = getGrade(student.id, cat)
        if (g) { totalScore += g.score; count++ }
      })
      row['Rata-rata'] = count > 0 ? Math.round(totalScore / count) : '-'
      return row
    })

    const ws = XLSX.utils.json_to_sheet(rows)

    // Auto-fit column widths
    const colWidths = Object.keys(rows[0] || {}).map((key) => ({
      wch: Math.max(key.length + 2, ...rows.map((r) => String(r[key] || '').length + 2))
    }))
    ws['!cols'] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Nilai')
    XLSX.writeFile(wb, `Nilai_${className}_${subjectName}${dateLabel}.xlsx`)
    toast.success('File Excel berhasil diunduh')
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div><h1>Nilai</h1><p>Lihat dan export nilai siswa per kelas dan mata pelajaran</p></div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 'var(--spacing-2xl)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 'var(--spacing-lg)', alignItems: 'end' }}>
          <div className="form-group">
            <label className="form-label">Kelas</label>
            <select className="form-select" value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); setGrades([]) }}>
              <option value="">Pilih Kelas</option>
              {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Mata Pelajaran</label>
            <select className="form-select" value={selectedSubject} onChange={(e) => { setSelectedSubject(e.target.value); setGrades([]) }}>
              <option value="">Pilih Mapel</option>
              {subjects.map((subj) => <option key={subj.id} value={subj.id}>{subj.name}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-primary" onClick={loadGrades} disabled={!selectedClass || !selectedSubject}>
              Tampilkan
            </button>
          </div>
        </div>

        {/* Date Filter Row — shown after grades are loaded */}
        {grades.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-md)',
            marginTop: 'var(--spacing-lg)',
            paddingTop: 'var(--spacing-lg)',
            borderTop: '1px solid var(--border-color)',
            flexWrap: 'wrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 500 }}>
              <Calendar size={16} />
              <span>Filter Tanggal:</span>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <input
                type="date"
                className="form-input"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                style={{ padding: '6px 12px', fontSize: '0.875rem' }}
              />
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>s/d</span>
            <div className="form-group" style={{ margin: 0 }}>
              <input
                type="date"
                className="form-input"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                style={{ padding: '6px 12px', fontSize: '0.875rem' }}
              />
            </div>
            {hasDateFilter && (
              <button
                className="btn btn-ghost"
                onClick={clearDateFilter}
                style={{ padding: '6px 10px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <X size={14} /> Reset
              </button>
            )}

            <div style={{ marginLeft: 'auto' }}>
              <button className="btn btn-ghost" onClick={exportToExcel} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Download size={16} /> Export Excel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Summary Badge */}
      {grades.length > 0 && (
        <div style={{
          display: 'flex',
          gap: 'var(--spacing-md)',
          marginBottom: 'var(--spacing-lg)',
          flexWrap: 'wrap',
        }}>
          <div style={{
            padding: '8px 16px',
            background: 'var(--bg-secondary)',
            borderRadius: '8px',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            fontWeight: 500,
          }}>
            Total Data: <strong style={{ color: 'var(--text-primary)' }}>{filteredGrades.length}</strong> dari {grades.length} nilai
          </div>
          {hasDateFilter && (
            <div style={{
              padding: '8px 16px',
              background: 'var(--accent-primary-bg, rgba(59, 130, 246, 0.1))',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: 'var(--accent-primary, #3b82f6)',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <Filter size={14} />
              Filter aktif: {dateFrom || '...'} s/d {dateTo || '...'}
            </div>
          )}
        </div>
      )}

      {/* Grade Matrix */}
      {selectedClass && selectedSubject && (
        loading ? (
          <div>{[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '48px', margin: '4px 0' }} />)}</div>
        ) : classStudents.length === 0 ? (
          <div className="empty-state">
            <Award size={48} /><h3>Tidak ada siswa di kelas ini</h3>
          </div>
        ) : derivedCategories.length === 0 ? (
          <div className="empty-state">
            <Award size={48} /><h3>Belum ada data nilai{hasDateFilter ? ' pada rentang tanggal ini' : ''}</h3>
            <p>{hasDateFilter ? 'Coba ubah filter tanggal atau reset filter' : 'Nilai akan muncul saat guru mengisi melalui aplikasi mobile'}</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama Siswa</th>
                  <th>NIS</th>
                  {derivedCategories.map((cat) => (
                    <th key={cat} style={{ textAlign: 'center' }}>{cat}</th>
                  ))}
                  <th style={{ textAlign: 'center' }}>Tanggal</th>
                  <th style={{ textAlign: 'center' }}>Rata-rata</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.map((student, idx) => {
                  let totalScore = 0, count = 0
                  // Collect the latest submission date for this student
                  let latestDate = null
                  derivedCategories.forEach((cat) => {
                    const g = getGrade(student.id, cat)
                    if (g) {
                      totalScore += g.score
                      count++
                      const gd = g.date || g.createdAt
                      if (gd) {
                        const d = gd.toDate ? gd.toDate() : new Date(gd)
                        if (!latestDate || d > latestDate) latestDate = d
                      }
                    }
                  })
                  const avg = count > 0 ? Math.round(totalScore / count) : '-'

                  return (
                    <tr key={student.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                      <td style={{ fontWeight: 500 }}>{student.name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{student.nis}</td>
                      {derivedCategories.map((cat) => {
                        const g = getGrade(student.id, cat)
                        return (
                          <td key={cat} style={{ textAlign: 'center' }}>
                            {g ? (
                              <span style={{ fontWeight: 500, color: g.score >= 75 ? 'var(--accent-success)' : g.score >= 60 ? 'var(--accent-warning)' : 'var(--accent-danger)' }}>
                                {g.score}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>-</span>
                            )}
                          </td>
                        )
                      })}
                      <td style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        {latestDate ? latestDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: typeof avg === 'number' && avg >= 75 ? 'var(--accent-success)' : typeof avg === 'number' ? 'var(--accent-warning)' : 'var(--text-muted)' }}>
                        {avg}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {!selectedClass && !selectedSubject && (
        <div className="empty-state">
          <Award size={48} /><h3>Pilih Kelas & Mata Pelajaran</h3><p>Pilih kelas dan mata pelajaran di atas untuk melihat tabel nilai</p>
        </div>
      )}
    </motion.div>
  )
}
