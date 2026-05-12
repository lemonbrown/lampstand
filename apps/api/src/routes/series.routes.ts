import { Hono } from "hono"
import type { AppEnv } from "../types"
import { requireAuth } from "../middleware/auth.middleware"
import { SeriesRepository } from "../db/repositories/series.repository"
import { LeaderRepository } from "../db/repositories/leader.repository"
import { StudyLeaderRepository } from "../db/repositories/study-leader.repository"
import { StudyRepository } from "../db/repositories/study.repository"

const series = new Hono<AppEnv>()

series.use("*", requireAuth)

series.get("/", (c) => {
  return c.json(SeriesRepository.findAllByOrg(c.get("orgId")))
})

series.post("/", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const { name } = await c.req.json<{ name: string }>()
  if (!name?.trim()) return c.json({ error: "name is required" }, 400)
  return c.json(SeriesRepository.create(c.get("orgId"), name.trim()))
})

series.delete("/:id", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  SeriesRepository.delete(c.req.param("id"))
  return c.json({ success: true })
})

series.get("/:id/leaders", (c) => {
  return c.json(SeriesRepository.findLeaders(c.req.param("id")))
})

series.post("/:id/leaders", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const { leaderId } = await c.req.json<{ leaderId: string }>()
  const leader = LeaderRepository.findById(leaderId)
  if (!leader) return c.json({ error: "Leader not found" }, 404)
  SeriesRepository.addLeader(c.req.param("id"), leaderId)
  return c.json(leader)
})

series.delete("/:id/leaders/:leaderId", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  SeriesRepository.removeLeader(c.req.param("id"), c.req.param("leaderId"))
  return c.json({ success: true })
})

// Sync series leaders into a study's leader pool (adds any missing, non-destructive)
series.post("/:id/sync-study/:studyId", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const { id: seriesId, studyId } = c.req.param()
  const study = StudyRepository.findById(studyId)
  if (!study || study.seriesId !== seriesId) return c.json({ error: "Not found" }, 404)
  const seriesLeaders = SeriesRepository.findLeaders(seriesId)
  const existing = new Set(StudyLeaderRepository.findByStudy(studyId).map(l => l.id))
  for (const leader of seriesLeaders) {
    if (!existing.has(leader.id)) StudyLeaderRepository.add(studyId, leader.id)
  }
  return c.json(StudyLeaderRepository.findByStudy(studyId))
})

export { series }
