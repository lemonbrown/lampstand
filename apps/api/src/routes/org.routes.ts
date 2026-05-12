import { Hono } from "hono"
import type { AppEnv } from "../types"
import { requireAuth } from "../middleware/auth.middleware"
import { OrgRepository } from "../db/repositories/org.repository"
import { InviteRepository } from "../db/repositories/invite.repository"
import { MembershipRepository } from "../db/repositories/membership.repository"
import { LeaderRepository } from "../db/repositories/leader.repository"

const org = new Hono<AppEnv>()

// Preview an invite before registering (public)
org.get("/invites/:code", (c) => {
  const invite = InviteRepository.findByCode(c.req.param("code"))
  if (!invite) return c.json({ error: "Invalid invite code" }, 404)
  const orgData = OrgRepository.findById(invite.orgId)
  if (!orgData) return c.json({ error: "Organization not found" }, 404)
  return c.json({ orgName: orgData.name, code: invite.code })
})

// All routes below require auth
org.use("*", requireAuth)

org.get("/", (c) => {
  const orgData = OrgRepository.findById(c.get("orgId"))
  if (!orgData) return c.json({ error: "Not found" }, 404)
  return c.json(orgData)
})

// Generate (or regenerate) invite code — admin only
org.post("/invites", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const invite = InviteRepository.upsertForOrg(c.get("orgId"), c.get("userId"))
  return c.json({ code: invite.code })
})

// Get current invite code
org.get("/invites", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const invite = InviteRepository.findByOrg(c.get("orgId"))
  return c.json({ code: invite?.code ?? null })
})

org.get("/members", (c) => {
  return c.json(MembershipRepository.findAllByOrg(c.get("orgId")))
})

org.get("/leaders", (c) => {
  return c.json(LeaderRepository.findAllByOrg(c.get("orgId")))
})

org.post("/leaders", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const { name, userId } = await c.req.json<{ name: string; userId?: string }>()
  if (!name?.trim()) return c.json({ error: "name is required" }, 400)
  const leader = LeaderRepository.create({ orgId: c.get("orgId"), name: name.trim(), userId: userId ?? null })
  return c.json(leader, 201)
})

org.delete("/leaders/:id", (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  const deleted = LeaderRepository.delete(c.req.param("id"))
  if (!deleted) return c.json({ error: "Not found" }, 404)
  return c.json({ success: true })
})

export { org }
