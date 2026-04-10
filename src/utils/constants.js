export const SCHOOL_NAME = 'SMP Plus Darul Falah'
export const APP_NAME = 'Manajemen Guru'

export const ROLES = {
  ADMIN: 'admin',
  GURU: 'guru',
}

export const ATTENDANCE_STATUS = {
  HADIR: 'hadir',
  SAKIT: 'sakit',
  IZIN: 'izin',
  ALPA: 'alpa',
}

export const ATTENDANCE_LABELS = {
  hadir: 'Hadir',
  sakit: 'Sakit',
  izin: 'Izin',
  alpa: 'Alpa',
}

export const ATTENDANCE_COLORS = {
  hadir: 'var(--accent-success)',
  sakit: 'var(--accent-info)',
  izin: 'var(--accent-warning)',
  alpa: 'var(--accent-danger)',
}

export const ATTENDANCE_BADGE_CLASS = {
  hadir: 'badge-success',
  sakit: 'badge-info',
  izin: 'badge-warning',
  alpa: 'badge-danger',
}

export const GENDER_OPTIONS = [
  { value: 'L', label: 'Laki-laki' },
  { value: 'P', label: 'Perempuan' },
]

export const GRADE_CATEGORIES = [
  { value: 'Tugas', label: 'Tugas' },
  { value: 'UTS', label: 'UTS' },
  { value: 'UAS', label: 'UAS' },
]

export const REPORT_TYPES = [
  { value: 'attendance', label: 'Rekap Absensi Mapel' },
  { value: 'daily_attendance', label: 'Rekap Absensi Harian Siswa' },
  { value: 'teacher_attendance', label: 'Rekap Absensi Guru' },
  { value: 'journal', label: 'Rekap Jurnal Mengajar' },
  { value: 'grades', label: 'Rekap Nilai' },
]

export const PERIOD_OPTIONS = [
  { value: 'daily', label: 'Harian' },
  { value: 'weekly', label: 'Mingguan' },
  { value: 'monthly', label: 'Bulanan' },
  { value: 'custom', label: 'Custom Range' },
]

export const NAV_ITEMS = [
  { section: 'UTAMA' },
  { path: '/', label: 'Dashboard', icon: 'LayoutDashboard' },
  { section: 'MANAJEMEN' },
  { path: '/guru', label: 'Data Guru', icon: 'Users' },
  { path: '/siswa', label: 'Data Siswa', icon: 'GraduationCap' },
  { path: '/kelas', label: 'Data Kelas', icon: 'School' },
  { path: '/mapel', label: 'Mata Pelajaran', icon: 'BookOpen' },
  { section: 'MONITORING' },
  { path: '/absensi', label: 'Absensi', icon: 'ClipboardCheck' },
  { path: '/jurnal', label: 'Jurnal Mengajar', icon: 'FileText' },
  { path: '/nilai', label: 'Nilai', icon: 'Award' },
  { section: 'LAPORAN' },
  { path: '/laporan', label: 'Laporan & Rekap', icon: 'BarChart3' },
  { path: '/pengaturan', label: 'Pengaturan', icon: 'Settings' },
]
