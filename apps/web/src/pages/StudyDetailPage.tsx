import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import type { Study, Session, Series, SeriesGuide, Leader, Availability } from "@lampstand/types"
import { pdf } from "@react-pdf/renderer"
import { api, type BulkGenerationJob } from "../lib/api"
import { useAuth } from "../contexts/AuthContext"
import { PageHeader } from "../components/PageHeader"
import { StatusChip } from "../components/StatusChip"
import { SessionRow } from "../components/SessionRow"
import { StudyDocument } from "../components/StudyPdf"
import { sessionDate, sessionIso, calendarSlotForWeek, getHolidayName } from "../lib/dates"

function todayIso(): string {
  return new Date().toLocaleDateString("en-CA")
}

export function StudyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { auth } = useAuth()
  const [study, setStudy] = useState<Study | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [orgLeaders, setOrgLeaders] = useState<Leader[]>([])
  const [studyLeaders, setStudyLeaders] = useState<Leader[]>([])
  const [availability, setAvailability] = useState<Availability[]>([])
  const [seriesList, setSeriesList] = useState<Series[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [bulkJob, setBulkJob] = useState<BulkGenerationJob | null>(null)
  const [bulkError, setBulkError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    Promise.all([
      api.studies.get(id),
      api.studies.sessions(id),
      api.org.leaders(),
      api.studies.availability(id),
      api.studies.studyLeaders(id),
      api.series.list(),
    ])
      .then(([s, sess, ldrs, avail, sl, sr]) => {
        setStudy(s); setSessions(sess); setOrgLeaders(ldrs); setAvailability(avail); setStudyLeaders(sl); setSeriesList(sr)
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false))
  }, [id])

  function onSessionUpdated(updated: Session) {
    setSessions(prev => prev.map(s => s.week === updated.week ? updated : s))
  }

  function onSessionsUpdated(updated: Session[]) {
    const map = new Map(updated.map(s => [s.week, s]))
    setSessions(prev => prev.map(s => map.get(s.week) ?? s))
  }

  function onSeriesGuideGenerated(updated: Study) {
    setStudy(updated)
  }

  useEffect(() => {
    if (!bulkJob || bulkJob.status === "completed" || bulkJob.status === "completed_with_errors" || bulkJob.status === "failed") return

    const timer = window.setInterval(async () => {
      try {
        const updated = await api.generation.job(bulkJob.id)
        setBulkJob(updated)
        if ((updated.status === "completed" || updated.status === "completed_with_errors") && study) {
          const refreshed = await api.studies.sessions(study.id)
          setSessions(refreshed)
        }
      } catch (e) {
        setBulkError(String(e))
      }
    }, 1500)

    return () => window.clearInterval(timer)
  }, [bulkJob, study])

  async function onSkip(week: number) {
    if (!study) return
    const slot = calendarSlotForWeek(week, study.skipSlots)
    const updated = await api.studies.patch(study.id, { skipSlots: [...study.skipSlots, slot].sort((a, b) => a - b) })
    setStudy(updated)
  }

  async function onRemoveSkip(slot: number) {
    if (!study) return
    const updated = await api.studies.patch(study.id, { skipSlots: study.skipSlots.filter(s => s !== slot) })
    setStudy(updated)
  }

  async function onReorder(weekA: number, weekB: number) {
    if (!study) return
    const result = await api.studies.swapSessions(study.id, weekA, weekB)
    const [a, b] = result
    setSessions(prev => prev.map(s => s.week === a.week ? a : s.week === b.week ? b : s))
  }

  async function onSessionDateSet(week: number, date: string | null) {
    if (!study) return
    const updated = await api.studies.setSessionDate(study.id, week, date)
    setSessions(prev => prev.map(s => s.week === week ? updated : s))
  }

  async function onClearAllDateOverrides() {
    if (!study) return
    await api.studies.clearDateOverrides(study.id)
    setSessions(prev => prev.map(s => ({ ...s, scheduledDate: null })))
  }

  async function downloadPdf() {
    if (!study) return
    setGeneratingPdf(true)
    try {
      const leaderNames = new Map(orgLeaders.map(l => [l.id, l.name]))
      const blob = await pdf(
        <StudyDocument study={study} sessions={sessions} leaderNames={leaderNames} />
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${study.title.replace(/\s+/g, "-")}-teachers-guide.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setGeneratingPdf(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col flex-1">
        <div className="bg-white border-b border-zinc-200 px-8 py-5 h-[61px]" />
        <div className="flex items-center justify-center flex-1 text-zinc-400 text-sm">Loading…</div>
      </div>
    )
  }

  if (error || !study) {
    return (
      <div className="flex flex-col flex-1">
        <div className="bg-white border-b border-zinc-200 px-8 py-5 h-[61px]" />
        <div className="flex items-center justify-center flex-1 text-red-500 text-sm">{error ?? "Study not found"}</div>
      </div>
    )
  }

  const generated = sessions.filter(s => s.status !== "stub").length
  const assigned = sessions.filter(s => s.assignedLeaderId !== null).length
  const isAdmin = auth?.role === "admin"
  const canDownloadPdf = isAdmin || generated > 0
  const myLeader = orgLeaders.find(l => l.userId === auth?.user.id) ?? null
  const isAssignedLeader = studyLeaders.some(l => l.id === myLeader?.id)
  const today = todayIso()
  const sessionSchedule = sessions.map(session => {
    const iso = session.scheduledDate ?? sessionIso(study.startDate, study.cadenceDays, session.week, study.skipSlots)
    return { session, iso }
  })
  const nextUpcoming = sessionSchedule
    .filter(item => item.iso && item.iso >= today)
    .sort((a, b) => a.iso!.localeCompare(b.iso!))[0] ?? null
  const completedWeeks = new Set(sessionSchedule.filter(item => item.iso && item.iso < today).map(item => item.session.week))

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title={study.title}
        subtitle={`${study.topic} · ${study.angle.title} · ${study.context.weekCount} weeks · ${study.context.sessionMinutes} min`}
        action={
          <div className="flex items-center gap-3">
            <StatusChip status={study.status} />
            {canDownloadPdf && (
            <button
              onClick={downloadPdf}
              disabled={generatingPdf}
              className="text-sm text-zinc-500 hover:text-zinc-700 disabled:opacity-40 transition-colors"
            >
              {generatingPdf ? "Generating…" : "↓ PDF"}
            </button>
            )}
            <button
              onClick={() => navigate("/")}
              className="text-sm text-zinc-500 hover:text-zinc-700 transition-colors"
            >
              ← Back
            </button>
          </div>
        }
      />

      <div className="flex-1 px-8 py-6 space-y-4">
        {/* Stat cards */}
        <div className="grid grid-cols-4 gap-3">
          <StatCard label="Total weeks" value={String(study.context.weekCount)} />
          <StatCard label="Session length" value={`${study.context.sessionMinutes} min`} />
          <StatCard label="Sessions ready" value={`${generated} / ${sessions.length}`} />
          <StatCard label="Weeks assigned" value={`${assigned} / ${sessions.length}`} />
        </div>

        {isAdmin && study && (
          <BulkGenerationPanel
            studyId={study.id}
            job={bulkJob}
            error={bulkError}
            onStarted={job => { setBulkJob(job); setBulkError(null) }}
            onError={setBulkError}
          />
        )}

        {/* Availability panel — for leaders assigned to this study */}
        {!isAdmin && myLeader && isAssignedLeader && (
          <AvailabilityPanel
            studyId={study.id}
            sessions={sessions}
            myLeaderId={myLeader.id}
            availability={availability}
            onSaved={setAvailability}
          />
        )}

        {/* Schedule / series settings — admin only */}
        {isAdmin && (
          <SchedulePanel
            study={study}
            seriesList={seriesList}
            sessions={sessions}
            onUpdated={setStudy}
            onSeriesCreated={s => setSeriesList(prev => [...prev, s])}
            onClearDateOverrides={onClearAllDateOverrides}
          />
        )}

        {/* Leaders panel — admin only */}
        {isAdmin && (
          <StudyLeadersPanel
            studyId={study.id}
            seriesId={study.seriesId}
            studyLeaders={studyLeaders}
            orgLeaders={orgLeaders}
            availability={availability}
            sessions={sessions}
            onAdded={leader => setStudyLeaders(prev => [...prev, leader])}
            onRemoved={id => setStudyLeaders(prev => prev.filter(l => l.id !== id))}
            onSynced={setStudyLeaders}
            onAutoAssign={onSessionsUpdated}
          />
        )}

        {/* Series Guide */}
        {(isAdmin || study.seriesGuide) && (
          <SeriesGuidePanel
            studyId={study.id}
            guide={study.seriesGuide}
            canGenerate={isAdmin}
            onGenerated={onSeriesGuideGenerated}
          />
        )}

        {/* Sessions */}
        <div className="bg-white border border-zinc-200 rounded-lg">
          <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Sessions</span>
              <span className="text-[11px] text-zinc-400">{generated} of {sessions.length} generated</span>
            </div>
            {nextUpcoming?.iso && (
              <div className="mt-2 flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                <span className="text-xs font-medium text-blue-800">Next upcoming session</span>
                <span className="text-xs text-blue-700">
                  Week {nextUpcoming.session.week}: {nextUpcoming.session.title} · {new Date(nextUpcoming.iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>
            )}
          </div>
          <div>
            {buildScheduleRows(sessions, study.skipSlots).map((item, i, arr) => {
              if (item.type === "skip") {
                const dateStr = study.startDate
                  ? (() => { const d = new Date(study.startDate + "T00:00:00"); d.setDate(d.getDate() + (item.slot - 1) * study.cadenceDays); return d.toISOString().slice(0, 10) })()
                  : null
                const holiday = dateStr ? getHolidayName(dateStr) : null
                const label = dateStr
                  ? new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
                  : null
                return (
                  <SkipRow
                    key={`skip-${item.slot}`}
                    label={label}
                    holiday={holiday}
                    isAdmin={isAdmin}
                    onRemove={() => onRemoveSkip(item.slot)}
                  />
                )
              }
              const sessionIndex = arr.slice(0, i).filter(r => r.type === "session").length
              const totalSessions = arr.filter(r => r.type === "session").length
              const date = item.session.scheduledDate
                ? new Date(item.session.scheduledDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
                : sessionDate(study.startDate, study.cadenceDays, item.session.week, study.skipSlots)
              const iso = item.session.scheduledDate ?? sessionIso(study.startDate, study.cadenceDays, item.session.week, study.skipSlots)
              const holiday = iso && !item.session.scheduledDate ? getHolidayName(iso) : null
              const prevSession = arr.slice(0, i).filter(r => r.type === "session").at(-1)
              const nextSession = arr.slice(i + 1).find(r => r.type === "session")
              return (
                <SessionRow
                  key={item.session.week}
                  session={item.session}
                  studyId={study.id}
                  leaders={studyLeaders}
                  availability={availability}
                  isAdmin={isAdmin}
                  scheduledDate={date}
                  scheduledIso={iso}
                  scheduleStatus={
                    nextUpcoming?.session.week === item.session.week
                      ? "next"
                      : completedWeeks.has(item.session.week) ? "completed" : null
                  }
                  holidayWarning={holiday}
                  canMoveUp={isAdmin && sessionIndex > 0}
                  canMoveDown={isAdmin && sessionIndex < totalSessions - 1}
                  onUpdated={onSessionUpdated}
                  onSkip={study.startDate ? () => onSkip(item.session.week) : undefined}
                  onMoveUp={prevSession ? () => onReorder(item.session.week, prevSession.session.week) : undefined}
                  onMoveDown={nextSession ? () => onReorder(item.session.week, nextSession.session.week) : undefined}
                  onDateSet={isAdmin ? (date) => onSessionDateSet(item.session.week, date) : undefined}
                />
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

const TRACK_SUGGESTIONS = ["Sunday", "Wednesday", "Saturday", "Sunday PM", "Wednesday Evening"]

function BulkGenerationPanel({ studyId, job, error, onStarted, onError }: {
  studyId: string
  job: BulkGenerationJob | null
  error: string | null
  onStarted: (job: BulkGenerationJob) => void
  onError: (error: string | null) => void
}) {
  const [starting, setStarting] = useState(false)
  const active = job?.status === "queued" || job?.status === "running"
  const progress = job ? Math.round((job.completedSteps / Math.max(job.totalSteps, 1)) * 100) : 0

  async function start() {
    setStarting(true)
    onError(null)
    try {
      onStarted(await api.generation.all(studyId))
    } catch (e) {
      onError(String(e))
    } finally {
      setStarting(false)
    }
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Bulk Generation</div>
          <div className="text-xs text-zinc-500 mt-0.5">
            {job
              ? job.currentStep
              : "Generate all missing session content and saved slide decks for this study."}
          </div>
          {error && <div className="text-xs text-red-500 mt-1">{error}</div>}
          {job?.errors.length ? <div className="text-xs text-red-500 mt-1">{job.errors.at(-1)}</div> : null}
        </div>
        <button
          onClick={start}
          disabled={starting || active}
          className="btn-primary text-xs py-1.5 px-3 shrink-0"
        >
          {active ? "Generating..." : starting ? "Starting..." : "Generate Everything"}
        </button>
      </div>
      {job && (
        <div className="px-4 pb-3">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
            <span>{job.completedSteps} of {job.totalSteps} steps</span>
            <span className="capitalize">{job.status.replaceAll("_", " ")}</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${job.status === "failed" ? "bg-red-500" : "bg-brand-600"}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function SchedulePanel({ study, seriesList, sessions, onUpdated, onSeriesCreated, onClearDateOverrides }: {
  study: Study
  seriesList: Series[]
  sessions: Session[]
  onUpdated: (study: Study) => void
  onSeriesCreated: (s: Series) => void
  onClearDateOverrides: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [newSeriesName, setNewSeriesName] = useState("")
  const [creatingNewSeries, setCreatingNewSeries] = useState(false)

  async function patch(fields: Partial<Pick<Study, "seriesId" | "track" | "startDate" | "cadenceDays">>) {
    setSaving(true)
    try {
      const updated = await api.studies.patch(study.id, fields)
      onUpdated(updated)
    } finally {
      setSaving(false)
    }
  }

  async function createSeries() {
    if (!newSeriesName.trim()) return
    const s = await api.series.create(newSeriesName.trim())
    onSeriesCreated(s)
    await patch({ seriesId: s.id })
    setNewSeriesName("")
    setCreatingNewSeries(false)
  }

  const currentClass = seriesList.find(s => s.id === study.seriesId)

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Schedule & Organization</span>
        {saving && <span className="text-[11px] text-zinc-400">Saving…</span>}
      </div>
      <div className="px-4 py-4 grid grid-cols-4 gap-4">

        {/* Class */}
        <div>
          <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block mb-1.5">Class</label>
          {creatingNewSeries
            ? (
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus
                  value={newSeriesName}
                  onChange={e => setNewSeriesName(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") createSeries(); if (e.key === "Escape") setCreatingNewSeries(false) }}
                  placeholder="Class name"
                  className="input text-xs py-1 h-auto flex-1 min-w-0"
                />
                <button onClick={createSeries} disabled={!newSeriesName.trim()} className="text-[11px] text-brand-600 hover:text-brand-700 disabled:opacity-40 shrink-0">Add</button>
                <button onClick={() => setCreatingNewSeries(false)} className="text-[11px] text-zinc-400 hover:text-zinc-600 shrink-0">✕</button>
              </div>
            )
            : (
              <div className="flex items-center gap-1.5">
                <select
                  value={study.seriesId ?? ""}
                  onChange={e => {
                    const v = e.target.value
                    if (v === "__new") { setCreatingNewSeries(true) }
                    else patch({ seriesId: v || null })
                  }}
                  className="input text-xs py-1 h-auto flex-1 min-w-0"
                >
                  <option value="">No class</option>
                  {seriesList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  <option value="__new">+ New class…</option>
                </select>
                {currentClass && (
                  <button onClick={() => patch({ seriesId: null })} className="text-zinc-400 hover:text-zinc-600 transition-colors shrink-0 text-xs" title="Remove from class">✕</button>
                )}
              </div>
            )
          }
        </div>

        {/* Track */}
        <div>
          <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block mb-1.5">Track</label>
          <div className="space-y-1.5">
            <input
              value={study.track ?? ""}
              onChange={e => patch({ track: e.target.value || null })}
              placeholder="e.g. Sunday"
              className="input text-xs py-1 h-auto w-full"
            />
            <div className="flex flex-wrap gap-1">
              {TRACK_SUGGESTIONS.filter(t => t !== study.track).slice(0, 3).map(t => (
                <button key={t} onClick={() => patch({ track: t })} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 hover:bg-zinc-200 transition-colors">
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Start date */}
        <div>
          <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block mb-1.5">Start Date</label>
          <input
            type="date"
            value={study.startDate ?? ""}
            onChange={e => patch({ startDate: e.target.value || null })}
            className="input text-xs py-1 h-auto w-full"
          />
        </div>

        {/* Cadence */}
        <div>
          <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block mb-1.5">Cadence</label>
          <select
            value={study.cadenceDays}
            onChange={e => patch({ cadenceDays: Number(e.target.value) })}
            className="input text-xs py-1 h-auto w-full"
          >
            <option value={7}>Weekly (7 days)</option>
            <option value={14}>Bi-weekly (14 days)</option>
            <option value={30}>Monthly (30 days)</option>
          </select>
        </div>

      </div>

      {/* Clear overrides footer */}
      {sessions.some(s => s.scheduledDate !== null) && (
        <div className="px-4 pb-3 flex items-center gap-2">
          <span className="text-[11px] text-zinc-400">
            {sessions.filter(s => s.scheduledDate !== null).length} custom date{sessions.filter(s => s.scheduledDate !== null).length !== 1 ? "s" : ""} set
          </span>
          <button
            onClick={onClearDateOverrides}
            className="text-[11px] text-zinc-400 hover:text-red-500 transition-colors"
          >
            Clear all overrides
          </button>
        </div>
      )}
    </div>
  )
}

type ScheduleItem =
  | { type: "session"; session: Session; slot: number }
  | { type: "skip"; slot: number }

function buildScheduleRows(sessions: Session[], skipSlots: number[]): ScheduleItem[] {
  const sorted = [...skipSlots].sort((a, b) => a - b)
  const items: ScheduleItem[] = []
  let slot = 1
  let si = 0
  while (si < sessions.length || sorted.some(s => s >= slot)) {
    if (sorted.includes(slot)) {
      items.push({ type: "skip", slot })
    } else if (si < sessions.length) {
      items.push({ type: "session", session: sessions[si]!, slot })
      si++
    }
    slot++
  }
  return items
}

function SkipRow({ label, holiday, isAdmin, onRemove }: {
  label: string | null
  holiday: string | null
  isAdmin: boolean
  onRemove: () => void
}) {
  return (
    <div className="border-b border-zinc-100 last:border-0 flex items-center px-4 py-2 gap-4 bg-zinc-50/60">
      <div className="w-24 shrink-0 text-right">
        {label && <div className="text-[11px] text-zinc-400">{label}</div>}
      </div>
      <div className="flex-1 flex items-center gap-2">
        <span className="text-[11px] text-zinc-400 italic">No meeting</span>
        {holiday && (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200">
            {holiday}
          </span>
        )}
      </div>
      {isAdmin && (
        <button
          onClick={onRemove}
          className="text-[11px] text-zinc-400 hover:text-red-500 transition-colors shrink-0"
          title="Remove break"
        >
          Remove break
        </button>
      )}
    </div>
  )
}

function StudyLeadersPanel({ studyId, seriesId, studyLeaders, orgLeaders, availability, sessions, onAdded, onRemoved, onSynced, onAutoAssign }: {
  studyId: string
  seriesId: string | null
  studyLeaders: Leader[]
  orgLeaders: Leader[]
  availability: Availability[]
  sessions: Session[]
  onAdded: (leader: Leader) => void
  onRemoved: (id: string) => void
  onSynced: (leaders: Leader[]) => void
  onAutoAssign: (sessions: Session[]) => void
}) {
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [addingId, setAddingId] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [autoAssigning, setAutoAssigning] = useState(false)
  const [autoAssignError, setAutoAssignError] = useState<string | null>(null)

  const unassignedLeaders = orgLeaders.filter(l => !studyLeaders.some(sl => sl.id === l.id))

  async function add(leader: Leader) {
    setAddingId(leader.id)
    try {
      await api.studies.addStudyLeader(studyId, leader.id)
      onAdded(leader)
    } finally {
      setAddingId(null)
    }
  }

  async function remove(id: string) {
    setRemovingId(id)
    try {
      await api.studies.removeStudyLeader(studyId, id)
      onRemoved(id)
    } finally {
      setRemovingId(null)
    }
  }

  async function sync() {
    if (!seriesId) return
    setSyncing(true)
    try {
      const updated = await api.series.syncStudy(seriesId, studyId)
      onSynced(updated)
    } finally {
      setSyncing(false)
    }
  }

  async function autoAssign() {
    setAutoAssigning(true)
    setAutoAssignError(null)
    try {
      const updated = await api.studies.autoAssign(studyId)
      onAutoAssign(updated)
    } catch (e) {
      setAutoAssignError(String(e))
    } finally {
      setAutoAssigning(false)
    }
  }

  // Build availability status per leader
  const leaderAvailStatus = studyLeaders.map(l => {
    const submitted = availability.some(a => a.leaderId === l.id)
    const count = availability.filter(a => a.leaderId === l.id).length
    return { leader: l, submitted, count }
  })

  const unassignedWeeks = sessions.filter(s => s.assignedLeaderId === null).length
  const hasAvailableLeaders = studyLeaders.some(l =>
    availability.some(a => a.leaderId === l.id)
  )

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Leaders</span>
        <div className="flex items-center gap-3">
          {autoAssignError && <span className="text-[11px] text-red-500">{autoAssignError}</span>}
          {seriesId && (
            <button
              onClick={sync}
              disabled={syncing}
              className="text-[11px] font-medium text-zinc-500 hover:text-zinc-700 disabled:opacity-40 transition-colors"
            >
              {syncing ? "Syncing…" : "Sync from class →"}
            </button>
          )}
          {unassignedWeeks > 0 && hasAvailableLeaders && (
            <button
              onClick={autoAssign}
              disabled={autoAssigning}
              className="text-[11px] font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40 transition-colors"
            >
              {autoAssigning ? "Assigning…" : `Auto-assign ${unassignedWeeks} week${unassignedWeeks !== 1 ? "s" : ""} →`}
            </button>
          )}
        </div>
      </div>

      {studyLeaders.length === 0 && unassignedLeaders.length === 0 && (
        <div className="px-4 py-6 text-center text-sm text-zinc-400">
          No leaders in the org pool yet. Add leaders on the Team page first.
        </div>
      )}

      {studyLeaders.length === 0 && unassignedLeaders.length > 0 && (
        <div className="px-4 py-4 text-sm text-zinc-400">No leaders assigned to this study yet.</div>
      )}

      {leaderAvailStatus.map(({ leader, submitted, count }, i) => (
        <div
          key={leader.id}
          className={`flex items-center px-4 py-3 gap-3 ${i < studyLeaders.length - 1 || unassignedLeaders.length > 0 ? "border-b border-zinc-100" : ""}`}
        >
          <div className="w-7 h-7 rounded-full bg-zinc-100 flex items-center justify-center shrink-0 text-xs font-semibold text-zinc-500">
            {leader.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-sm font-medium text-zinc-900">{leader.name}</span>
            {!leader.userId && <span className="text-[11px] text-zinc-400 ml-2 italic">no account</span>}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {submitted
              ? <span className="text-[11px] text-emerald-600 font-medium">Submitted · {count} wk{count !== 1 ? "s" : ""}</span>
              : <span className="text-[11px] text-amber-500 font-medium">Pending availability</span>
            }
            <button
              onClick={() => remove(leader.id)}
              disabled={removingId === leader.id}
              className="text-[11px] text-zinc-400 hover:text-red-500 disabled:opacity-40 transition-colors"
            >
              Remove
            </button>
          </div>
        </div>
      ))}

      {unassignedLeaders.length > 0 && (
        <div className={`px-4 py-3 ${studyLeaders.length > 0 ? "" : ""}`}>
          <div className="text-[11px] text-zinc-400 mb-2">Add from org pool</div>
          <div className="flex flex-wrap gap-1.5">
            {unassignedLeaders.map(l => (
              <button
                key={l.id}
                onClick={() => add(l)}
                disabled={addingId === l.id}
                className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border border-zinc-200 text-zinc-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50 disabled:opacity-40 transition-colors"
              >
                <span className="w-4 h-4 rounded-full bg-zinc-200 flex items-center justify-center text-[9px] font-bold shrink-0">
                  {l.name.charAt(0).toUpperCase()}
                </span>
                {addingId === l.id ? "Adding…" : `+ ${l.name}`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function AvailabilityPanel({ studyId, sessions, myLeaderId, availability, onSaved }: {
  studyId: string
  sessions: Session[]
  myLeaderId: string
  availability: Availability[]
  onSaved: (updated: Availability[]) => void
}) {
  const myWeeks = new Set(availability.filter(a => a.leaderId === myLeaderId).map(a => a.week))
  const [selected, setSelected] = useState<Set<number>>(myWeeks)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function toggle(week: number) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(week) ? next.delete(week) : next.add(week)
      return next
    })
    setSaved(false)
  }

  function selectAll() {
    setSelected(new Set(sessions.map(s => s.week)))
    setSaved(false)
  }

  function clearAll() {
    setSelected(new Set())
    setSaved(false)
  }

  async function save() {
    setSaving(true)
    try {
      await api.studies.submitAvailability(studyId, [...selected])
      const others = availability.filter(a => a.leaderId !== myLeaderId)
      const mine = [...selected].map(week => ({ leaderId: myLeaderId, week }))
      onSaved([...others, ...mine])
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Your Availability</span>
        <span className="text-[11px] text-zinc-400">{selected.size} of {sessions.length} weeks selected</span>
      </div>
      <div className="px-4 py-3">
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-xs text-zinc-500">Select the weeks you're available to lead.</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={selectAll}
              disabled={selected.size === sessions.length}
              className="text-[11px] font-medium text-brand-600 hover:text-brand-700 disabled:text-zinc-300 disabled:cursor-default transition-colors"
            >
              Select all
            </button>
            <span className="text-zinc-200 text-xs">|</span>
            <button
              onClick={clearAll}
              disabled={selected.size === 0}
              className="text-[11px] font-medium text-zinc-500 hover:text-zinc-700 disabled:text-zinc-300 disabled:cursor-default transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 mb-4 sm:grid-cols-3">
          {sessions.map(s => (
            <label
              key={s.week}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition-colors select-none ${
                selected.has(s.week)
                  ? "border-brand-300 bg-brand-50"
                  : "border-zinc-200 hover:border-zinc-300"
              }`}
            >
              <input type="checkbox" checked={selected.has(s.week)} onChange={() => toggle(s.week)} className="sr-only" />
              <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${selected.has(s.week) ? "bg-brand-600 border-brand-600" : "border-zinc-300"}`}>
                {selected.has(s.week) && (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-zinc-700 truncate">Wk {String(s.week).padStart(2, "0")} · {s.title}</div>
                <div className="text-[11px] text-zinc-400 truncate">{s.passage}</div>
              </div>
            </label>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={save} disabled={saving} className="btn-primary">
            {saving ? "Saving…" : "Save availability"}
          </button>
          {saved && <span className="text-xs text-emerald-600">Saved</span>}
        </div>
      </div>
    </div>
  )
}

function SeriesGuidePanel({ studyId, guide, canGenerate, onGenerated }: {
  studyId: string
  guide: SeriesGuide | null
  canGenerate: boolean
  onGenerated: (study: Study) => void
}) {
  const [generating, setGenerating] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function generate() {
    setGenerating(true)
    setError(null)
    try {
      const updated = await api.generation.seriesGuide(studyId)
      onGenerated(updated)
      setExpanded(true)
    } catch (e) {
      setError(String(e))
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Series Guide</span>
        <div className="flex items-center gap-3">
          {error && <span className="text-[11px] text-red-500">{error}</span>}
          {!guide && canGenerate ? (
            <button onClick={generate} disabled={generating} className="text-[11px] font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40 transition-colors">
              {generating ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 border border-brand-500 border-t-transparent rounded-full animate-spin inline-block" />
                  Generating…
                </span>
              ) : "Generate →"}
            </button>
          ) : guide ? (
            <button onClick={() => setExpanded(e => !e)} className="text-zinc-400 hover:text-zinc-600 transition-colors p-0.5">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={`transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}>
                <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          ) : null}
        </div>
      </div>
      {expanded && guide && (
        <div className="px-6 py-5 grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-5">
            <GuideSection label="Background">
              {guide.background.author && <GuideField label="Author" value={guide.background.author} />}
              <GuideField label="Date & Audience" value={guide.background.dateAndAudience} />
              <GuideField label="Purpose" value={guide.background.purpose} />
              <GuideField label="Historical Context" value={guide.background.historicalContext} />
            </GuideSection>
            {guide.themes.length > 0 && (
              <GuideSection label="Major Themes">
                <ul className="space-y-1.5">
                  {guide.themes.map((theme, i) => (
                    <li key={i} className="flex gap-2 text-sm text-zinc-600">
                      <span className="text-zinc-300 shrink-0">›</span><span>{theme}</span>
                    </li>
                  ))}
                </ul>
              </GuideSection>
            )}
            {guide.outline.length > 0 && (
              <GuideSection label="Outline">
                <div className="space-y-2">
                  {guide.outline.map((item, i) => (
                    <div key={i}>
                      <div className="text-sm font-medium text-zinc-800">{item.section}</div>
                      <div className="text-sm text-zinc-500 mt-0.5">{item.description}</div>
                    </div>
                  ))}
                </div>
              </GuideSection>
            )}
          </div>
          <div className="space-y-5">
            {guide.glossary.length > 0 && (
              <GuideSection label="Glossary">
                <dl className="space-y-3">
                  {guide.glossary.map((entry, i) => (
                    <div key={i}>
                      <dt className="text-xs font-semibold text-zinc-700">{entry.term}</dt>
                      <dd className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{entry.definition}</dd>
                    </div>
                  ))}
                </dl>
              </GuideSection>
            )}
            {guide.recommendedReading.length > 0 && (
              <GuideSection label="Recommended Reading">
                <ul className="space-y-2.5">
                  {guide.recommendedReading.map((book, i) => (
                    <li key={i}>
                      <div className="text-xs font-medium text-zinc-700">{book.title}</div>
                      <div className="text-xs text-zinc-500">{book.author}</div>
                      {book.note && <div className="text-[11px] text-zinc-400 italic mt-0.5">{book.note}</div>}
                    </li>
                  ))}
                </ul>
              </GuideSection>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function GuideSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2.5">{label}</div>
      {children}
    </div>
  )
}

function GuideField({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-2">
      <div className="text-xs font-medium text-zinc-500">{label}</div>
      <div className="text-sm text-zinc-700 mt-0.5 leading-relaxed">{value}</div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-lg px-4 py-3">
      <div className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1">{label}</div>
      <div className="text-sm font-semibold text-zinc-800 capitalize">{value}</div>
    </div>
  )
}
