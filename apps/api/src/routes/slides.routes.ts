import { Hono } from "hono"
import type { Context } from "hono"
import type { AppEnv } from "../types"
import { requireAuth } from "../middleware/auth.middleware"
import { SlidesService } from "../slides/slides.service"

const slides = new Hono<AppEnv>()

slides.use("*", requireAuth)

function apiError(c: Context, err: unknown, status: 400 | 500 = 400) {
  const message = err instanceof Error ? err.message : String(err)
  console.error("[slides]", message)
  return c.json({ error: message }, status)
}

function weekParam(c: Context): number {
  const week = Number(c.req.param("week"))
  if (Number.isNaN(week)) throw new Error("Invalid week")
  return week
}

slides.get("/session/:studyId/:week", async (c) => {
  try {
    return c.json(SlidesService.buildSessionDeck(c.req.param("studyId"), weekParam(c)))
  } catch (err) {
    return apiError(c, err)
  }
})

slides.get("/session/:studyId/:week/status", (c) => {
  try {
    const deck = SlidesService.findSessionDeck(c.req.param("studyId"), weekParam(c))
    return c.json({ generated: deck !== null, deck })
  } catch (err) {
    return apiError(c, err)
  }
})

slides.post("/session/:studyId/:week", async (c) => {
  if (c.get("userRole") !== "admin") return c.json({ error: "Forbidden" }, 403)
  try {
    return c.json(await SlidesService.generateSessionDeck(c.req.param("studyId"), weekParam(c)), 201)
  } catch (err) {
    return apiError(c, err)
  }
})

slides.get("/session/:studyId/:week/html", async (c) => {
  try {
    return c.html(SlidesService.buildSessionHtml(c.req.param("studyId"), weekParam(c)))
  } catch (err) {
    return apiError(c, err)
  }
})

slides.get("/session/:studyId/:week/pptx", async (c) => {
  try {
    const result = await SlidesService.buildSessionPptx(c.req.param("studyId"), weekParam(c))
    c.header("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation")
    c.header("Content-Disposition", `attachment; filename="${result.fileName}"`)
    return c.body(result.data)
  } catch (err) {
    return apiError(c, err)
  }
})

export { slides }
