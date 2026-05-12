import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import type { Session, PassageBlock, DiscussionQuestion, Leader, Availability } from "@lampstand/types"
import { api } from "../lib/api"
import { StatusChip } from "./StatusChip"

type Props = {
  session: Session
  studyId: string
  leaders: Leader[]
  availability: Availability[]
  isAdmin: boolean
  scheduledDate?: string | null
  scheduledIso?: string | null
  scheduleStatus?: "completed" | "next" | null
  holidayWarning?: string | null
  canMoveUp?: boolean
  canMoveDown?: boolean
  onUpdated: (session: Session) => void
  onSkip?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  onDateSet?: (date: string | null) => void
}

type Tab = "teacher" | "class"

export function SessionRow({ session, studyId, leaders, availability, isAdmin, scheduledDate, scheduledIso, scheduleStatus, holidayWarning, canMoveUp, canMoveDown, onUpdated, onSkip, onMoveUp, onMoveDown, onDateSet }: Props) {
  const navigate = useNavigate()
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [tab, setTab] = useState<Tab>("teacher")

  async function generate() {
    setGenerating(true)
    setError(null)
    try {
      const result = await api.generation.session(studyId, session.week)
      onUpdated(result)
      setExpanded(true)
    } catch (e) {
      setError(String(e))
    } finally {
      setGenerating(false)
    }
  }

  const hasContent = session.status !== "stub"
  const assignedLeader = leaders.find(l => l.id === session.assignedLeaderId) ?? null
  const weekAvailable = availability.filter(a => a.week === session.week).map(a => a.leaderId)

  return (
    <div className="border-b border-zinc-100 last:border-0">
      <div className="flex items-center px-4 py-3 gap-4 hover:bg-zinc-50 transition-colors group">
        <div className="w-24 shrink-0 text-right">
          <div className="text-[11px] font-medium text-zinc-400 tabular-nums">
            Wk {String(session.week).padStart(2, "0")}
          </div>
          <DateCell
            session={session}
            computedDate={scheduledDate ?? null}
            computedIso={scheduledIso ?? null}
            isAdmin={!!onDateSet}
            onDateSet={onDateSet ?? (() => {})}
          />
        </div>
        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => hasContent && setExpanded(e => !e)}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-zinc-900 text-sm">{session.title}</span>
            <span className="text-zinc-400 text-sm">{session.passage}</span>
            {scheduleStatus === "next" && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-200 whitespace-nowrap">
                Next up
              </span>
            )}
            {scheduleStatus === "completed" && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 border border-zinc-200 whitespace-nowrap">
                Completed
              </span>
            )}
            {holidayWarning && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200 whitespace-nowrap">
                ⚠ {holidayWarning}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {error && <span className="text-[11px] text-red-500 max-w-48 truncate" title={error}>{error}</span>}

          {/* Reorder arrows — visible on hover, admin only */}
          {isAdmin && (canMoveUp || canMoveDown) && (
            <div className="flex flex-col opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={onMoveUp}
                disabled={!canMoveUp}
                className="text-zinc-300 hover:text-zinc-500 disabled:opacity-0 disabled:pointer-events-none leading-none p-0.5 transition-colors"
                title="Move up"
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 7l3-4 3 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              <button
                onClick={onMoveDown}
                disabled={!canMoveDown}
                className="text-zinc-300 hover:text-zinc-500 disabled:opacity-0 disabled:pointer-events-none leading-none p-0.5 transition-colors"
                title="Move down"
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 3l3 4 3-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          )}

          {/* Skip button — appears on hover when holiday warning present, or always if date set */}
          {isAdmin && onSkip && (
            <button
              onClick={onSkip}
              className={`text-[10px] font-medium text-zinc-400 hover:text-amber-600 transition-colors whitespace-nowrap ${holidayWarning ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
              title="Add a break before this week, shifting its date and all following weeks forward"
            >
              Skip week
            </button>
          )}

          {/* Assignment */}
          {isAdmin
            ? <AssignButton
                session={session}
                studyId={studyId}
                leaders={leaders}
                availableLeaderIds={weekAvailable}
                assignedLeader={assignedLeader}
                onAssigned={onUpdated}
              />
            : assignedLeader && (
                <LeaderBadge name={assignedLeader.name} />
              )
          }

          <StatusChip status={session.status} />
          {!hasContent ? isAdmin && (
            <button
              onClick={generate}
              disabled={generating}
              className="text-[11px] font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              {generating ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 border border-brand-500 border-t-transparent rounded-full animate-spin inline-block" />
                  Generating…
                </span>
              ) : "Generate →"}
            </button>
          ) : (
            <>
              <button
                onClick={() => setExpanded(e => !e)}
                className="text-zinc-400 hover:text-zinc-600 transition-colors p-0.5"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"
                  className={`transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}>
                  <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      {expanded && session.content && (
        <div className="border-t border-zinc-100 bg-zinc-50">
          <div className="flex border-b border-zinc-200 px-4 bg-white">
            <TabButton active={tab === "teacher"} onClick={() => setTab("teacher")}>Teacher Prep</TabButton>
            <TabButton active={tab === "class"} onClick={() => setTab("class")}>Class Guide</TabButton>
          </div>
          <SlidesPanel studyId={studyId} session={session} canGenerate={isAdmin} onPresent={() => navigate(`/studies/${studyId}/sessions/${session.week}/slides`)} />
          {tab === "teacher" && <TeacherTab session={session} />}
          {tab === "class" && <ClassTab session={session} />}
        </div>
      )}
    </div>
  )
}

function SlidesPanel({ studyId, session, canGenerate, onPresent }: {
  studyId: string
  session: Session
  canGenerate: boolean
  onPresent: () => void
}) {
  const [generated, setGenerated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    api.slides.status(studyId, session.week)
      .then(result => setGenerated(result.generated))
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false))
  }, [studyId, session.week])

  async function generateSlides() {
    setGenerating(true)
    setError(null)
    try {
      await api.slides.generate(studyId, session.week)
      setGenerated(true)
    } catch (e) {
      setError(String(e))
    } finally {
      setGenerating(false)
    }
  }

  function downloadPptx() {
    window.location.href = api.slides.pptxUrl(studyId, session.week)
  }

  return (
    <div className="px-6 py-3 bg-white border-b border-zinc-200 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Slides</div>
        <div className="text-xs text-zinc-500 mt-0.5">
          {loading ? "Checking slide deck..." : generated ? "Slides generated and saved for this session." : canGenerate ? "Generate a reusable PowerPoint deck from this session." : "No slide deck has been generated for this session."}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {error && <span className="text-[11px] text-red-500 max-w-56 truncate" title={error}>{error}</span>}
        {!generated && canGenerate ? (
          <button
            onClick={generateSlides}
            disabled={loading || generating}
            className="btn-primary text-xs py-1.5 px-3"
          >
            {generating ? "Generating..." : "Generate Slides"}
          </button>
        ) : generated ? (
          <>
            <button
              onClick={onPresent}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-700 border border-zinc-200 rounded-md px-3 py-1.5 transition-colors"
            >
              Present
            </button>
            <button
              onClick={downloadPptx}
              className="btn-primary text-xs py-1.5 px-3"
            >
              Download PPTX
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}

function formatIso(iso: string): string {
  const d = new Date(iso + "T00:00:00")
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function DateCell({ session, computedDate, computedIso, isAdmin, onDateSet }: {
  session: Session
  computedDate: string | null   // formatted "Jun 21"
  computedIso: string | null    // raw YYYY-MM-DD for the date picker default
  isAdmin: boolean
  onDateSet: (date: string | null) => void
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState("")
  const isOverridden = session.scheduledDate !== null
  const displayDate = isOverridden ? formatIso(session.scheduledDate!) : computedDate

  function startEdit() {
    if (!isAdmin) return
    setValue(session.scheduledDate ?? computedIso ?? new Date().toISOString().slice(0, 10))
    setEditing(true)
  }

  function commit() {
    setEditing(false)
    if (value && value !== session.scheduledDate) onDateSet(value)
    else if (!value && isOverridden) onDateSet(null)
  }

  if (!displayDate) return null

  if (editing) {
    return (
      <input
        type="date"
        autoFocus
        value={value}
        onChange={e => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={e => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(false) }}
        className="text-[11px] w-full bg-transparent border-b border-brand-400 outline-none text-zinc-600 text-right py-0"
      />
    )
  }

  return (
    <div className="flex items-center justify-end gap-1 group/date">
      <span
        onClick={startEdit}
        className={`text-[11px] font-normal leading-tight ${
          isOverridden
            ? "text-brand-600 font-medium cursor-pointer"
            : isAdmin ? "text-zinc-400 cursor-pointer hover:text-zinc-600" : "text-zinc-400"
        }`}
        title={isAdmin ? (isOverridden ? "Custom date — click to edit" : "Click to override") : undefined}
      >
        {displayDate}
      </span>
      {isOverridden && isAdmin && (
        <button
          onClick={() => onDateSet(null)}
          className="text-zinc-300 hover:text-red-400 transition-colors leading-none opacity-0 group-hover/date:opacity-100 text-[10px]"
          title="Reset to schedule"
        >
          ×
        </button>
      )}
    </div>
  )
}

function AssignButton({ session, studyId, leaders, availableLeaderIds, assignedLeader, onAssigned }: {
  session: Session
  studyId: string
  leaders: Leader[]
  availableLeaderIds: string[]
  assignedLeader: Leader | null
  onAssigned: (session: Session) => void
}) {
  const [open, setOpen] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const [dropPos, setDropPos] = useState<{ top: number; left: number } | null>(null)

  function openDropdown() {
    const rect = btnRef.current?.getBoundingClientRect()
    if (rect) setDropPos({ top: rect.bottom + 4, left: rect.left })
    setOpen(v => !v)
  }

  useEffect(() => {
    if (!open) return
    function close(e: MouseEvent) {
      // containerRef covers both the button and the fixed dropdown (DOM child even though visually detached)
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [open])

  async function assign(leaderId: string | null) {
    setAssigning(true)
    setOpen(false)
    try {
      const updated = await api.studies.assign(studyId, session.week, leaderId)
      onAssigned(updated)
    } finally {
      setAssigning(false)
    }
  }

  const available = leaders.filter(l => availableLeaderIds.includes(l.id))
  const others = leaders.filter(l => !availableLeaderIds.includes(l.id))

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={btnRef}
        onClick={openDropdown}
        disabled={assigning}
        className="flex items-center gap-1.5 text-[11px] disabled:opacity-40 transition-colors"
      >
        {assigning
          ? <span className="text-zinc-400">Assigning…</span>
          : assignedLeader
            ? <LeaderBadge name={assignedLeader.name} interactive />
            : <span className="text-zinc-400 hover:text-zinc-600 border border-dashed border-zinc-300 hover:border-zinc-400 rounded px-2 py-0.5 transition-colors">
                Assign
              </span>
        }
      </button>

      {open && dropPos && (
        <div
          className="fixed z-50 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 min-w-[180px]"
          style={{ top: dropPos.top, left: dropPos.left }}
        >
          {leaders.length === 0 && (
            <div className="px-3 py-2 text-xs text-zinc-400">No leaders in pool</div>
          )}

          {available.length > 0 && (
            <>
              <div className="px-3 py-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Available</div>
              {available.map(l => (
                <DropdownItem key={l.id} leader={l} available onSelect={() => assign(l.id)} />
              ))}
            </>
          )}

          {others.length > 0 && (
            <>
              {available.length > 0 && <div className="border-t border-zinc-100 my-1" />}
              {available.length > 0 && <div className="px-3 py-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Others</div>}
              {others.map(l => (
                <DropdownItem key={l.id} leader={l} available={false} onSelect={() => assign(l.id)} />
              ))}
            </>
          )}

          {assignedLeader && (
            <>
              <div className="border-t border-zinc-100 my-1" />
              <button
                onClick={() => assign(null)}
                className="w-full text-left px-3 py-1.5 text-[11px] text-red-500 hover:bg-red-50 transition-colors"
              >
                Unassign
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function DropdownItem({ leader, available, onSelect }: { leader: Leader; available: boolean; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] hover:bg-zinc-50 transition-colors text-left"
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${available ? "bg-emerald-400" : "bg-zinc-200"}`} />
      <span className="text-zinc-700 truncate">{leader.name}</span>
      {!leader.userId && <span className="text-zinc-400 italic ml-auto shrink-0">no account</span>}
    </button>
  )
}

function LeaderBadge({ name, interactive }: { name: string; interactive?: boolean }) {
  return (
    <span className={`flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 ${interactive ? "hover:bg-zinc-200 transition-colors" : ""}`}>
      <span className="w-4 h-4 rounded-full bg-zinc-300 text-zinc-600 flex items-center justify-center text-[9px] font-bold shrink-0">
        {name.charAt(0).toUpperCase()}
      </span>
      {name}
    </span>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
        active ? "border-brand-600 text-brand-700" : "border-transparent text-zinc-500 hover:text-zinc-700"
      }`}
    >
      {children}
    </button>
  )
}

function TeacherTab({ session }: { session: Session }) {
  const c = session.content!
  return (
    <div className="px-6 py-5 space-y-6">
      {c.teacherNotes?.length > 0 && (
        <Section label="Information for Teachers">
          {Array.isArray(c.teacherNotes) ? (
            <ul className="space-y-1.5">
              {(c.teacherNotes as string[]).map((note, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-zinc-600 leading-relaxed">
                  <span className="text-zinc-300 shrink-0 mt-0.5">›</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">{c.teacherNotes as unknown as string}</p>
          )}
        </Section>
      )}

      <Section label="Goals">
        <div className="grid grid-cols-3 gap-3">
          <GoalGroup label="Know" items={c.goals.know} accent="bg-blue-50 text-blue-800" />
          <GoalGroup label="Feel" items={c.goals.feel} accent="bg-violet-50 text-violet-800" />
          <GoalGroup label="Act"  items={c.goals.act}  accent="bg-emerald-50 text-emerald-800" />
        </div>
      </Section>

      {c.passageBlocks?.length > 0 && (
        <Section label="Understanding the Text">
          <div className="space-y-5">
            {c.passageBlocks.map((block, i) => (
              <PassageBlockView key={i} block={block} />
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

function PassageBlockView({ block }: { block: PassageBlock }) {
  return (
    <div className="border border-zinc-200 rounded-lg bg-white overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-50 border-b border-zinc-200">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-zinc-700">{block.passage}</span>
          {block.mainPoint && <span className="text-xs text-zinc-500 italic">— {block.mainPoint}</span>}
        </div>
        <span className="text-[11px] text-zinc-400 shrink-0">{block.durationMinutes} min</span>
      </div>
      <div className="px-4 py-4 space-y-4">
        {block.notes.length > 0 && (
          <ul className="space-y-3">
            {block.notes.map((note, i) => (
              <li key={i}>
                <p className="text-sm text-zinc-800 font-medium">{note.point}</p>
                {note.details.length > 0 && (
                  <ul className="mt-1.5 space-y-1 ml-4">
                    {note.details.map((d, j) => (
                      <li key={j} className="text-sm text-zinc-600 flex gap-2">
                        <span className="text-zinc-300 shrink-0 mt-0.5">›</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-6 flex-wrap pt-1">
          {block.crossReferences.length > 0 && (
            <div>
              <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">Cross-references</div>
              <div className="flex flex-wrap gap-1.5">
                {block.crossReferences.map((ref, i) => (
                  <span key={i} className="text-[11px] bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded font-medium">{ref}</span>
                ))}
              </div>
            </div>
          )}
          {block.keyTerms.length > 0 && (
            <div className="flex-1 min-w-48">
              <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">Key Terms</div>
              <dl className="space-y-1">
                {block.keyTerms.map((kt, i) => (
                  <div key={i} className="text-xs">
                    <dt className="font-semibold text-zinc-700 inline">{kt.term}: </dt>
                    <dd className="text-zinc-500 inline">{kt.definition}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ClassTab({ session }: { session: Session }) {
  const c = session.content!
  return (
    <div className="px-6 py-5 space-y-5">
      <Section label={`Opening Question  ·  ${c.openingQuestion.durationMinutes} min`}>
        <p className="text-sm text-zinc-700 italic">"{c.openingQuestion.question}"</p>
      </Section>
      <Divider />
      <Section label={`Introduction  ·  ${c.introduction.durationMinutes} min`}>
        <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">{c.introduction.text}</p>
      </Section>
      <Divider />
      <Section label={`Discussion  ·  ${c.questions.durationMinutes} min`}>
        <div className="space-y-4">
          <QuestionGroup label="Observation" questions={c.questions.observation} />
          <QuestionGroup label="Interpretation" questions={c.questions.interpretation} />
          <QuestionGroup label="Application" questions={c.questions.application} />
        </div>
      </Section>
      {c.nextWeekReading && (
        <>
          <Divider />
          <Section label="For Next Week">
            <p className="text-sm text-zinc-600">{c.nextWeekReading}</p>
          </Section>
        </>
      )}
    </div>
  )
}

function QuestionGroup({ label, questions }: { label: string; questions: DiscussionQuestion[] }) {
  return (
    <div>
      <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">{label}</div>
      <ol className="space-y-3">
        {questions.map((q, i) => (
          <li key={i}>
            <div className="text-sm text-zinc-700 flex gap-2">
              <span className="text-zinc-300 shrink-0 tabular-nums">{i + 1}.</span>
              <span>{q.question}</span>
            </div>
            {q.teacherHint && <p className="mt-1 ml-5 text-xs text-zinc-400 italic">{q.teacherHint}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}

function GoalGroup({ label, items, accent }: { label: string; items: string[]; accent: string }) {
  return (
    <div className={`${accent} rounded-md px-3.5 py-3`}>
      <div className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-1.5">{label}</div>
      <ul className="space-y-1">
        {items.map((item, i) => <li key={i} className="text-xs leading-relaxed">{item}</li>)}
      </ul>
    </div>
  )
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2.5">{label}</div>
      {children}
    </div>
  )
}

function Divider() {
  return <div className="border-t border-zinc-200" />
}
