import { createContext, useContext, useEffect, useState } from "react"
import type { AuthState } from "@lampstand/types"
import { api } from "../lib/api"

type AuthContextValue = {
  auth: AuthState | null
  loading: boolean
  setAuth: (state: AuthState | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.auth.me()
      .then(setAuth)
      .catch(() => setAuth(null))
      .finally(() => setLoading(false))
  }, [])

  return (
    <AuthContext.Provider value={{ auth, loading, setAuth }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
