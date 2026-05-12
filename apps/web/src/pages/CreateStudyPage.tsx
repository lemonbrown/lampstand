import { useState } from "react"
import { useNavigate } from "react-router-dom"
import type { StudyAngle, StudyContext, StudyInputs, Audience, TeachingStyle, StudyDepth } from "@lampstand/types"
import { api } from "../lib/api"

type Step = "topic" | "angles" | "context" | "generating"

type DraftContext = Omit<StudyContext, "depth"> & { depth: StudyDepth[] }

const DEFAULT_CONTEXT: DraftContext = {
  weekCount: 12,
  sessionMinutes: 45,
  leaderCount: 1,
  audience: "mixed-adults",
  teachingStyle: "balanced",
  depth: ["theological", "practical"],
}

const STEPS: { key: Step; label: string }[] = [
  { key: "topic",      label: "Topic" },
  { key: "angles",     label: "Approach" },
  { key: "context",    label: "Setup" },
  { key: "generating", label: "Generate" },
]

export function CreateStudyPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>("topic")
  const [topic, setTopic] = useState("")
  const [angles, setAngles] = useState<StudyAngle[]>([])
  const [selectedAngle, setSelectedAngle] = useState<StudyAngle | null>(null)
  const [context, setContext] = useState<DraftContext>(DEFAULT_CONTEXT)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleTopicSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    try {
      const result = await api.generation.angles(topic, { weekCount: context.weekCount })
      setAngles(result)
      setStep("angles")
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleGenerate() {
    if (!selectedAngle) return
    setStep("generating")
    setError(null)
    const inputs: StudyInputs = { topic, angle: selectedAngle, context }
    try {
      const { study } = await api.generation.plan(inputs)
      navigate(`/studies/${study.id}`)
    } catch (e) {
      setError(String(e))
      setStep("context")
    }
  }

  const currentStepIndex = STEPS.findIndex(s => s.key === step)

  return (
    <div className="flex flex-col flex-1">
      <div className="bg-white border-b border-zinc-200 px-8 py-5">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-base font-semibold text-zinc-900">New Study</h1>
          <button onClick={() => navigate("/")} className="text-sm text-zinc-400 hover:text-zinc-600 transition-colors">
            Cancel
          </button>
        </div>
        <StepIndicator steps={STEPS.map(s => s.label)} current={currentStepIndex} />
      </div>

      <div className="flex-1 flex items-start justify-center px-8 py-10">
        <div className="w-full max-w-xl">
          {error && (
            <div className="mb-5 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-md">
              {error}
            </div>
          )}

          {step === "topic" && (
            <form onSubmit={handleTopicSubmit}>
              <SectionLabel>What would you like to study?</SectionLabel>
              <div className="bg-white border border-zinc-200 rounded-lg p-6 mt-3">
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Hebrews, Prayer, Christian Marriage, Romans…"
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  className="w-full text-base text-zinc-900 placeholder-zinc-300 border-0 outline-none bg-transparent"
                />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={!topic.trim() || loading}
                  className="bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
                >
                  {loading ? "Finding approaches…" : "Continue →"}
                </button>
              </div>
            </form>
          )}

          {step === "angles" && (
            <div>
              <SectionLabel>Choose an approach for <strong>{topic}</strong></SectionLabel>
              <div className="mt-3 space-y-2">
                {angles.map(angle => (
                  <button
                    key={angle.id}
                    onClick={() => { setSelectedAngle(angle); setStep("context") }}
                    className="w-full text-left bg-white border border-zinc-200 hover:border-brand-400 rounded-lg p-4 transition-all group"
                  >
                    <div className="text-sm font-semibold text-zinc-900 group-hover:text-brand-700">{angle.title}</div>
                    <div className="text-sm text-zinc-500 mt-0.5">{angle.description}</div>
                    <div className="text-xs text-zinc-400 mt-1.5">Best for: {angle.bestFor}</div>
                  </button>
                ))}
              </div>
              <button onClick={() => setStep("topic")} className="mt-3 text-sm text-zinc-400 hover:text-zinc-600">
                ← Change topic
              </button>
            </div>
          )}

          {step === "context" && selectedAngle && (
            <div>
              <SectionLabel>Configure your study</SectionLabel>
              <div className="mt-3 bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Approach</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-700">{selectedAngle.title}</span>
                    <button onClick={() => setStep("angles")} className="text-[11px] text-brand-600 hover:text-brand-700">Change</button>
                  </div>
                </div>

                <ContextRow label="Length">
                  {([4, 8, 12, 16] as const).map(w => (
                    <Chip key={w} active={context.weekCount === w} onClick={() => setContext(c => ({ ...c, weekCount: w }))}>
                      {w} weeks
                    </Chip>
                  ))}
                </ContextRow>

                <ContextRow label="Session">
                  {([30, 45, 60, 90] as const).map(m => (
                    <Chip key={m} active={context.sessionMinutes === m} onClick={() => setContext(c => ({ ...c, sessionMinutes: m }))}>
                      {m} min
                    </Chip>
                  ))}
                </ContextRow>

                <ContextRow label="Audience">
                  {(["mixed-adults", "new-believers", "mature-believers", "young-adults", "mens-class", "womens-class"] as Audience[]).map(a => (
                    <Chip key={a} active={context.audience === a} onClick={() => setContext(c => ({ ...c, audience: a }))}>
                      {a.replace(/-/g, " ")}
                    </Chip>
                  ))}
                </ContextRow>

                <ContextRow label="Style">
                  {(["lecture-focused", "balanced", "discussion-heavy"] as TeachingStyle[]).map(s => (
                    <Chip key={s} active={context.teachingStyle === s} onClick={() => setContext(c => ({ ...c, teachingStyle: s }))}>
                      {s.replace(/-/g, " ")}
                    </Chip>
                  ))}
                </ContextRow>

                <ContextRow label="Depth">
                  {(["devotional", "practical", "theological", "verse-by-verse", "survey"] as StudyDepth[]).map(d => (
                    <Chip
                      key={d}
                      active={context.depth.includes(d)}
                      onClick={() => setContext(c => ({
                        ...c,
                        depth: c.depth.includes(d) ? c.depth.filter(x => x !== d) : [...c.depth, d],
                      }))}
                    >
                      {d}
                    </Chip>
                  ))}
                </ContextRow>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={handleGenerate}
                  className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
                >
                  Generate Study Plan →
                </button>
              </div>
            </div>
          )}

          {step === "generating" && (
            <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center">
              <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm text-zinc-500">
                Building your {context.weekCount}-week plan for <strong className="text-zinc-700">{topic}</strong>…
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium text-zinc-700">{children}</p>
}

function ContextRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3 flex items-start gap-4">
      <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider w-16 shrink-0 pt-1">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors capitalize ${
        active
          ? "bg-brand-600 text-white"
          : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
      }`}
    >
      {children}
    </button>
  )
}

function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex items-center gap-0">
      {steps.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <div key={label} className="flex items-center">
            <div className="flex items-center gap-1.5">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                done    ? "bg-brand-600 text-white" :
                active  ? "bg-brand-600 text-white ring-2 ring-brand-200" :
                          "bg-zinc-200 text-zinc-400"
              }`}>
                {done ? (
                  <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                    <path d="M1.5 4.5l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ) : i + 1}
              </div>
              <span className={`text-xs font-medium ${active ? "text-zinc-800" : done ? "text-zinc-500" : "text-zinc-400"}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-8 h-px mx-2 ${i < current ? "bg-brand-400" : "bg-zinc-200"}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}
