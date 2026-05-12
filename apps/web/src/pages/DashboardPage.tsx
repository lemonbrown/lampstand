import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import type { Study, Series, AssignedStudy, Leader } from "@lampstand/types"
import { api } from "../lib/api"
import { useAuth } from "../contexts/AuthContext"
import { PageHeader } from "../components/PageHeader"
import { StatusChip } from "../components/StatusChip"
import { sessionIso } from "../lib/dates"

function relativeTime(ts: number): string {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function formatStartDate(startDate: string | null): string | null {
  if (!startDate) return null
  const d = new Date(startDate + "T00:00:00")
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function todayIso(): string {
  return new Date().toLocaleDateString("en-CA")
}

function nextStudySession(study: Study): { week: number; title: string; iso: string; label: string } | null {
  const today = todayIso()
  const next = study.sessions
    .map(session => {
      const iso = sessionIso(study.startDate, study.cadenceDays, session.week, study.skipSlots)
      return iso ? { session, iso } : null
    })
    .filter((item): item is NonNullable<typeof item> => item !== null && item.iso >= today)
    .sort((a, b) => a.iso.localeCompare(b.iso))[0]

  if (!next) return null
  return {
    week: next.session.week,
    title: next.session.title,
    iso: next.iso,
    label: new Date(next.iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }),
  }
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { auth } = useAuth()
  const [studies, setStudies] = useState<Study[]>([])
  const [seriesList, setSeriesList] = useState<Series[]>([])
  const [orgLeaders, setOrgLeaders] = useState<Leader[]>([])
  const [assignedStudies, setAssignedStudies] = useState<AssignedStudy[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const isAdmin = auth?.role === "admin"

  useEffect(() => {
    const tasks: Promise<void>[] = [
      api.studies.list().then(setStudies),
      api.series.list().then(setSeriesList),
    ]
    if (isAdmin) {
      tasks.push(api.org.leaders().then(setOrgLeaders))
    } else {
      tasks.push(api.studies.assigned().then(setAssignedStudies))
    }
    Promise.all(tasks)
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false))
  }, [isAdmin])

  // Group studies: series groups first, then ungrouped
  const grouped: { series: Series | null; studies: Study[] }[] = []
  const usedSeriesIds = new Set<string>()

  for (const s of seriesList) {
    const matching = studies.filter(st => st.seriesId === s.id)
    if (matching.length > 0) {
      grouped.push({ series: s, studies: matching })
      usedSeriesIds.add(s.id)
    }
  }
  const ungrouped = studies.filter(st => !st.seriesId || !usedSeriesIds.has(st.seriesId))
  if (ungrouped.length > 0) grouped.push({ series: null, studies: ungrouped })

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Studies"
        subtitle={loading ? "" : `${studies.length} ${studies.length === 1 ? "study" : "studies"}`}
        action={
          isAdmin ? (
            <button
              onClick={() => navigate("/create")}
              className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-3.5 py-2 rounded-md transition-colors"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M6.5 1.5v10M1.5 6.5h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
              New Study
            </button>
          ) : undefined
        }
      />

      <div className="flex-1 px-8 py-6 space-y-4">
        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-4 py-3">
            {error}
          </div>
        )}

        {/* My assignments — for non-admin leaders */}
        {!isAdmin && assignedStudies.length > 0 && (
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50">
              <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">My Assignments</span>
            </div>
            <div className="divide-y divide-zinc-100">
              {assignedStudies.map(({ study, hasAvailability }) => {
                const next = nextStudySession(study)
                return (
                <div
                  key={study.id}
                  onClick={() => navigate(`/studies/${study.id}`)}
                  className="flex items-center px-4 py-3 gap-4 hover:bg-zinc-50 cursor-pointer transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-medium text-zinc-900 truncate">{study.title}</div>
                      {next && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-200 whitespace-nowrap">
                          Next up {next.label}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {study.topic} · {study.context.weekCount} weeks
                      {next && <span> · Wk {next.week}: {next.title}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {!hasAvailability
                      ? <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-200">Availability needed</span>
                      : <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">Availability submitted</span>
                    }
                    <StatusChip status={study.status} />
                  </div>
                </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Class management (admin) */}
        {isAdmin && (
          <SeriesManager
            seriesList={seriesList}
            studies={studies}
            orgLeaders={orgLeaders}
            onCreated={s => setSeriesList(prev => [...prev, s])}
            onDeleted={id => setSeriesList(prev => prev.filter(s => s.id !== id))}
          />
        )}

        {/* Studies */}
        {!loading && studies.length === 0 && isAdmin && (
          <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-zinc-200 rounded-lg">
            <p className="text-zinc-400 text-sm mb-3">No studies yet</p>
            <button onClick={() => navigate("/create")} className="text-sm text-brand-600 hover:text-brand-700 font-medium">
              Create your first study →
            </button>
          </div>
        )}

        {grouped.map(({ series: s, studies: groupStudies }) => (
          <div key={s?.id ?? "__ungrouped"} className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center gap-2">
              {s
                ? <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">{s.name}</span>
                : <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Unassigned</span>
              }
              <span className="text-[11px] text-zinc-400">{groupStudies.length}</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/50">
                  <th className="text-left px-4 py-2 text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Title</th>
                  <th className="text-left px-4 py-2 text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Track</th>
                  <th className="text-left px-4 py-2 text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Starts</th>
                  <th className="text-left px-4 py-2 text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Length</th>
                  <th className="text-left px-4 py-2 text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-2 text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {groupStudies.map(study => (
                  <tr
                    key={study.id}
                    onClick={() => navigate(`/studies/${study.id}`)}
                    className="hover:bg-zinc-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-zinc-900">{study.title}</td>
                    <td className="px-4 py-3">
                      {study.track
                        ? <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">{study.track}</span>
                        : <span className="text-zinc-300 text-[11px]">—</span>
                      }
                    </td>
                    <td className="px-4 py-3 text-zinc-500 text-xs whitespace-nowrap">
                      {formatStartDate(study.startDate) ?? <span className="text-zinc-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 whitespace-nowrap">{study.context.weekCount} wk · {study.context.sessionMinutes} min</td>
                    <td className="px-4 py-3"><StatusChip status={study.status} /></td>
                    <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">{relativeTime(study.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  )
}

function SeriesManager({ seriesList, studies, orgLeaders, onCreated, onDeleted }: {
  seriesList: Series[]
  studies: Study[]
  orgLeaders: Leader[]
  onCreated: (s: Series) => void
  onDeleted: (id: string) => void
}) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [leadersBySeriesId, setLeadersBySeriesId] = useState<Record<string, Leader[]>>({})
  const [loadingLeadersFor, setLoadingLeadersFor] = useState<string | null>(null)
  const [addingLeaderId, setAddingLeaderId] = useState<string | null>(null)
  const [removingLeaderId, setRemovingLeaderId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const s = await api.series.create(name.trim())
      onCreated(s)
      setName("")
      setCreating(false)
    } finally {
      setSaving(false)
    }
  }

  async function del(id: string) {
    setDeletingId(id)
    try {
      await api.series.delete(id)
      onDeleted(id)
      if (expandedId === id) setExpandedId(null)
    } finally {
      setDeletingId(null)
    }
  }

  async function toggleExpand(id: string) {
    if (expandedId === id) { setExpandedId(null); return }
    setExpandedId(id)
    if (!leadersBySeriesId[id]) {
      setLoadingLeadersFor(id)
      try {
        const leaders = await api.series.leaders(id)
        setLeadersBySeriesId(prev => ({ ...prev, [id]: leaders }))
      } finally {
        setLoadingLeadersFor(null)
      }
    }
  }

  async function addLeader(seriesId: string, leaderId: string) {
    setAddingLeaderId(leaderId)
    try {
      const leader = await api.series.addLeader(seriesId, leaderId)
      setLeadersBySeriesId(prev => ({ ...prev, [seriesId]: [...(prev[seriesId] ?? []), leader] }))
    } finally {
      setAddingLeaderId(null)
    }
  }

  async function removeLeader(seriesId: string, leaderId: string) {
    setRemovingLeaderId(leaderId)
    try {
      await api.series.removeLeader(seriesId, leaderId)
      setLeadersBySeriesId(prev => ({ ...prev, [seriesId]: (prev[seriesId] ?? []).filter(l => l.id !== leaderId) }))
    } finally {
      setRemovingLeaderId(null)
    }
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Classes</span>
        {!creating && (
          <button onClick={() => setCreating(true)} className="text-[11px] text-brand-600 hover:text-brand-700 font-medium transition-colors">
            + Add class
          </button>
        )}
      </div>

      {seriesList.length === 0 && !creating && (
        <div className="px-4 py-5 text-sm text-zinc-400">No classes yet.</div>
      )}

      {seriesList.map((s, i) => {
        const studyCount = studies.filter(st => st.seriesId === s.id).length
        const leaders = leadersBySeriesId[s.id] ?? []
        const isExpanded = expandedId === s.id
        const isLoadingLeaders = loadingLeadersFor === s.id
        const unassigned = orgLeaders.filter(l => !leaders.some(sl => sl.id === l.id))

        return (
          <div key={s.id} className={i < seriesList.length - 1 || creating ? "border-b border-zinc-100" : ""}>
            <div className="flex items-center px-4 py-3 gap-3">
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-zinc-800">{s.name}</span>
                <span className="text-[11px] text-zinc-400 ml-2">{studyCount} {studyCount === 1 ? "study" : "studies"}</span>
                {isExpanded && !isLoadingLeaders && (
                  <span className="text-[11px] text-zinc-400 ml-1">· {leaders.length} {leaders.length === 1 ? "leader" : "leaders"}</span>
                )}
              </div>
              <button
                onClick={() => toggleExpand(s.id)}
                className="text-[11px] text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                {isExpanded ? "▲ Hide" : "▼ Manage"}
              </button>
              <button
                onClick={() => del(s.id)}
                disabled={deletingId === s.id}
                className="text-[11px] text-zinc-300 hover:text-red-500 disabled:opacity-40 transition-colors"
                title="Delete class"
              >
                ×
              </button>
            </div>

            {isExpanded && (
              <div className="px-4 pb-3 border-t border-zinc-50 pt-2">
                {isLoadingLeaders
                  ? <div className="text-[11px] text-zinc-400 py-1">Loading…</div>
                  : (
                    <>
                      <div className="text-[11px] text-zinc-400 mb-1.5 font-medium">Leaders</div>
                      {leaders.length === 0 && (
                        <div className="text-[11px] text-zinc-400 mb-2 italic">No leaders assigned to this class yet.</div>
                      )}
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {leaders.map(l => (
                          <span key={l.id} className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                            {l.name}
                            <button
                              onClick={() => removeLeader(s.id, l.id)}
                              disabled={removingLeaderId === l.id}
                              className="text-zinc-300 hover:text-red-500 disabled:opacity-40 transition-colors leading-none ml-0.5"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      {unassigned.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {unassigned.map(l => (
                            <button
                              key={l.id}
                              onClick={() => addLeader(s.id, l.id)}
                              disabled={addingLeaderId === l.id}
                              className="text-[11px] px-2 py-0.5 rounded-full border border-zinc-200 text-zinc-500 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50 disabled:opacity-40 transition-colors"
                            >
                              {addingLeaderId === l.id ? "Adding…" : `+ ${l.name}`}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )
                }
              </div>
            )}
          </div>
        )
      })}

      {creating && (
        <form onSubmit={create} className="flex items-center gap-1.5 px-4 py-3">
          <input
            autoFocus
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Class name (e.g. Auditorium, FLC)"
            className="input text-xs py-1 px-2 h-auto flex-1"
          />
          <button type="submit" disabled={saving || !name.trim()} className="text-[11px] font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40">
            {saving ? "…" : "Add"}
          </button>
          <button type="button" onClick={() => setCreating(false)} className="text-[11px] text-zinc-400 hover:text-zinc-600">
            Cancel
          </button>
        </form>
      )}
    </div>
  )
}
