import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/features/auth/AuthContext'
import ProtectedRoute from '@/features/auth/ProtectedRoute'
import Layout from '@/components/layout/Layout'
import { Toaster } from 'react-hot-toast'
import { lazy, Suspense } from 'react'

// Lazy load pages for performance
const Login = lazy(() => import('@/pages/Login'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Teachers = lazy(() => import('@/pages/Teachers'))
const Students = lazy(() => import('@/pages/Students'))
const Classes = lazy(() => import('@/pages/Classes'))
const Subjects = lazy(() => import('@/pages/Subjects'))
const Attendance = lazy(() => import('@/pages/Attendance'))
const Journals = lazy(() => import('@/pages/Journals'))
const Grades = lazy(() => import('@/pages/Grades'))
const Reports = lazy(() => import('@/pages/Reports'))
const Settings = lazy(() => import('@/pages/Settings'))
const SeedData = lazy(() => import('@/pages/SeedData'))

function PageLoader() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '60vh',
    }}>
      <div style={{ textAlign: 'center' }}>
        <svg width="36" height="36" viewBox="0 0 36 36" style={{ animation: 'spin 1s linear infinite' }}>
          <circle cx="18" cy="18" r="14" fill="none" stroke="var(--accent-primary)" strokeWidth="3" strokeDasharray="70" strokeLinecap="round" />
        </svg>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <p style={{ marginTop: '12px', fontSize: '14px', color: 'var(--text-muted)' }}>Memuat...</p>
      </div>
    </div>
  )
}

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
      }}>
        <PageLoader />
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={
        user ? <Navigate to="/" replace /> : (
          <Suspense fallback={<PageLoader />}>
            <Login />
          </Suspense>
        )
      } />

      <Route path="/*" element={
        <ProtectedRoute>
          <Layout>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/guru" element={<Teachers />} />
                <Route path="/siswa" element={<Students />} />
                <Route path="/kelas" element={<Classes />} />
                <Route path="/mapel" element={<Subjects />} />
                <Route path="/absensi" element={<Attendance />} />
                <Route path="/jurnal" element={<Journals />} />
                <Route path="/nilai" element={<Grades />} />
                <Route path="/laporan" element={<Reports />} />
                <Route path="/pengaturan" element={<Settings />} />
                <Route path="/seed" element={<SeedData />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Layout>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-glass)',
              borderRadius: '8px',
              fontSize: '14px',
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  )
}
