import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "./contexts/AuthContext"
import { AppShell } from "./components/AppShell"
import { DashboardPage } from "./pages/DashboardPage"
import { CreateStudyPage } from "./pages/CreateStudyPage"
import { StudyDetailPage } from "./pages/StudyDetailPage"
import { SessionSlidesPage } from "./pages/SessionSlidesPage"
import { LoginPage } from "./pages/LoginPage"
import { RegisterPage } from "./pages/RegisterPage"
import { TeamPage } from "./pages/TeamPage"

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { auth } = useAuth()
  return auth?.role === "admin" ? children : <Navigate to="/" replace />
}

function ProtectedApp() {
  const { auth, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!auth) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/create" element={<AdminRoute><CreateStudyPage /></AdminRoute>} />
        <Route path="/studies/:id" element={<StudyDetailPage />} />
        <Route path="/studies/:id/sessions/:week/slides" element={<SessionSlidesPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProtectedApp />
      </AuthProvider>
    </BrowserRouter>
  )
}
