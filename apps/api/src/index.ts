import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { migrate } from "./db/schema"
import { auth } from "./routes/auth.routes"
import { org } from "./routes/org.routes"
import { studies } from "./routes/studies.routes"
import { series } from "./routes/series.routes"
import { generation } from "./routes/generation.routes"
import { slides } from "./routes/slides.routes"

process.on("uncaughtException", (err) => {
  console.error("[uncaughtException]", err)
})
process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason)
})

migrate()

const app = new Hono()

app.onError((err, c) => {
  console.error("[hono error]", err)
  return c.json({ error: err.message }, 500)
})

app.use("*", logger())
app.use("*", cors({ origin: "http://localhost:5173" }))

app.route("/api/auth", auth)
app.route("/api/org", org)
app.route("/api/studies", studies)
app.route("/api/series", series)
app.route("/api/generation", generation)
app.route("/api/slides", slides)

app.get("/health", (c) => c.json({ ok: true }))

export default {
  port: Number(process.env.PORT ?? 3000),
  idleTimeout: 0,
  fetch: app.fetch,
}
