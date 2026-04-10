import { useState } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, Download, FileText, FileSpreadsheet, Calendar, Loader2 } from 'lucide-react'
import { getAttendance, getDailyAttendance, getTeacherAttendance, getJournals, getGrades, getTeachers, getClasses, getSubjects, getStudents } from '@/services/firestoreService'
import { useFirestoreData } from '@/hooks/useFirestore'
import { formatDate } from '@/utils/formatters'
import { ATTENDANCE_LABELS, REPORT_TYPES, PERIOD_OPTIONS } from '@/utils/constants'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'

export default function Reports() {
  const { data: teachers } = useFirestoreData(getTeachers)
  const { data: classes } = useFirestoreData(getClasses)
  const { data: subjects } = useFirestoreData(getSubjects)
  const { data: students } = useFirestoreData(getStudents)
  const [reportType, setReportType] = useState('attendance')
  const [period, setPeriod] = useState('monthly')
  const [selectedClass, setSelectedClass] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [generating, setGenerating] = useState(false)

  const getTeacherName = (id) => teachers.find((t) => t.id === id)?.name || '-'
  const getClassName = (id) => classes.find((c) => c.id === id)?.name || '-'
  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || '-'
  const getStudentName = (id) => students.find((s) => s.id === id)?.name || id

  // Helper: filter data by date range and class
  const filterByDateAndClass = (items, dateField = 'date') => {
    let filtered = [...items]
    if (selectedClass) {
      filtered = filtered.filter((item) => item.classId === selectedClass)
    }
    if (dateFrom) {
      const from = new Date(dateFrom)
      from.setHours(0, 0, 0, 0)
      filtered = filtered.filter((item) => {
        const d = item[dateField]?.toDate ? item[dateField].toDate() : new Date(item[dateField])
        return d >= from
      })
    }
    if (dateTo) {
      const to = new Date(dateTo)
      to.setHours(23, 59, 59, 999)
      filtered = filtered.filter((item) => {
        const d = item[dateField]?.toDate ? item[dateField].toDate() : new Date(item[dateField])
        return d <= to
      })
    }
    return filtered
  }

  const generatePDF = async () => {
    setGenerating(true)
    try {
      const doc = new jsPDF()
      const reportLabel = REPORT_TYPES.find((r) => r.value === reportType)?.label || ''

      doc.setFontSize(16)
      doc.text('SMP Plus Darul Falah', 105, 15, { align: 'center' })
      doc.setFontSize(12)
      doc.text(`Laporan ${reportLabel}`, 105, 23, { align: 'center' })
      doc.setFontSize(9)
      doc.text(`Dicetak: ${formatDate(new Date(), 'dd MMMM yyyy, HH:mm')}`, 105, 30, { align: 'center' })
      if (dateFrom || dateTo) {
        doc.text(`Periode: ${dateFrom || '...'} s/d ${dateTo || '...'}`, 105, 35, { align: 'center' })
      }
      if (selectedClass) {
        const cn = getClassName(selectedClass)
        doc.text(`Kelas: ${cn}`, 105, dateFrom || dateTo ? 40 : 35, { align: 'center' })
      }

      doc.line(14, 43, 196, 43)

      if (reportType === 'attendance') {
        const attendance = await getAttendance()
        const filtered = filterByDateAndClass(attendance)
        const rows = []

        filtered.forEach((a) => {
          (a.records || []).forEach((r) => {
            rows.push([
              formatDate(a.date),
              getClassName(a.classId),
              getSubjectName(a.subjectId),
              getTeacherName(a.teacherId),
              getStudentName(r.studentId),
              ATTENDANCE_LABELS[r.status] || r.status,
            ])
          })
        })

        autoTable(doc, {
          startY: 47,
          head: [['Tanggal', 'Kelas', 'Mapel', 'Guru', 'Siswa', 'Status']],
          body: rows.length > 0 ? rows : [['Tidak ada data', '', '', '', '', '']],
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [99, 102, 241] },
        })
      } else if (reportType === 'daily_attendance') {
        const dailyAtt = await getDailyAttendance()
        const filtered = filterByDateAndClass(dailyAtt)
        const rows = []
        filtered.forEach((a) => {
          (a.records || []).forEach((r) => {
            const st = students.find((s) => s.id === r.studentId)
            if (selectedClass && st?.classId !== selectedClass) return;
            rows.push([
              formatDate(a.date),
              getStudentName(r.studentId),
              st ? getClassName(st.classId) : '-',
              ATTENDANCE_LABELS[r.status] || r.status,
            ])
          })
        })

        autoTable(doc, {
          startY: 47,
          head: [['Tanggal', 'Siswa', 'Kelas', 'Status Kehadiran']],
          body: rows.length > 0 ? rows : [['Tidak ada data', '', '', '']],
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [99, 102, 241] },
        })
      } else if (reportType === 'teacher_attendance') {
        const teacherAtt = await getTeacherAttendance()
        const filtered = filterByDateAndClass(teacherAtt)
        const rows = []
        filtered.forEach((a) => {
          (a.records || []).forEach((r) => {
            rows.push([
              formatDate(a.date),
              getTeacherName(r.teacherId),
              ATTENDANCE_LABELS[r.status] || r.status,
            ])
          })
        })

        autoTable(doc, {
          startY: 47,
          head: [['Tanggal', 'Nama Guru', 'Status Kehadiran']],
          body: rows.length > 0 ? rows : [['Tidak ada data', '', '']],
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [99, 102, 241] },
        })
      } else if (reportType === 'journal') {
        const journals = await getJournals()
        const filtered = filterByDateAndClass(journals)
        const rows = filtered.map((j) => [
          formatDate(j.date),
          getTeacherName(j.teacherId),
          getClassName(j.classId),
          getSubjectName(j.subjectId),
          (j.material || '').substring(0, 60),
          j.verified ? 'Ya' : 'Belum',
        ])

        autoTable(doc, {
          startY: 47,
          head: [['Tanggal', 'Guru', 'Kelas', 'Mapel', 'Materi', 'Verified']],
          body: rows.length > 0 ? rows : [['Tidak ada data', '', '', '', '', '']],
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [99, 102, 241] },
        })
      } else if (reportType === 'grades') {
        const allGrades = await getGrades()
        const filtered = filterByDateAndClass(allGrades)
        const rows = filtered.map((g) => [
          getStudentName(g.studentId),
          getClassName(g.classId),
          getSubjectName(g.subjectId),
          g.category || '-',
          g.assignmentName || '-',
          g.score ?? '-',
          g.maxScore || 100,
          formatDate(g.date),
        ])

        autoTable(doc, {
          startY: 47,
          head: [['Siswa', 'Kelas', 'Mapel', 'Kategori', 'Tugas', 'Nilai', 'Max', 'Tanggal']],
          body: rows.length > 0 ? rows : [['Tidak ada data', '', '', '', '', '', '', '']],
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [99, 102, 241] },
        })
      }

      doc.save(`Laporan_${reportType}_${formatDate(new Date(), 'yyyy-MM-dd')}.pdf`)
      toast.success('PDF berhasil diunduh!')
    } catch (err) {
      console.error('PDF Error:', err)
      toast.error('Gagal generate PDF: ' + err.message)
    } finally {
      setGenerating(false)
    }
  }

  const generateExcel = async () => {
    setGenerating(true)
    try {
      const wb = XLSX.utils.book_new()

      if (reportType === 'attendance') {
        const attendance = await getAttendance()
        const filtered = filterByDateAndClass(attendance)
        const rows = []
        filtered.forEach((a) => {
          (a.records || []).forEach((r) => {
            rows.push({
              Tanggal: formatDate(a.date),
              Kelas: getClassName(a.classId),
              'Mata Pelajaran': getSubjectName(a.subjectId),
              Guru: getTeacherName(a.teacherId),
              Siswa: getStudentName(r.studentId),
              Status: ATTENDANCE_LABELS[r.status] || r.status,
            })
          })
        })
        const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: 'Tidak ada data' }])
        XLSX.utils.book_append_sheet(wb, ws, 'Absensi')
      } else if (reportType === 'daily_attendance') {
        const dailyAtt = await getDailyAttendance()
        const filtered = filterByDateAndClass(dailyAtt)
        const rows = []
        filtered.forEach((a) => {
          (a.records || []).forEach((r) => {
            const st = students.find((s) => s.id === r.studentId)
            if (selectedClass && st?.classId !== selectedClass) return;
            rows.push({
              Tanggal: formatDate(a.date),
              Siswa: getStudentName(r.studentId),
              Kelas: st ? getClassName(st.classId) : '-',
              Status: ATTENDANCE_LABELS[r.status] || r.status,
            })
          })
        })
        const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: 'Tidak ada data' }])
        XLSX.utils.book_append_sheet(wb, ws, 'Absensi Harian')
      } else if (reportType === 'teacher_attendance') {
        const teacherAtt = await getTeacherAttendance()
        const filtered = filterByDateAndClass(teacherAtt)
        const rows = []
        filtered.forEach((a) => {
          (a.records || []).forEach((r) => {
            rows.push({
              Tanggal: formatDate(a.date),
              Guru: getTeacherName(r.teacherId),
              Status: ATTENDANCE_LABELS[r.status] || r.status,
            })
          })
        })
        const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: 'Tidak ada data' }])
        XLSX.utils.book_append_sheet(wb, ws, 'Absensi Guru')
      } else if (reportType === 'journal') {
        const journals = await getJournals()
        const filtered = filterByDateAndClass(journals)
        const rows = filtered.map((j) => ({
          Tanggal: formatDate(j.date),
          Guru: getTeacherName(j.teacherId),
          Kelas: getClassName(j.classId),
          'Mata Pelajaran': getSubjectName(j.subjectId),
          'Ringkasan Materi': j.material || '',
          Verified: j.verified ? 'Ya' : 'Belum',
        }))
        const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: 'Tidak ada data' }])
        XLSX.utils.book_append_sheet(wb, ws, 'Jurnal')
      } else if (reportType === 'grades') {
        const allGrades = await getGrades()
        const filtered = filterByDateAndClass(allGrades)
        const rows = filtered.map((g) => ({
          Siswa: getStudentName(g.studentId),
          Kelas: getClassName(g.classId),
          'Mata Pelajaran': getSubjectName(g.subjectId),
          Kategori: g.category || '-',
          Tugas: g.assignmentName || '-',
          Nilai: g.score,
          'Nilai Max': g.maxScore || 100,
          Tanggal: formatDate(g.date),
        }))
        const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: 'Tidak ada data' }])
        XLSX.utils.book_append_sheet(wb, ws, 'Nilai')
      }

      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `Laporan_Rekap_${reportType}_${formatDate(new Date(), 'yyyy-MM-dd')}.xlsx`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      toast.success('Excel berhasil diunduh!')
    } catch (err) {
      console.error('Excel Error:', err)
      toast.error('Gagal generate Excel: ' + err.message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-header">
        <div><h1>Laporan & Rekap</h1><p>Generate dan download laporan dalam format PDF atau Excel</p></div>
      </div>

      <div className="report-config">
        {/* Report Settings */}
        <div className="card">
          <h3 style={{ fontSize: 'var(--font-size-base)', fontWeight: 600, marginBottom: 'var(--spacing-xl)' }}>
            <BarChart3 size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            Konfigurasi Laporan
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
            <div className="form-group">
              <label className="form-label">Jenis Laporan</label>
              <select className="form-select" value={reportType} onChange={(e) => setReportType(e.target.value)}>
                {REPORT_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Filter Kelas (Opsional)</label>
              <select className="form-select" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                <option value="">Semua Kelas</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
              <div className="form-group">
                <label className="form-label">Dari Tanggal</label>
                <input type="date" className="form-input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Sampai Tanggal</label>
                <input type="date" className="form-input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        {/* Download Actions */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 'var(--spacing-xl)', textAlign: 'center' }}>
          <div>
            <h3 style={{ fontSize: 'var(--font-size-base)', fontWeight: 600, marginBottom: '4px' }}>Download Laporan</h3>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>Pilih format file yang diinginkan</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)', width: '100%', maxWidth: '280px' }}>
            <button className="btn btn-primary btn-lg" onClick={generatePDF} disabled={generating} id="download-pdf-btn"
              style={{ width: '100%', justifyContent: 'center' }}>
              {generating ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <FileText size={18} />}
              Download PDF
            </button>
            <button className="btn btn-success btn-lg" onClick={generateExcel} disabled={generating} id="download-excel-btn"
              style={{ width: '100%', justifyContent: 'center' }}>
              {generating ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <FileSpreadsheet size={18} />}
              Download Excel
            </button>
          </div>

          <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', maxWidth: '260px' }}>
            PDF untuk laporan resmi ke Kepala Sekolah. Excel untuk pengolahan data lanjutan.
          </p>
        </div>
      </div>
    </motion.div>
  )
}
