import type { Session, SessionContent, SessionStatus } from "@lampstand/types"
import db from "../client"

type SessionRow = {
  id: string
  study_id: string
  week: number
  title: string
  passage: string
  content: string | null
  status: string
  assigned_leader_id: string | null
  scheduled_date: string | null
  updated_at: number
}

function toSession(row: SessionRow): Session {
  return {
    id: row.id,
    studyId: row.study_id,
    week: row.week,
    title: row.title,
    passage: row.passage,
    content: row.content ? (JSON.parse(row.content) as SessionContent) : null,
    status: row.status as SessionStatus,
    assignedLeaderId: row.assigned_leader_id,
    scheduledDate: row.scheduled_date,
    updatedAt: row.updated_at,
  }
}

export const SessionRepository = {
  findByStudy(studyId: string): Session[] {
    const rows = db.query<SessionRow, [string]>(
      "SELECT * FROM sessions WHERE study_id = ? ORDER BY week ASC"
    ).all(studyId)
    return rows.map(toSession)
  },

  findByWeek(studyId: string, week: number): Session | null {
    const row = db.query<SessionRow, [string, number]>(
      "SELECT * FROM sessions WHERE study_id = ? AND week = ?"
    ).get(studyId, week)
    return row ? toSession(row) : null
  },

  upsert(session: Omit<Session, "updatedAt" | "assignedLeaderId" | "scheduledDate">): Session {
    const now = Date.now()
    db.query(`
      INSERT INTO sessions (id, study_id, week, title, passage, content, status, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(study_id, week) DO UPDATE SET
        title=excluded.title,
        passage=excluded.passage,
        content=excluded.content,
        status=excluded.status,
        updated_at=excluded.updated_at
    `).run(
      session.id, session.studyId, session.week,
      session.title, session.passage,
      session.content ? JSON.stringify(session.content) : null,
      session.status, now
    )
    return { ...session, assignedLeaderId: null, scheduledDate: null, updatedAt: now }
  },

  // Swaps content (title, passage, content, status) between two sessions — assignments and week slots stay put
  swap(studyId: string, weekA: number, weekB: number): [Session, Session] | null {
    const a = SessionRepository.findByWeek(studyId, weekA)
    const b = SessionRepository.findByWeek(studyId, weekB)
    if (!a || !b) return null
    const now = Date.now()
    db.transaction(() => {
      db.query(`UPDATE sessions SET title=?, passage=?, content=?, status=?, updated_at=? WHERE study_id=? AND week=?`)
        .run(b.title, b.passage, b.content ? JSON.stringify(b.content) : null, b.status, now, studyId, weekA)
      db.query(`UPDATE sessions SET title=?, passage=?, content=?, status=?, updated_at=? WHERE study_id=? AND week=?`)
        .run(a.title, a.passage, a.content ? JSON.stringify(a.content) : null, a.status, now, studyId, weekB)
    })()
    return [
      SessionRepository.findByWeek(studyId, weekA)!,
      SessionRepository.findByWeek(studyId, weekB)!,
    ]
  },

  assign(studyId: string, week: number, leaderId: string | null): Session | null {
    const now = Date.now()
    const result = db.query<unknown, [string | null, number, string, number]>(
      "UPDATE sessions SET assigned_leader_id = ?, updated_at = ? WHERE study_id = ? AND week = ?"
    ).run(leaderId, now, studyId, week)
    if ((result as { changes: number }).changes === 0) return null
    return SessionRepository.findByWeek(studyId, week)
  },

  setDate(studyId: string, week: number, date: string | null): Session | null {
    const now = Date.now()
    const result = db.query<unknown, [string | null, number, string, number]>(
      "UPDATE sessions SET scheduled_date = ?, updated_at = ? WHERE study_id = ? AND week = ?"
    ).run(date, now, studyId, week)
    if ((result as { changes: number }).changes === 0) return null
    return SessionRepository.findByWeek(studyId, week)
  },

  clearDateOverrides(studyId: string): void {
    db.query<unknown, [number, string]>(
      "UPDATE sessions SET scheduled_date = NULL, updated_at = ? WHERE study_id = ?"
    ).run(Date.now(), studyId)
  },
}
