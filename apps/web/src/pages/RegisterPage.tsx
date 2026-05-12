import { useState, useEffect } from "react"
import { useNavigate, useSearchParams, Link } from "react-router-dom"
import { api } from "../lib/api"
import { useAuth } from "../contexts/AuthContext"

export function RegisterPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { setAuth } = useAuth()

  const inviteCode = params.get("invite") ?? ""
  const [orgPreview, setOrgPreview] = useState<string | null>(null)
  const [inviteValid, setInviteValid] = useState<boolean | null>(inviteCode ? null : false)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [orgName, setOrgName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!inviteCode) return
    api.org.previewInvite(inviteCode)
      .then(({ orgName: name }) => { setOrgPreview(name); setInviteValid(true) })
      .catch(() => { setInviteValid(false) })
  }, [inviteCode])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const state = await api.auth.register({ name, email, password, orgName: orgName || undefined, inviteCode: inviteCode || undefined })
      setAuth(state)
      navigate("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed")
    } finally {
      setLoading(false)
    }
  }

  const joiningOrg = inviteCode && inviteValid

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="text-xl font-semibold text-zinc-900 mb-1">Lampstand</div>
          <div className="text-sm text-zinc-500">
            {joiningOrg ? `Join ${orgPreview ?? "organization"}` : "Create your account"}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
          {inviteCode && inviteValid === false && (
            <div className="mb-4 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              This invite link is invalid or has expired.
            </div>
          )}

          {joiningOrg && (
            <div className="mb-4 text-xs text-brand-700 bg-brand-50 border border-brand-100 rounded-lg px-3 py-2">
              You're joining <span className="font-semibold">{orgPreview}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Your name">
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                autoFocus
                className="input"
                placeholder="Jane Smith"
              />
            </Field>

            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="input"
                placeholder="you@church.org"
              />
            </Field>

            <Field label="Password">
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={8}
                className="input"
                placeholder="At least 8 characters"
              />
            </Field>

            {!joiningOrg && (
              <Field label="Organization name">
                <input
                  type="text"
                  value={orgName}
                  onChange={e => setOrgName(e.target.value)}
                  required
                  className="input"
                  placeholder="First Baptist Church"
                />
              </Field>
            )}

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || (!!inviteCode && inviteValid === false)}
              className="w-full btn-primary"
            >
              {loading ? "Creating account…" : joiningOrg ? "Join organization" : "Create account"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-zinc-500">
          Already have an account?{" "}
          <Link to="/login" className="text-brand-600 hover:text-brand-700 font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-zinc-600">{label}</label>
      {children}
    </div>
  )
}
