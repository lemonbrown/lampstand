import { useEffect, useState } from "react"
import type { OrgMember, Leader } from "@lampstand/types"
import { api } from "../lib/api"
import { useAuth } from "../contexts/AuthContext"
import { PageHeader } from "../components/PageHeader"

export function TeamPage() {
  const { auth } = useAuth()
  const [members, setMembers] = useState<OrgMember[]>([])
  const [leaders, setLeaders] = useState<Leader[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.org.members(), api.org.leaders()])
      .then(([m, l]) => { setMembers(m); setLeaders(l) })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="Team" subtitle={auth?.org.name} />

      <div className="flex-1 px-8 py-6 space-y-4">
        {error && <p className="text-sm text-red-500">{error}</p>}

        {/* Members */}
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Members</span>
            {!loading && <span className="text-[11px] text-zinc-400">{members.length} {members.length === 1 ? "person" : "people"}</span>}
          </div>
          {loading
            ? <div className="px-4 py-8 text-center text-sm text-zinc-400">Loading…</div>
            : members.map((member, i) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  isYou={member.id === auth?.user.id}
                  inLeaderPool={leaders.some(l => l.userId === member.id)}
                  last={i === members.length - 1}
                  isAdmin={auth?.role === "admin"}
                  onAddToPool={async () => {
                    const leader = await api.org.addLeader(member.name, member.id)
                    setLeaders(prev => [...prev, leader])
                  }}
                />
              ))
          }
        </div>

        {/* Leader pool */}
        {auth?.role === "admin" && (
          <LeaderPoolSection
            leaders={leaders}
            members={members}
            onAdd={leader => setLeaders(prev => [...prev, leader])}
            onRemove={id => setLeaders(prev => prev.filter(l => l.id !== id))}
          />
        )}

        {/* Invite link */}
        {auth?.role === "admin" && <InviteSection />}
      </div>
    </div>
  )
}

function MemberRow({ member, isYou, inLeaderPool, last, isAdmin, onAddToPool }: {
  member: OrgMember
  isYou: boolean
  inLeaderPool: boolean
  last: boolean
  isAdmin: boolean
  onAddToPool: () => Promise<void>
}) {
  const [adding, setAdding] = useState(false)

  async function handleAdd() {
    setAdding(true)
    try { await onAddToPool() } finally { setAdding(false) }
  }

  return (
    <div className={`flex items-center px-4 py-3 gap-4 ${last ? "" : "border-b border-zinc-100"}`}>
      <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center shrink-0 text-xs font-semibold text-zinc-500">
        {member.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-900">{member.name}</span>
          {isYou && <span className="text-[10px] text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded font-medium">you</span>}
        </div>
        <div className="text-xs text-zinc-400">{member.email}</div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-xs text-zinc-400">{relativeDate(member.joinedAt)}</span>
        <RoleChip role={member.role} />
        {isAdmin && (
          inLeaderPool
            ? <span className="text-[11px] text-zinc-400">In leader pool</span>
            : <button onClick={handleAdd} disabled={adding} className="text-[11px] text-brand-600 hover:text-brand-700 disabled:opacity-40 transition-colors">
                {adding ? "Adding…" : "Add to pool"}
              </button>
        )}
      </div>
    </div>
  )
}

function LeaderPoolSection({ leaders, members, onAdd, onRemove }: {
  leaders: Leader[]
  members: OrgMember[]
  onAdd: (leader: Leader) => void
  onRemove: (id: string) => void
}) {
  const [showStubForm, setShowStubForm] = useState(false)
  const [stubName, setStubName] = useState("")
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)

  async function addStub(e: React.FormEvent) {
    e.preventDefault()
    if (!stubName.trim()) return
    setSaving(true)
    try {
      const leader = await api.org.addLeader(stubName.trim())
      onAdd(leader)
      setStubName("")
      setShowStubForm(false)
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    setRemovingId(id)
    try {
      await api.org.removeLeader(id)
      onRemove(id)
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Leader Pool</span>
        <button
          onClick={() => setShowStubForm(v => !v)}
          className="text-[11px] text-brand-600 hover:text-brand-700 transition-colors"
        >
          + Add without account
        </button>
      </div>

      {leaders.length === 0 && !showStubForm && (
        <div className="px-4 py-6 text-center text-sm text-zinc-400">
          No leaders yet. Use "Add to pool" on a member above, or add someone without an account.
        </div>
      )}

      {leaders.map((leader, i) => {
        const member = members.find(m => m.id === leader.userId)
        return (
          <div key={leader.id} className={`flex items-center px-4 py-3 gap-3 ${i < leaders.length - 1 || showStubForm ? "border-b border-zinc-100" : ""}`}>
            <div className="w-7 h-7 rounded-full bg-zinc-100 flex items-center justify-center shrink-0 text-xs font-semibold text-zinc-500">
              {leader.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-sm font-medium text-zinc-900">{leader.name}</span>
              {member
                ? <span className="text-xs text-zinc-400 ml-2">{member.email}</span>
                : <span className="text-[11px] text-zinc-400 ml-2 italic">no account</span>
              }
            </div>
            <button
              onClick={() => remove(leader.id)}
              disabled={removingId === leader.id}
              className="text-[11px] text-zinc-400 hover:text-red-500 disabled:opacity-40 transition-colors"
            >
              Remove
            </button>
          </div>
        )
      })}

      {showStubForm && (
        <form onSubmit={addStub} className="px-4 py-3 flex items-center gap-2">
          <input
            autoFocus
            value={stubName}
            onChange={e => setStubName(e.target.value)}
            placeholder="Leader name"
            className="input flex-1"
          />
          <button type="submit" disabled={saving || !stubName.trim()} className="btn-primary shrink-0">
            {saving ? "Adding…" : "Add"}
          </button>
          <button type="button" onClick={() => setShowStubForm(false)} className="text-sm text-zinc-400 hover:text-zinc-600 shrink-0">
            Cancel
          </button>
        </form>
      )}
    </div>
  )
}

function RoleChip({ role }: { role: OrgMember["role"] }) {
  return role === "admin"
    ? <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">Admin</span>
    : <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-500">Member</span>
}

function InviteSection() {
  const [code, setCode] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.org.getInvite().then(res => setCode(res.code)).finally(() => setLoading(false))
  }, [])

  async function generate() {
    setGenerating(true)
    try { const res = await api.org.generateInvite(); setCode(res.code); setCopied(false) }
    finally { setGenerating(false) }
  }

  const inviteUrl = code ? `${window.location.origin}/register?invite=${code}` : null

  function copy() {
    if (!inviteUrl) return
    navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Invite Link</span>
      </div>
      <div className="px-4 py-4">
        {loading && <p className="text-sm text-zinc-400">Loading…</p>}
        {!loading && !code && (
          <div className="flex items-center gap-3">
            <p className="text-sm text-zinc-500">No invite link yet.</p>
            <button onClick={generate} disabled={generating} className="text-sm font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40 transition-colors">
              {generating ? "Generating…" : "Generate link"}
            </button>
          </div>
        )}
        {!loading && code && (
          <div className="space-y-3">
            <p className="text-xs text-zinc-500">Share this link to add members to your organization.</p>
            <div className="flex items-center gap-2">
              <input readOnly value={inviteUrl ?? ""} className="input flex-1 font-mono text-xs bg-zinc-50" onFocus={e => e.currentTarget.select()} />
              <button onClick={copy} className="shrink-0 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50 transition-colors">
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <button onClick={generate} disabled={generating} className="text-xs text-zinc-400 hover:text-zinc-600 disabled:opacity-40 transition-colors">
              {generating ? "Regenerating…" : "Regenerate link"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function relativeDate(ts: number): string {
  const days = Math.floor((Date.now() - ts) / 86_400_000)
  if (days === 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}
