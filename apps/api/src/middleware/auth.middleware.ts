import { getCookie } from "hono/cookie"
import type { MiddlewareHandler } from "hono"
import type { AppEnv } from "../types"
import { AuthSessionRepository } from "../db/repositories/auth-session.repository"
import { MembershipRepository } from "../db/repositories/membership.repository"

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = getCookie(c, "session")
  if (!token) return c.json({ error: "Unauthorized" }, 401)

  const userId = AuthSessionRepository.findUserId(token)
  if (!userId) return c.json({ error: "Unauthorized" }, 401)

  const membership = MembershipRepository.findByUser(userId)
  if (!membership) return c.json({ error: "No organization" }, 403)

  c.set("userId", userId)
  c.set("orgId", membership.orgId)
  c.set("userRole", membership.role)

  await next()
}
