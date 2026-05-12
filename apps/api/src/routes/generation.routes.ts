import { Hono } from "hono"
import type { Context } from "hono"
import type { StudyInputs } from "@lampstand/types"
import type { AppEnv } from "../types"
import { requireAuth } from "../middleware/auth.middleware"
import { GenerationService } from "../generation/generation.service"
import { BulkGenerationService } from "../generation/bulk-generation.service"
import { StudyRepository } from "../db/repositories/study.repository"
import { SessionRepository } from "../db/repositories/session.repository"

const generation = new Hono<AppEnv>()

generation.use("*", requireAuth)

generation.use("*", async (c, next) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  await next()
})

function apiError(c: Context, err: unknown, status: 400 | 500 = 500) {
  const message = err instanceof Error ? err.message : String(err)
  console.error("[generation]", message)
  return c.json({ error: message }, status)
}

generation.post("/angles", async (c) => {
  const { topic, context } = await c.req.json<{ topic: string; context: Record<string, unknown> }>()
  if (!topic) return c.json({ error: "topic is required" }, 400)
  try {
    const angles = await GenerationService.getAngles(topic, context ?? {})
    return c.json(angles)
  } catch (err) {
    return apiError(c, err)
  }
})

generation.post("/plan", async (c) => {
  const inputs = await c.req.json<StudyInputs>()
  if (!inputs.topic || !inputs.angle) return c.json({ error: "topic and angle are required" }, 400)
  try {
    const plan = await GenerationService.buildPlan(inputs)

    const study = StudyRepository.create({
      id: crypto.randomUUID(),
      orgId: c.get("orgId"),
      title: plan.title,
      topic: inputs.topic,
      description: plan.description,
      angle: inputs.angle,
      context: inputs.context,
      sessions: plan.sessions,
      seriesGuide: null,
      status: "draft",
      seriesId: null,
      track: null,
      startDate: null,
      cadenceDays: 7,
      skipSlots: [],
    })

    const stubs = plan.sessions.map(s =>
      SessionRepository.upsert({
        id: crypto.randomUUID(),
        studyId: study.id,
        week: s.week,
        title: s.title,
        passage: s.passage,
        content: null,
        status: "stub",
      })
    )

    return c.json({ study, sessions: stubs }, 201)
  } catch (err) {
    return apiError(c, err)
  }
})

generation.post("/series-guide/:studyId", async (c) => {
  const study = StudyRepository.findById(c.req.param("studyId"))
  if (!study) return c.json({ error: "Study not found" }, 404)
  try {
    const seriesGuide = await GenerationService.buildSeriesGuide(study)
    const updated = StudyRepository.update(study.id, { seriesGuide })
    if (!updated) return c.json({ error: "Failed to save series guide" }, 500)
    return c.json(updated)
  } catch (err) {
    return apiError(c, err)
  }
})

generation.post("/session/:studyId/:week", async (c) => {
  const studyId = c.req.param("studyId")
  const week = Number(c.req.param("week"))
  if (isNaN(week)) return c.json({ error: "Invalid week" }, 400)

  const study = StudyRepository.findById(studyId)
  if (!study) return c.json({ error: "Study not found" }, 404)

  try {
    const content = await GenerationService.buildSession(study, week)
    const stub = study.sessions[week - 1]
    if (!stub) return c.json({ error: "Invalid week" }, 400)

    const session = SessionRepository.upsert({
      id: crypto.randomUUID(),
      studyId,
      week,
      title: stub.title,
      passage: stub.passage,
      content,
      status: "generated",
    })

    return c.json(session)
  } catch (err) {
    return apiError(c, err)
  }
})

generation.post("/study/:studyId/all", async (c) => {
  try {
    const job = BulkGenerationService.start(c.req.param("studyId"))
    return c.json(job, 202)
  } catch (err) {
    return apiError(c, err)
  }
})

generation.get("/jobs/:jobId", (c) => {
  const job = BulkGenerationService.find(c.req.param("jobId"))
  if (!job) return c.json({ error: "Job not found" }, 404)
  return c.json(job)
})

export { generation }
