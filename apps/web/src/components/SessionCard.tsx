import { useState } from "react"
import type { DiscussionQuestion, Session } from "@lampstand/types"
import { api } from "../lib/api"

type Props = {
  session: Session
  studyId: string
  onGenerated: (session: Session) => void
}

export function SessionCard({ session, studyId, onGenerated }: Props) {
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)

  async function generate() {
    setGenerating(true)
    setError(null)
    try {
      const result = await api.generation.session(studyId, session.week)
      onGenerated(result)
      setExpanded(true)
    } catch (e) {
      setError(String(e))
    } finally {
      setGenerating(false)
    }
  }

  const hasContent = session.status !== "stub"

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 flex items-center justify-between">
        <div
          className="flex items-center gap-4 flex-1 min-w-0 cursor-pointer"
          onClick={() => hasContent && setExpanded(e => !e)}
        >
          <span className="text-xs font-medium text-gray-400 w-12 shrink-0">Wk {session.week}</span>
          <div className="min-w-0">
            <div className="font-medium text-gray-900">{session.title}</div>
            <div className="text-sm text-gray-400">{session.passage}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-4">
          {error && <span className="text-xs text-red-500">{error}</span>}
          {!hasContent && (
            <button
              onClick={generate}
              disabled={generating}
              className="text-xs bg-brand-50 hover:bg-brand-100 text-brand-700 font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
            >
              {generating ? "Generating..." : "Generate session"}
            </button>
          )}
          {hasContent && (
            <span
              className="text-gray-400 text-sm cursor-pointer"
              onClick={() => setExpanded(e => !e)}
            >
              {expanded ? "▲" : "▼"}
            </span>
          )}
        </div>
      </div>

      {expanded && session.content && (
        <div className="border-t border-gray-100 px-6 py-5 space-y-5">
          <GoalSection goals={session.content.goals} />
          <OpeningQuestion question={session.content.openingQuestion.question} />
          <Questions questions={session.content.questions} />
          {session.content.nextWeekReading && (
            <div className="text-sm text-gray-500">
              <span className="font-medium text-gray-700">For next week:</span>{" "}
              {session.content.nextWeekReading}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function GoalSection({ goals }: { goals: Session["content"] extends null ? never : NonNullable<Session["content"]>["goals"] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Goals</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        <GoalGroup label="Know" items={goals.know} color="blue" />
        <GoalGroup label="Feel" items={goals.feel} color="purple" />
        <GoalGroup label="Act" items={goals.act} color="green" />
      </div>
    </div>
  )
}

function GoalGroup({ label, items, color }: { label: string; items: string[]; color: string }) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700",
    purple: "bg-purple-50 text-purple-700",
    green: "bg-green-50 text-green-700",
  }
  return (
    <div className={`${colors[color] ?? ""} rounded-lg px-4 py-3`}>
      <div className="text-xs font-semibold uppercase tracking-wider opacity-60 mb-2">{label}</div>
      <ul className="space-y-1">
        {items.map((item, i) => <li key={i} className="text-sm">{item}</li>)}
      </ul>
    </div>
  )
}

function OpeningQuestion({ question }: { question: string }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Opening Question</h3>
      <p className="text-gray-700 italic">"{question}"</p>
    </div>
  )
}

function Questions({ questions }: { questions: NonNullable<Session["content"]>["questions"] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Discussion Questions</h3>
      <div className="space-y-4">
        <QuestionGroup label="Observation" items={questions.observation} />
        <QuestionGroup label="Interpretation" items={questions.interpretation} />
        <QuestionGroup label="Application" items={questions.application} />
      </div>
    </div>
  )
}

function QuestionGroup({ label, items }: { label: string; items: DiscussionQuestion[] }) {
  return (
    <div>
      <div className="text-xs font-medium text-gray-400 mb-1.5">{label}</div>
      <ol className="space-y-1.5">
        {items.map((q, i) => (
          <li key={i} className="text-sm text-gray-700 flex gap-2">
            <span className="text-gray-300 shrink-0">{i + 1}.</span>
            <span>{q.question}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
