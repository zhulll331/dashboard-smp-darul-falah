import { useState } from 'react'
import { motion } from 'framer-motion'
import { Database, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { db } from '@/lib/firebase'
import { collection, doc, setDoc, writeBatch } from 'firebase/firestore'
import toast from 'react-hot-toast'

const SAMPLE_GURU = [
  { id: 't1', name: 'Alif Kurniawan, S.Pd.', nip: '198705122015031001', email: 'alif@darulfalah.sch.id', role: 'guru', subjectIds: ['s1'], isActive: true },
  { id: 't2', name: 'Dewi Lestari, M.Pd.', nip: '199002152018012002', email: 'dewi@darulfalah.sch.id', role: 'guru', subjectIds: ['s2'], isActive: true },
  { id: 't3', name: 'Bambang Sudarmo, S.T.', nip: '198211052010121003', email: 'bambang@darulfalah.sch.id', role: 'guru', subjectIds: ['s3'], isActive: true },
  { id: 't4', name: 'Siti Aminah, S.Ag.', nip: '198504222013102004', email: 'siti@darulfalah.sch.id', role: 'guru', subjectIds: ['s4'], isActive: true },
  { id: 't5', name: 'Hendra Wijaya, S.Kom.', nip: '199208302019051005', email: 'hendra@darulfalah.sch.id', role: 'guru', subjectIds: ['s5'], isActive: true },
  { id: 't6', name: 'Rini Astuti, S.Pd.', nip: '198812152016082006', email: 'rini@darulfalah.sch.id', role: 'guru', subjectIds: ['s1'], isActive: true },
  { id: 't7', name: 'Ahmad Fauzi, M.A.', nip: '198403102012031007', email: 'ahmad@darulfalah.sch.id', role: 'guru', subjectIds: ['s6'], isActive: true },
  { id: 't8', name: 'Linda Permata, S.S.', nip: '199106202020012008', email: 'linda@darulfalah.sch.id', role: 'guru', subjectIds: ['s1'], isActive: true },
  { id: 't9', name: 'Eko Prasetyo, S.Pd.', nip: '198610052014121009', email: 'eko@darulfalah.sch.id', role: 'guru', subjectIds: ['s2'], isActive: true },
  { id: 't10', name: 'Maya Sari, M.Si.', nip: '198909122017052010', email: 'maya@darulfalah.sch.id', role: 'guru', subjectIds: ['s3'], isActive: true },
  { id: 't11', name: 'Dedi Irawan, S.Pd.', nip: '198307252011031011', email: 'dedi@darulfalah.sch.id', role: 'guru', subjectIds: ['s1'], isActive: true },
  { id: 't12', name: 'Nurul Hidayah, S.Pd.', nip: '199501302021122012', email: 'nurul@darulfalah.sch.id', role: 'guru', subjectIds: ['s2'], isActive: true },
]

const SAMPLE_MAPEL = [
  { id: 's1', name: 'Bahasa Inggris', code: 'ENG', gradeCategories: [{ name: 'Tugas', weight: 40 }, { name: 'UTS', weight: 30 }, { name: 'UAS', weight: 30 }] },
  { id: 's2', name: 'Matematika', code: 'MAT', gradeCategories: [{ name: 'Tugas', weight: 30 }, { name: 'UTS', weight: 30 }, { name: 'UAS', weight: 40 }] },
  { id: 's3', name: 'IPA', code: 'IPA', gradeCategories: [{ name: 'Tugas', weight: 50 }, { name: 'UTS', weight: 20 }, { name: 'UAS', weight: 30 }] },
  { id: 's4', name: 'PAI', code: 'PAI', gradeCategories: [{ name: 'Tugas', weight: 40 }, { name: 'UTS', weight: 30 }, { name: 'UAS', weight: 30 }] },
  { id: 's5', name: 'TIK', code: 'TIK', gradeCategories: [{ name: 'Tugas', weight: 60 }, { name: 'UAS', weight: 40 }] },
  { id: 's6', name: 'Bahasa Indonesia', code: 'IND', gradeCategories: [{ name: 'Tugas', weight: 40 }, { name: 'UTS', weight: 30 }, { name: 'UAS', weight: 30 }] },
]

const SAMPLE_KELAS = [
  { id: 'k1', name: '7A', grade: 7, waliKelas: 't1', academicYear: '2025/2026' },
  { id: 'k2', name: '8B', grade: 8, waliKelas: 't2', academicYear: '2025/2026' },
  { id: 'k3', name: '9C', grade: 9, waliKelas: 't3', academicYear: '2025/2026' },
]

const SAMPLE_SISWA = [
  { id: 'st1', name: 'Ahmad Baihaqi', nis: '12345', classId: 'k1', gender: 'L' },
  { id: 'st2', name: 'Siti Nurjanah', nis: '12346', classId: 'k1', gender: 'P' },
  { id: 'st3', name: 'Budi Santoso', nis: '12347', classId: 'k1', gender: 'L' },
  { id: 'st4', name: 'Rina Amelia', nis: '12348', classId: 'k2', gender: 'P' },
  { id: 'st5', name: 'Dafa Pratama', nis: '12349', classId: 'k2', gender: 'L' },
  { id: 'st6', name: 'Lutfi Hakim', nis: '12350', classId: 'k2', gender: 'L' },
  { id: 'st7', name: 'Putri Salsa', nis: '12351', classId: 'k2', gender: 'P' },
  { id: 'st8', name: 'Zaka Abiyyu', nis: '12352', classId: 'k3', gender: 'L' },
  { id: 'st9', name: 'Nabila Az-Zahra', nis: '12353', classId: 'k3', gender: 'P' },
  { id: 'st10', name: 'Rangga Putra', nis: '12354', classId: 'k3', gender: 'L' },
  { id: 'st11', name: 'Indah Kusuma', nis: '12355', classId: 'k3', gender: 'P' },
  { id: 'st12', name: 'Farhan Kamil', nis: '12356', classId: 'k3', gender: 'L' },
  { id: 'st13', name: 'Gita Permata', nis: '12357', classId: 'k3', gender: 'P' },
]

export default function SeedData() {
  const [seeding, setSeeding] = useState(false)
  const [complete, setComplete] = useState(false)

  const handleSeed = async () => {
    if (!confirm('Ini akan mengisi database Firestore Anda dengan data contoh. Lanjutkan?')) return
    setSeeding(true)
    try {
      const batch = writeBatch(db)

      // Seed Mapel
      SAMPLE_MAPEL.forEach(s => batch.set(doc(db, 'subjects', s.id), s))
      // Seed Guru (dan User)
      SAMPLE_GURU.forEach(g => {
        batch.set(doc(db, 'teachers', g.id), g)
        // Buat user document agar login guru bekerja
        batch.set(doc(db, 'users', g.id), {
          id: g.id, name: g.name, email: g.email, role: 'guru', isActive: true
        })
      })
      // Seed Kelas
      SAMPLE_KELAS.forEach(k => batch.set(doc(db, 'classes', k.id), k))
      // Seed Siswa
      SAMPLE_SISWA.forEach(st => batch.set(doc(db, 'students', st.id), st))
      
      // Seed One Admin (Manual or use existing)
      batch.set(doc(db, 'users', 'admin_df_2025'), {
        id: 'admin_df_2025',
        name: 'Super Admin DF',
        email: 'admin@darulfalah.sch.id',
        role: 'admin'
      })

      await batch.commit()
      setComplete(true)
      toast.success('Database berhasil diisi!')
    } catch (err) {
      console.error(err)
      toast.error('Gagal: ' + err.message)
    } finally {
      setSeeding(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-bg" />
      <motion.div className="login-card" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-2xl)' }}>
          <div className="logo-icon" style={{ background: 'var(--accent-primary-muted)', color: 'var(--accent-primary)', borderRadius: '50%', width: 64, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Database size={32} />
          </div>
          <h1 style={{ fontSize: 'var(--font-size-xl)' }}>Konfigurasi Database</h1>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginTop: '8px' }}>
            Klik tombol di bawah untuk mengisi database Firestore Anda dengan data awal (12 Guru, 13 Siswa, dll).
          </p>
        </div>

        {!complete ? (
          <button className="btn btn-primary btn-lg" onClick={handleSeed} disabled={seeding} style={{ width: '100%' }}>
            {seeding ? <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Memproses...</> : 'Jalankan Pengisi Data Awal'}
          </button>
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--accent-success)' }}>
            <CheckCircle2 size={48} style={{ margin: '0 auto 16px' }} />
            <h3 style={{ marginBottom: '8px' }}>Data Berhasil Dimasukkan!</h3>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>Sekarang Anda bisa kembali ke Dashboard untuk melihat hasilnya.</p>
            <button className="btn btn-ghost btn-sm" onClick={() => window.location.href = '/'} style={{ marginTop: '24px' }}>Ke Dashboard</button>
          </div>
        )}

        <div style={{ marginTop: '32px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', display: 'flex', gap: '12px' }}>
          <AlertCircle size={20} style={{ color: 'var(--accent-warning)', flexShrink: 0 }} />
          <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            <strong>Catatan:</strong> Pastikan Anda sudah mengaktifkan Firestore Database di Firebase Console dalam "Test Mode" sebelum menjalankan ini.
          </p>
        </div>
      </motion.div>
    </div>
  )
}
