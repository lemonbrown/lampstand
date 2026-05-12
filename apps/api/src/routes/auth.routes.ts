import { Hono } from "hono"
import { setCookie, deleteCookie, getCookie } from "hono/cookie"
import type { AppEnv } from "../types"
import { UserRepository } from "../db/repositories/user.repository"
import { OrgRepository } from "../db/repositories/org.repository"
import { MembershipRepository } from "../db/repositories/membership.repository"
import { AuthSessionRepository } from "../db/repositories/auth-session.repository"
import { InviteRepository } from "../db/repositories/invite.repository"

const auth = new Hono<AppEnv>()

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "Lax" as const,
  path: "/",
  maxAge: 30 * 24 * 60 * 60,
}

auth.post("/register", async (c) => {
  const body = await c.req.json<{
    name: string
    email: string
    password: string
    orgName?: string
    inviteCode?: string
  }>()

  const { name, email, password, orgName, inviteCode } = body

  if (!name || !email || !password) {
    return c.json({ error: "name, email and password are required" }, 400)
  }
  if (!orgName && !inviteCode) {
    return c.json({ error: "Either orgName (to create an org) or inviteCode is required" }, 400)
  }

  const existing = UserRepository.findByEmail(email)
  if (existing) return c.json({ error: "Email already registered" }, 409)

  let orgId: string
  let role: "admin" | "member"

  if (inviteCode) {
    const invite = InviteRepository.findByCode(inviteCode)
    if (!invite) return c.json({ error: "Invalid invite code" }, 400)
    orgId = invite.orgId
    role = "member"
  } else {
    const org = OrgRepository.create({ id: crypto.randomUUID(), name: orgName! })
    orgId = org.id
    role = "admin"
  }

  const passwordHash = await Bun.password.hash(password)
  const user = UserRepository.create({ id: crypto.randomUUID(), email, passwordHash, name })
  MembershipRepository.create({ id: crypto.randomUUID(), userId: user.id, orgId, role })

  const token = AuthSessionRepository.create(user.id)
  setCookie(c, "session", token, COOKIE_OPTS)

  const org = OrgRepository.findById(orgId)
  return c.json({ user, org, role }, 201)
})

auth.post("/login", async (c) => {
  const { email, password } = await c.req.json<{ email: string; password: string }>()
  if (!email || !password) return c.json({ error: "email and password are required" }, 400)

  const user = UserRepository.findByEmail(email)
  if (!user) return c.json({ error: "Invalid credentials" }, 401)

  const valid = await Bun.password.verify(password, user.passwordHash)
  if (!valid) return c.json({ error: "Invalid credentials" }, 401)

  const membership = MembershipRepository.findByUser(user.id)
  if (!membership) return c.json({ error: "No organization" }, 403)

  const token = AuthSessionRepository.create(user.id)
  setCookie(c, "session", token, COOKIE_OPTS)

  const org = OrgRepository.findById(membership.orgId)
  const { passwordHash: _, ...safeUser } = user
  return c.json({ user: safeUser, org, role: membership.role })
})

auth.post("/logout", (c) => {
  const token = getCookie(c, "session")
  if (token) AuthSessionRepository.delete(token)
  deleteCookie(c, "session", { path: "/" })
  return c.json({ success: true })
})

auth.get("/me", async (c) => {
  const token = getCookie(c, "session")
  if (!token) return c.json({ error: "Unauthorized" }, 401)

  const userId = AuthSessionRepository.findUserId(token)
  if (!userId) return c.json({ error: "Unauthorized" }, 401)

  const user = UserRepository.findById(userId)
  if (!user) return c.json({ error: "Unauthorized" }, 401)

  const membership = MembershipRepository.findByUser(userId)
  if (!membership) return c.json({ error: "No organization" }, 403)

  const org = OrgRepository.findById(membership.orgId)
  return c.json({ user, org, role: membership.role })
})

export { auth }
