import type { Series, Leader } from "@lampstand/types"
import db from "../client"

type SeriesRow = {
  id: string
  name: string
  created_at: number
}

type LeaderRow = {
  id: string
  name: string
  user_id: string | null
  email: string | null
  created_at: number
}

function toSeries(row: SeriesRow): Series {
  return { id: row.id, name: row.name, createdAt: row.created_at }
}

function toLeader(row: LeaderRow): Leader {
  return { id: row.id, name: row.name, userId: row.user_id, email: row.email, createdAt: row.created_at }
}

export const SeriesRepository = {
  findAllByOrg(orgId: string): Series[] {
    const rows = db.query<SeriesRow, [string]>(
      "SELECT id, name, created_at FROM series WHERE org_id = ? ORDER BY created_at ASC"
    ).all(orgId)
    return rows.map(toSeries)
  },

  create(orgId: string, name: string): Series {
    const id = crypto.randomUUID()
    const now = Date.now()
    db.query("INSERT INTO series (id, org_id, name, created_at) VALUES (?, ?, ?, ?)").run(id, orgId, name, now)
    return { id, name, createdAt: now }
  },

  delete(id: string): boolean {
    const result = db.query<unknown, [string]>("DELETE FROM series WHERE id = ?").run(id)
    return (result as { changes: number }).changes > 0
  },

  findLeaders(seriesId: string): Leader[] {
    const rows = db.query<LeaderRow, [string]>(`
      SELECT l.id, l.name, l.user_id, u.email, l.created_at
      FROM series_leaders sl
      JOIN leaders l ON l.id = sl.leader_id
      LEFT JOIN users u ON u.id = l.user_id
      WHERE sl.series_id = ?
      ORDER BY l.name ASC
    `).all(seriesId)
    return rows.map(toLeader)
  },

  addLeader(seriesId: string, leaderId: string): void {
    db.query(`
      INSERT OR IGNORE INTO series_leaders (id, series_id, leader_id, created_at)
      VALUES (?, ?, ?, ?)
    `).run(crypto.randomUUID(), seriesId, leaderId, Date.now())
  },

  removeLeader(seriesId: string, leaderId: string): void {
    db.query("DELETE FROM series_leaders WHERE series_id = ? AND leader_id = ?").run(seriesId, leaderId)
  },
}
