import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ClipboardCheck, Calendar, Eye, X, CheckCircle, Users } from 'lucide-react'
import { 
  getAttendance, getDailyAttendance, getTeacherAttendance, 
  createDailyAttendance, updateDailyAttendance,
  createTeacherAttendance, updateTeacherAttendance,
  getTeachers, getClasses, getSubjects, getStudents 
} from '@/services/firestoreService'
import { useFirestoreData } from '@/hooks/useFirestore'
import { formatDate } from '@/utils/formatters'
import { ATTENDANCE_LABELS, ATTENDANCE_BADGE_CLASS } from '@/utils/constants'
import toast from 'react-hot-toast'

export default function Attendance() {
  const [activeTab, setActiveTab] = useState('siswa_harian') // 'siswa_harian', 'guru_harian', 'mapel'
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0])

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div>
          <h1>Monitoring Absensi</h1>
          <p>Kelola kehadiran harian untuk siswa dan guru secara keseluruhan</p>
        </div>
        <div className="page-actions">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={16} style={{ color: 'var(--text-muted)' }} />
            <input 
              type="date" 
              className="form-input" 
              value={filterDate} 
              onChange={(e) => setFilterDate(e.target.value)}
              style={{ width: '180px' }} 
              id="attendance-date" 
            />
          </div>
        </div>
      </div>

      <div className="tabs" style={{ display: 'flex', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-lg)', borderBottom: '1px solid var(--border-color)', paddingBottom: 'var(--spacing-md)' }}>
        <button className={`btn ${activeTab === 'siswa_harian' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('siswa_harian')}>
          Absensi Harian Siswa
        </button>
        <button className={`btn ${activeTab === 'guru_harian' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('guru_harian')}>
          Absensi Harian Guru
        </button>
        <button className={`btn ${activeTab === 'mapel' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('mapel')}>
          Absensi Mapel (Oleh Guru)
        </button>
      </div>

      {activeTab === 'siswa_harian' && <DailyStudentAttendance filterDate={filterDate} />}
      {activeTab === 'guru_harian' && <DailyTeacherAttendance filterDate={filterDate} />}
      {activeTab === 'mapel' && <SubjectAttendance filterDate={filterDate} />}
    </motion.div>
  )
}

function DailyStudentAttendance({ filterDate }) {
  const { data: students } = useFirestoreData(getStudents)
  const { data: dailyAttendance, loading, refetch } = useFirestoreData(getDailyAttendance)
  const { data: classes } = useFirestoreData(getClasses)
  const [saving, setSaving] = useState(false)

  const currentRecord = dailyAttendance.find(a => {
    const d = a.date?.toDate ? a.date.toDate() : new Date(a.date)
    return d.toISOString().split('T')[0] === filterDate
  })

  // Map students to their status
  const attendanceMap = new Map()
  if (currentRecord && currentRecord.records) {
    currentRecord.records.forEach(r => attendanceMap.set(r.studentId, r.status))
  }

  const markAllPresent = async () => {
    setSaving(true)
    try {
      const records = students.map(s => ({
        studentId: s.id,
        status: 'hadir'
      }))

      if (currentRecord) {
        await updateDailyAttendance(currentRecord.id, { records })
        toast.success("Berhasil mengupdate seluruh siswa menjadi Hadir")
      } else {
        await createDailyAttendance({
          date: new Date(filterDate),
          records
        })
        toast.success("Berhasil menyimpan absensi awal: Semua Hadir")
      }
      refetch()
    } catch (e) {
      toast.error("Gagal menyimpan absensi")
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (studentId, status) => {
    try {
      let records = currentRecord ? [...currentRecord.records] : []
      const existingIdx = records.findIndex(r => r.studentId === studentId)
      if (existingIdx !== -1) {
        records[existingIdx].status = status
      } else {
        records.push({ studentId, status })
      }

      if (currentRecord) {
        await updateDailyAttendance(currentRecord.id, { records })
      } else {
        await createDailyAttendance({
          date: new Date(filterDate),
          records
        })
      }
      refetch()
    } catch (e) {
      toast.error("Gagal update status")
    }
  }

  if (loading) return <div>Loading...</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
        <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>Daftar Kehadiran Siswa</h3>
        <button className="btn btn-success" onClick={markAllPresent} disabled={saving || students.length === 0}>
          <CheckCircle size={18} /> Hadir Semua
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Nama Siswa</th>
              <th>Kelas</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr><td colSpan="4" className="text-center text-muted" style={{ padding: '32px' }}>Belum ada data siswa</td></tr>
            ) : (
              students.map(s => {
                const status = attendanceMap.get(s.id) || '-'
                const className = classes.find(c => c.id === s.classId)?.name || '-'
                return (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td>{className}</td>
                    <td>
                      <span className={`badge ${status !== '-' ? ATTENDANCE_BADGE_CLASS[status] : 'badge-neutral'}`}>
                        {status !== '-' ? ATTENDANCE_LABELS[status] : 'Belum Absen'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button 
                          className={`btn btn-sm ${status === 'hadir' ? 'btn-success' : 'btn-outline'}`} 
                          onClick={() => changeStatus(s.id, 'hadir')}
                        >Hadir</button>
                        <button 
                          className={`btn btn-sm ${status === 'sakit' ? 'btn-info' : 'btn-outline'}`} 
                          onClick={() => changeStatus(s.id, 'sakit')}
                        >Sakit</button>
                        <button 
                          className={`btn btn-sm ${status === 'izin' ? 'btn-warning' : 'btn-outline'}`} 
                          onClick={() => changeStatus(s.id, 'izin')}
                        >Izin</button>
                        <button 
                          className={`btn btn-sm ${status === 'alpa' ? 'btn-danger' : 'btn-outline'}`} 
                          onClick={() => changeStatus(s.id, 'alpa')}
                        >Alpa</button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function DailyTeacherAttendance({ filterDate }) {
  const { data: teachers } = useFirestoreData(getTeachers)
  const { data: teacherAttendance, loading, refetch } = useFirestoreData(getTeacherAttendance)
  const [saving, setSaving] = useState(false)

  const currentRecord = teacherAttendance.find(a => {
    const d = a.date?.toDate ? a.date.toDate() : new Date(a.date)
    return d.toISOString().split('T')[0] === filterDate
  })

  const attendanceMap = new Map()
  if (currentRecord && currentRecord.records) {
    currentRecord.records.forEach(r => attendanceMap.set(r.teacherId, r.status))
  }

  const markAllPresent = async () => {
    setSaving(true)
    try {
      const records = teachers.map(t => ({
        teacherId: t.id,
        status: 'hadir'
      }))

      if (currentRecord) {
        await updateTeacherAttendance(currentRecord.id, { records })
        toast.success("Berhasil mengupdate seluruh guru menjadi Hadir")
      } else {
        await createTeacherAttendance({
          date: new Date(filterDate),
          records
        })
        toast.success("Berhasil menyimpan absensi awal: Semua Hadir")
      }
      refetch()
    } catch (e) {
      toast.error("Gagal menyimpan absensi")
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (teacherId, status) => {
    try {
      let records = currentRecord ? [...currentRecord.records] : []
      const existingIdx = records.findIndex(r => r.teacherId === teacherId)
      if (existingIdx !== -1) {
        records[existingIdx].status = status
      } else {
        records.push({ teacherId, status })
      }

      if (currentRecord) {
        await updateTeacherAttendance(currentRecord.id, { records })
      } else {
        await createTeacherAttendance({
          date: new Date(filterDate),
          records
        })
      }
      refetch()
    } catch (e) {
      toast.error("Gagal update status")
    }
  }

  if (loading) return <div>Loading...</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
        <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>Daftar Kehadiran Guru</h3>
        <button className="btn btn-success" onClick={markAllPresent} disabled={saving || teachers.length === 0}>
          <CheckCircle size={18} /> Hadir Semua
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Nama Guru</th>
              <th>NIP/Identitas</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {teachers.length === 0 ? (
              <tr><td colSpan="4" className="text-center text-muted" style={{ padding: '32px' }}>Belum ada data guru</td></tr>
            ) : (
              teachers.map(t => {
                const status = attendanceMap.get(t.id) || '-'
                return (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 500 }}>{t.name}</td>
                    <td>{t.nip || '-'}</td>
                    <td>
                      <span className={`badge ${status !== '-' ? ATTENDANCE_BADGE_CLASS[status] : 'badge-neutral'}`}>
                        {status !== '-' ? ATTENDANCE_LABELS[status] : 'Belum Absen'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button 
                          className={`btn btn-sm ${status === 'hadir' ? 'btn-success' : 'btn-outline'}`} 
                          onClick={() => changeStatus(t.id, 'hadir')}
                        >Hadir</button>
                        <button 
                          className={`btn btn-sm ${status === 'sakit' ? 'btn-info' : 'btn-outline'}`} 
                          onClick={() => changeStatus(t.id, 'sakit')}
                        >Sakit</button>
                        <button 
                          className={`btn btn-sm ${status === 'izin' ? 'btn-warning' : 'btn-outline'}`} 
                          onClick={() => changeStatus(t.id, 'izin')}
                        >Izin</button>
                        <button 
                          className={`btn btn-sm ${status === 'alpa' ? 'btn-danger' : 'btn-outline'}`} 
                          onClick={() => changeStatus(t.id, 'alpa')}
                        >Alpa</button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SubjectAttendance({ filterDate }) {
  const { data: attendance, loading } = useFirestoreData(getAttendance)
  const { data: teachers } = useFirestoreData(getTeachers)
  const { data: classes } = useFirestoreData(getClasses)
  const { data: subjects } = useFirestoreData(getSubjects)
  const { data: students } = useFirestoreData(getStudents)
  const [selectedRecord, setSelectedRecord] = useState(null)

  const filteredAttendance = attendance.filter((a) => {
    if (!filterDate) return true
    const aDate = a.date?.toDate ? a.date.toDate() : new Date(a.date)
    return aDate.toISOString().split('T')[0] === filterDate
  })

  // Summary counts
  let hadir = 0, sakit = 0, izin = 0, alpa = 0
  filteredAttendance.forEach(a => {
    (a.records || []).forEach(r => {
      if (r.status === 'hadir') hadir++
      else if (r.status === 'sakit') sakit++
      else if (r.status === 'izin') izin++
      else if (r.status === 'alpa') alpa++
    })
  })

  const statusCards = [
    { label: 'Hadir', value: hadir, color: 'var(--accent-success)', bg: 'var(--accent-success-muted)' },
    { label: 'Sakit', value: sakit, color: 'var(--accent-info)', bg: 'var(--accent-info-muted)' },
    { label: 'Izin', value: izin, color: 'var(--accent-warning)', bg: 'var(--accent-warning-muted)' },
    { label: 'Alpa', value: alpa, color: 'var(--accent-danger)', bg: 'var(--accent-danger-muted)' },
  ]

  const getTeacherName = (id) => teachers.find((t) => t.id === id)?.name || '-'
  const getClassName = (id) => classes.find((c) => c.id === id)?.name || '-'
  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || '-'
  const getStudentName = (id) => students.find((s) => s.id === id)?.name || id

  return (
    <div>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--spacing-lg)', marginBottom: 'var(--spacing-2xl)' }}>
        {statusCards.map((card) => (
          <div key={card.label} className="stat-card">
            <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
              <ClipboardCheck size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value" style={{ color: card.color }}>{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ fontSize: 'var(--font-size-base)', fontWeight: 600, marginBottom: 'var(--spacing-lg)' }}>
        Daftar Absensi Mapel
      </h3>

      {loading ? (
        <div>{[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '80px', margin: '8px 0' }} />)}</div>
      ) : filteredAttendance.length === 0 ? (
        <div className="empty-state">
          <ClipboardCheck size={48} />
          <h3>Belum ada data absensi</h3>
          <p>Data absensi akan muncul saat guru mengisi melalui aplikasi mobile</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--spacing-md)' }}>
          {filteredAttendance.map((record) => {
            const records = record.records || []
            const hadirCount = records.filter((r) => r.status === 'hadir').length
            return (
              <motion.div key={record.id} className="card card-hover" style={{ padding: 'var(--spacing-lg)' }}
                whileHover={{ scale: 1.005 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-lg)' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--accent-primary-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                      <ClipboardCheck size={22} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, marginBottom: '2px' }}>
                        {getClassName(record.classId)} — {getSubjectName(record.subjectId)}
                      </div>
                      <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                        {getTeacherName(record.teacherId)} • {hadirCount}/{records.length} hadir
                      </div>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => setSelectedRecord(record)}>
                    <Eye size={14} /> Detail
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div className="modal-overlay" onClick={() => setSelectedRecord(null)}>
          <motion.div className="modal-content" onClick={(e) => e.stopPropagation()} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Detail Absensi</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedRecord(null)}><X size={18} /></button>
            </div>
            <div className="modal-body" style={{ gap: 'var(--spacing-md)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-md)' }}>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Guru</span><div style={{ fontWeight: 500 }}>{getTeacherName(selectedRecord.teacherId)}</div></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Kelas</span><div style={{ fontWeight: 500 }}>{getClassName(selectedRecord.classId)}</div></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Mata Pelajaran</span><div style={{ fontWeight: 500 }}>{getSubjectName(selectedRecord.subjectId)}</div></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>Tanggal</span><div style={{ fontWeight: 500 }}>{formatDate(selectedRecord.date)}</div></div>
              </div>
              <div className="table-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                <table className="data-table">
                  <thead style={{ position: 'sticky', top: 0, background: 'white' }}>
                    <tr><th>Siswa</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {(selectedRecord.records || []).map((r, i) => (
                      <tr key={i}>
                        <td>{getStudentName(r.studentId)}</td>
                        <td><span className={`badge ${ATTENDANCE_BADGE_CLASS[r.status] || 'badge-neutral'}`}>{ATTENDANCE_LABELS[r.status] || r.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
