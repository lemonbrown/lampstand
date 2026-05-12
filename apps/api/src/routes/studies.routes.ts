import { Hono } from "hono"
import type { AppEnv } from "../types"
import { requireAuth } from "../middleware/auth.middleware"
import { StudyRepository } from "../db/repositories/study.repository"
import { SessionRepository } from "../db/repositories/session.repository"
import { LeaderRepository } from "../db/repositories/leader.repository"
import { AvailabilityRepository } from "../db/repositories/availability.repository"
import { StudyLeaderRepository } from "../db/repositories/study-leader.repository"

const studies = new Hono<AppEnv>()

studies.use("*", requireAuth)

studies.get("/", (c) => {
  return c.json(StudyRepository.findAll(c.get("orgId")))
})

// Studies the current user's leader is assigned to (with availability status)
studies.get("/assigned", (c) => {
  const leader = LeaderRepository.findByUserId(c.get("orgId"), c.get("userId"))
  if (!leader) return c.json([])
  const studyIds = StudyLeaderRepository.findAssignedStudyIds(leader.id)
  const result = studyIds.map(studyId => {
    const study = StudyRepository.findById(studyId)
    if (!study) return null
    const hasAvailability = AvailabilityRepository.hasAny(studyId, leader.id)
    return { study, hasAvailability }
  }).filter(Boolean)
  return c.json(result)
})

studies.get("/:id", (c) => {
  const study = StudyRepository.findById(c.req.param("id"))
  if (!study) return c.json({ error: "Not found" }, 404)
  return c.json(study)
})

studies.get("/:id/sessions", (c) => {
  const study = StudyRepository.findById(c.req.param("id"))
  if (!study) return c.json({ error: "Not found" }, 404)
  return c.json(SessionRepository.findByStudy(c.req.param("id")))
})

studies.get("/:id/sessions/:week", (c) => {
  const week = Number(c.req.param("week"))
  if (isNaN(week)) return c.json({ error: "Invalid week" }, 400)
  const session = SessionRepository.findByWeek(c.req.param("id"), week)
  if (!session) return c.json({ error: "Not found" }, 404)
  return c.json(session)
})

studies.patch("/:id", async (c) => {
  const patch = await c.req.json()
  const updated = StudyRepository.update(c.req.param("id"), patch)
  if (!updated) return c.json({ error: "Not found" }, 404)
  return c.json(updated)
})

studies.delete("/:id", (c) => {
  const deleted = StudyRepository.delete(c.req.param("id"))
  if (!deleted) return c.json({ error: "Not found" }, 404)
  return c.json({ success: true })
})

studies.get("/:id/availability", (c) => {
  return c.json(AvailabilityRepository.findByStudy(c.req.param("id")))
})

studies.post("/:id/availability", async (c) => {
  const { weeks } = await c.req.json<{ weeks: number[] }>()
  if (!Array.isArray(weeks)) return c.json({ error: "weeks must be an array" }, 400)
  const leader = LeaderRepository.findByUserId(c.get("orgId"), c.get("userId"))
  if (!leader) return c.json({ error: "You are not in the leader pool" }, 403)
  AvailabilityRepository.replaceForLeader(c.req.param("id"), leader.id, weeks)
  return c.json({ success: true })
})

studies.post("/:id/sessions/swap", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const { weekA, weekB } = await c.req.json<{ weekA: number; weekB: number }>()
  if (!weekA || !weekB || weekA === weekB) return c.json({ error: "Invalid weeks" }, 400)
  const result = SessionRepository.swap(c.req.param("id"), weekA, weekB)
  if (!result) return c.json({ error: "Sessions not found" }, 404)
  return c.json(result)
})

studies.patch("/:id/sessions/:week/date", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const week = Number(c.req.param("week"))
  if (isNaN(week)) return c.json({ error: "Invalid week" }, 400)
  const { date } = await c.req.json<{ date: string | null }>()
  const session = SessionRepository.setDate(c.req.param("id"), week, date ?? null)
  if (!session) return c.json({ error: "Session not found" }, 404)
  return c.json(session)
})

studies.post("/:id/sessions/clear-dates", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  SessionRepository.clearDateOverrides(c.req.param("id"))
  return c.json({ success: true })
})

studies.patch("/:id/sessions/:week/assign", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const week = Number(c.req.param("week"))
  if (isNaN(week)) return c.json({ error: "Invalid week" }, 400)
  const { leaderId } = await c.req.json<{ leaderId: string | null }>()
  const session = SessionRepository.assign(c.req.param("id"), week, leaderId ?? null)
  if (!session) return c.json({ error: "Session not found" }, 404)
  return c.json(session)
})

// Study-scoped leader pool

studies.get("/:id/leaders", (c) => {
  return c.json(StudyLeaderRepository.findByStudy(c.req.param("id")))
})

studies.post("/:id/leaders", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const { leaderId } = await c.req.json<{ leaderId: string }>()
  const leader = LeaderRepository.findById(leaderId)
  if (!leader) return c.json({ error: "Leader not found" }, 404)
  StudyLeaderRepository.add(c.req.param("id"), leaderId)
  return c.json(leader)
})

studies.delete("/:id/leaders/:leaderId", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  StudyLeaderRepository.remove(c.req.param("id"), c.req.param("leaderId"))
  return c.json({ success: true })
})

// Auto-assign: round-robin available leaders across unassigned weeks

studies.post("/:id/auto-assign", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const studyId = c.req.param("id")
  const sessions = SessionRepository.findByStudy(studyId)
  const studyLeaders = StudyLeaderRepository.findByStudy(studyId)
  const availability = AvailabilityRepository.findByStudy(studyId)

  const availSet = new Set(availability.map(a => `${a.leaderId}:${a.week}`))
  const assignCount = new Map<string, number>(studyLeaders.map(l => [l.id, 0]))

  // Count existing assignments
  for (const s of sessions) {
    if (s.assignedLeaderId && assignCount.has(s.assignedLeaderId)) {
      assignCount.set(s.assignedLeaderId, (assignCount.get(s.assignedLeaderId) ?? 0) + 1)
    }
  }

  const updated: typeof sessions = []
  for (const s of sessions) {
    if (s.assignedLeaderId !== null) continue
    // Find available leaders for this week, pick least-loaded
    const candidates = studyLeaders.filter(l => availSet.has(`${l.id}:${s.week}`))
    if (candidates.length === 0) continue
    candidates.sort((a, b) => (assignCount.get(a.id) ?? 0) - (assignCount.get(b.id) ?? 0))
    const pick = candidates[0]!
    const result = SessionRepository.assign(studyId, s.week, pick.id)
    if (result) {
      updated.push(result)
      assignCount.set(pick.id, (assignCount.get(pick.id) ?? 0) + 1)
    }
  }

  return c.json(updated)
})

export { studies }
