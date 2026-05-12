import type { Session } from "@lampstand/types"
import { SessionRepository } from "../db/repositories/session.repository"
import { SlideDeckRepository } from "../db/repositories/slide-deck.repository"
import { StudyRepository } from "../db/repositories/study.repository"
import { SlidesService } from "../slides/slides.service"
import { GenerationService } from "./generation.service"

export type BulkGenerationJobStatus = "queued" | "running" | "completed" | "completed_with_errors" | "failed"

export type BulkGenerationJob = {
  id: string
  studyId: string
  status: BulkGenerationJobStatus
  totalSteps: number
  completedSteps: number
  currentStep: string
  errors: string[]
  createdAt: number
  updatedAt: number
  completedAt: number | null
}

const jobs = new Map<string, BulkGenerationJob>()

function concurrencyLimit(): number {
  const parsed = Number(process.env.BULK_GENERATION_CONCURRENCY ?? 24)
  if (!Number.isFinite(parsed) || parsed < 1) return 24
  return Math.floor(parsed)
}

function update(job: BulkGenerationJob, patch: Partial<BulkGenerationJob>) {
  Object.assign(job, patch, { updatedAt: Date.now() })
  jobs.set(job.id, job)
}

function completeStep(job: BulkGenerationJob, currentStep: string) {
  update(job, {
    completedSteps: Math.min(job.completedSteps + 1, job.totalSteps),
    currentStep,
  })
}

function addError(job: BulkGenerationJob, message: string) {
  update(job, { errors: [...job.errors, message] })
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0

  async function runWorker() {
    while (true) {
      const currentIndex = index++
      const item = items[currentIndex]
      if (item === undefined) return
      await worker(item)
    }
  }

  const size = Math.min(concurrency, Math.max(items.length, 1))
  await Promise.all(Array.from({ length: size }, runWorker))
}

function countSteps(studyId: string, sessions: Session[]): number {
  let total = 0
  for (const session of sessions) {
    if (session.status === "stub" || !session.content) total++
    if (!SlideDeckRepository.findBySession(studyId, session.week)) total++
  }
  return Math.max(total, 1)
}

async function generateSession(studyId: string, week: number): Promise<void> {
  const study = StudyRepository.findById(studyId)
  if (!study) throw new Error("Study not found")

  const stub = study.sessions[week - 1]
  if (!stub) throw new Error(`Invalid week ${week}`)

  const content = await GenerationService.buildSession(study, week)
  SessionRepository.upsert({
    id: crypto.randomUUID(),
    studyId,
    week,
    title: stub.title,
    passage: stub.passage,
    content,
    status: "generated",
  })
}

async function run(job: BulkGenerationJob) {
  update(job, { status: "running", currentStep: "Preparing study generation..." })

  try {
    const concurrency = concurrencyLimit()
    const initialSessions = SessionRepository.findByStudy(job.studyId)
    const sessionsToGenerate = initialSessions.filter(session => session.status === "stub" || !session.content)

    if (sessionsToGenerate.length > 0) {
      update(job, { currentStep: `Generating ${sessionsToGenerate.length} sessions with concurrency ${concurrency}...` })
      await runPool(sessionsToGenerate, concurrency, async (session) => {
        try {
          await generateSession(job.studyId, session.week)
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err)
          addError(job, `Week ${session.week} session failed: ${message}`)
        } finally {
          completeStep(job, `Generating sessions... ${job.completedSteps + 1} of ${job.totalSteps} steps complete`)
        }
      })
    }

    const latestSessions = SessionRepository.findByStudy(job.studyId)
    const slidesToGenerate = latestSessions.filter(session =>
      session.content && !SlideDeckRepository.findBySession(job.studyId, session.week)
    )

    if (slidesToGenerate.length > 0) {
      update(job, { currentStep: `Generating ${slidesToGenerate.length} slide decks with concurrency ${concurrency}...` })
      await runPool(slidesToGenerate, concurrency, async (session) => {
        try {
          await SlidesService.generateSessionDeck(job.studyId, session.week)
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err)
          addError(job, `Week ${session.week} slides failed: ${message}`)
        } finally {
          completeStep(job, `Generating slides... ${job.completedSteps + 1} of ${job.totalSteps} steps complete`)
        }
      })
    }

    const status: BulkGenerationJobStatus = job.errors.length > 0 ? "completed_with_errors" : "completed"
    update(job, {
      status,
      completedSteps: Math.min(job.completedSteps, job.totalSteps),
      currentStep: status === "completed"
        ? "All sessions and slides are ready."
        : "Generation completed with some errors.",
      completedAt: Date.now(),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    update(job, {
      status: "failed",
      currentStep: "Generation stopped.",
      errors: [...job.errors, message],
      completedAt: Date.now(),
    })
  }
}

export const BulkGenerationService = {
  start(studyId: string): BulkGenerationJob {
    const study = StudyRepository.findById(studyId)
    if (!study) throw new Error("Study not found")

    const sessions = SessionRepository.findByStudy(studyId)
    const job: BulkGenerationJob = {
      id: crypto.randomUUID(),
      studyId,
      status: "queued",
      totalSteps: countSteps(studyId, sessions),
      completedSteps: 0,
      currentStep: "Queued...",
      errors: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      completedAt: null,
    }

    jobs.set(job.id, job)
    void run(job)
    return job
  },

  find(jobId: string): BulkGenerationJob | null {
    return jobs.get(jobId) ?? null
  },
}
