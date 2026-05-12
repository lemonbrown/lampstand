import type { Study, StudyStatus, SeriesGuide } from "@lampstand/types"
import db from "../client"

type StudyRow = {
  id: string
  title: string
  topic: string
  description: string
  config: string
  sessions: string
  series_guide: string | null
  status: string
  series_id: string | null
  track: string | null
  start_date: string | null
  cadence_days: number
  skip_slots: string
  created_at: number
  updated_at: number
}

function toStudy(row: StudyRow): Study {
  return {
    id: row.id,
    title: row.title,
    topic: row.topic,
    description: row.description,
    status: row.status as StudyStatus,
    seriesGuide: row.series_guide ? (JSON.parse(row.series_guide) as SeriesGuide) : null,
    seriesId: row.series_id,
    track: row.track,
    startDate: row.start_date,
    cadenceDays: row.cadence_days ?? 7,
    skipSlots: row.skip_slots ? (JSON.parse(row.skip_slots) as number[]) : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...JSON.parse(row.config),
    sessions: JSON.parse(row.sessions),
  }
}

export const StudyRepository = {
  findAll(orgId: string): Study[] {
    const rows = db.query<StudyRow, [string]>("SELECT * FROM studies WHERE org_id = ? ORDER BY created_at DESC").all(orgId)
    return rows.map(toStudy)
  },

  findById(id: string): Study | null {
    const row = db.query<StudyRow, [string]>("SELECT * FROM studies WHERE id = ?").get(id)
    return row ? toStudy(row) : null
  },

  create(study: Omit<Study, "createdAt" | "updatedAt"> & { orgId: string }): Study {
    const now = Date.now()
    const { id, title, topic, description, status, sessions, seriesGuide, seriesId, track, startDate, cadenceDays, skipSlots, orgId, ...config } = study
    db.query(`
      INSERT INTO studies (id, org_id, title, topic, description, config, sessions, series_guide, status, series_id, track, start_date, cadence_days, skip_slots, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, orgId, title, topic, description, JSON.stringify(config), JSON.stringify(sessions), seriesGuide ? JSON.stringify(seriesGuide) : null, status, seriesId ?? null, track ?? null, startDate ?? null, cadenceDays ?? 7, JSON.stringify(skipSlots ?? []), now, now)
    return { ...study, createdAt: now, updatedAt: now }
  },

  update(id: string, patch: Partial<Pick<Study, "title" | "description" | "sessions" | "status" | "seriesGuide" | "seriesId" | "track" | "startDate" | "cadenceDays" | "skipSlots">>): Study | null {
    const existing = StudyRepository.findById(id)
    if (!existing) return null
    const updated = { ...existing, ...patch, updatedAt: Date.now() }
    const { title, topic, description, status, sessions, seriesGuide, seriesId, track, startDate, cadenceDays, skipSlots, createdAt, updatedAt, ...config } = updated
    db.query(`
      UPDATE studies
      SET title=?, topic=?, description=?, config=?, sessions=?, series_guide=?, status=?,
          series_id=?, track=?, start_date=?, cadence_days=?, skip_slots=?, updated_at=?
      WHERE id=?
    `).run(title, topic, description, JSON.stringify(config), JSON.stringify(sessions), seriesGuide ? JSON.stringify(seriesGuide) : null, status, seriesId ?? null, track ?? null, startDate ?? null, cadenceDays ?? 7, JSON.stringify(skipSlots ?? []), updatedAt, id)
    return updated
  },

  delete(id: string): boolean {
    const result = db.query<unknown, [string]>("DELETE FROM studies WHERE id = ?").run(id)
    return (result as { changes: number }).changes > 0
  },
}
