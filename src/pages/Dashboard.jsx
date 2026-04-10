import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Users, GraduationCap, ClipboardCheck, FileText, TrendingUp, TrendingDown, Activity } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { getTeachers, getStudents, getClasses, getAttendance, getJournals } from '@/services/firestoreService'
import { formatDate, formatTimeAgo, formatPercentage } from '@/utils/formatters'
import { ATTENDANCE_COLORS } from '@/utils/constants'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444']

export default function Dashboard() {
  const [stats, setStats] = useState({ teachers: 0, students: 0, classes: 0, todayAttendance: 0, todayJournals: 0 })
  const [loading, setLoading] = useState(true)
  const [attendanceChart, setAttendanceChart] = useState([])
  const [pieData, setPieData] = useState([])
  const [activities, setActivities] = useState([])
  const [quickSummary, setQuickSummary] = useState({ teachersSubmitted: 0, journalsFilled: 0, avgAttendance: 0 })

  useEffect(() => {
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    setLoading(true)
    try {
      const [teachers, students, classes, allAttendance, allJournals] = await Promise.all([
        getTeachers(),
        getStudents(),
        getClasses(),
        getAttendance(),
        getJournals(),
      ])

      const activeTeachers = teachers.filter((t) => t.isActive !== false)

      // --- Compute today's stats ---
      const today = new Date().toISOString().split('T')[0]
      const todayAttendance = allAttendance.filter((a) => {
        const d = a.date?.toDate ? a.date.toDate() : new Date(a.date)
        return d.toISOString().split('T')[0] === today
      })
      const todayJournals = allJournals.filter((j) => {
        const d = j.date?.toDate ? j.date.toDate() : new Date(j.date)
        return d.toISOString().split('T')[0] === today
      })

      setStats({
        teachers: activeTeachers.length,
        students: students.length,
        classes: classes.length,
        todayAttendance: todayAttendance.length,
        todayJournals: todayJournals.length,
      })

      // --- Compute weekly attendance chart from real data ---
      const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
      const weekData = {}
      // Initialize last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const key = d.toISOString().split('T')[0]
        weekData[key] = { name: dayNames[d.getDay()], hadir: 0, total: 0 }
      }
      allAttendance.forEach((a) => {
        const d = a.date?.toDate ? a.date.toDate() : new Date(a.date)
        const key = d.toISOString().split('T')[0]
        if (weekData[key]) {
          const records = a.records || []
          weekData[key].total += records.length
          weekData[key].hadir += records.filter((r) => r.status === 'hadir').length
        }
      })
      setAttendanceChart(Object.values(weekData))

      // --- Compute pie chart from ALL attendance data ---
      let totalHadir = 0, totalSakit = 0, totalIzin = 0, totalAlpa = 0
      allAttendance.forEach((a) => {
        const records = a.records || []
        records.forEach((r) => {
          if (r.status === 'hadir') totalHadir++
          else if (r.status === 'sakit') totalSakit++
          else if (r.status === 'izin') totalIzin++
          else if (r.status === 'alpa') totalAlpa++
        })
      })
      const totalAll = totalHadir + totalSakit + totalIzin + totalAlpa
      if (totalAll > 0) {
        setPieData([
          { name: 'Hadir', value: Math.round((totalHadir / totalAll) * 100) },
          { name: 'Sakit', value: Math.round((totalSakit / totalAll) * 100) },
          { name: 'Izin', value: Math.round((totalIzin / totalAll) * 100) },
          { name: 'Alpa', value: Math.round((totalAlpa / totalAll) * 100) },
        ])
      } else {
        setPieData([
          { name: 'Hadir', value: 0 },
          { name: 'Sakit', value: 0 },
          { name: 'Izin', value: 0 },
          { name: 'Alpa', value: 0 },
        ])
      }

      // --- Compute quick summary ---
      const uniqueTeachersToday = new Set(todayAttendance.map((a) => a.teacherId))
      const avgPct = totalAll > 0 ? Math.round((totalHadir / totalAll) * 100) : 0
      setQuickSummary({
        teachersSubmitted: uniqueTeachersToday.size,
        journalsFilled: todayJournals.length,
        avgAttendance: avgPct,
      })

      // --- Build real activities from recent attendance & journals ---
      const getTeacherNameById = (id) => activeTeachers.find((t) => t.id === id)?.name || 'Guru'
      const getClassNameById = (id) => classes.find((c) => c.id === id)?.name || 'Kelas'

      const recentActivities = []
      // Add attendance activities
      allAttendance.slice(0, 5).forEach((a) => {
        const records = a.records || []
        const hadirCount = records.filter((r) => r.status === 'hadir').length
        recentActivities.push({
          teacher: getTeacherNameById(a.teacherId),
          action: `mengisi absensi (${hadirCount}/${records.length} hadir)`,
          class: getClassNameById(a.classId),
          time: a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt),
          online: true,
        })
      })
      // Add journal activities
      allJournals.slice(0, 5).forEach((j) => {
        recentActivities.push({
          teacher: getTeacherNameById(j.teacherId),
          action: 'mengisi jurnal mengajar',
          class: getClassNameById(j.classId),
          time: j.createdAt?.toDate ? j.createdAt.toDate() : new Date(j.createdAt),
          online: true,
        })
      })
      // Sort by time descending
      recentActivities.sort((a, b) => (b.time || 0) - (a.time || 0))
      setActivities(recentActivities.slice(0, 8))
    } catch (err) {
      console.error('Dashboard load error:', err)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Guru Aktif', value: stats.teachers, icon: Users, color: 'var(--accent-primary)', bg: 'var(--accent-primary-muted)' },
    { label: 'Total Siswa', value: stats.students, icon: GraduationCap, color: 'var(--accent-success)', bg: 'var(--accent-success-muted)' },
    { label: 'Jumlah Kelas', value: stats.classes, icon: ClipboardCheck, color: 'var(--accent-info)', bg: 'var(--accent-info-muted)' },
    { label: 'Jurnal Hari Ini', value: stats.todayJournals, icon: FileText, color: 'var(--accent-warning)', bg: 'var(--accent-warning-muted)' },
  ]

  if (loading) {
    return (
      <div>
        <div className="page-header"><div><h1>Dashboard</h1><p>Selamat datang di Sistem Manajemen Guru</p></div></div>
        <div className="dashboard-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: '100px', borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      <motion.div variants={fadeUp} className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Selamat datang di Sistem Manajemen Guru — {formatDate(new Date(), 'EEEE, dd MMMM yyyy')}</p>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="dashboard-grid">
        {statCards.map((card) => (
          <motion.div key={card.label} variants={fadeUp} className="stat-card">
            <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
              <card.icon size={22} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <motion.div variants={fadeUp} className="dashboard-charts">
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Tren Kehadiran 7 Hari Terakhir</h3>
            <span className="badge badge-success">
              <TrendingUp size={12} /> Live
            </span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={attendanceChart} barCategoryGap="20%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                }}
              />
              <Bar dataKey="hadir" fill="#16a34a" radius={[6, 6, 0, 0]} name="Hadir" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Distribusi Kehadiran</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={entry.name} fill={PIE_COLORS[index]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap', marginTop: '8px' }}>
            {pieData.map((item, i) => (
              <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: PIE_COLORS[i] }} />
                {item.name} ({item.value}%)
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Activity Feed */}
      <motion.div variants={fadeUp} className="dashboard-bottom">
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">
              <Activity size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Aktivitas Terkini
            </h3>
          </div>
          <div className="activity-feed">
            {activities.map((act, i) => (
              <div key={i} className="activity-item">
                <div className={`activity-dot ${act.online ? 'online' : 'offline'}`} />
                <div>
                  <div className="activity-text">
                    <strong>{act.teacher}</strong> {act.action} {act.class && `di ${act.class}`}
                  </div>
                  <div className="activity-time">{formatTimeAgo(act.time)}</div>
                </div>
              </div>
            ))}
            {activities.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', padding: '16px', textAlign: 'center' }}>
                Belum ada aktivitas hari ini
              </p>
            )}
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Ringkasan Cepat</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { label: 'Guru sudah absen hari ini', value: quickSummary.teachersSubmitted + '/' + stats.teachers, pct: stats.teachers > 0 ? Math.round((quickSummary.teachersSubmitted / stats.teachers) * 100) : 0 },
              { label: 'Jurnal terisi hari ini', value: quickSummary.journalsFilled + '/' + stats.teachers, pct: stats.teachers > 0 ? Math.round((quickSummary.journalsFilled / stats.teachers) * 100) : 0 },
              { label: 'Kehadiran rata-rata', value: quickSummary.avgAttendance + '%', pct: quickSummary.avgAttendance },
            ].map((item) => (
              <div key={item.label} style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{item.value}</span>
                </div>
                <div style={{ height: '4px', background: 'var(--bg-tertiary)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${item.pct}%`,
                    background: item.pct > 70 ? 'var(--accent-success)' : item.pct > 40 ? 'var(--accent-warning)' : 'var(--accent-danger)',
                    borderRadius: '2px',
                    transition: 'width 0.6s ease',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

