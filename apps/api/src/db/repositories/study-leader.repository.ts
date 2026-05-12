import type { Leader } from "./leader.repository"
import db from "../client"

type LeaderRow = {
  id: string
  name: string
  user_id: string | null
  email: string | null
  created_at: number
}

function toLeader(row: LeaderRow): Leader {
  return { id: row.id, name: row.name, userId: row.user_id, email: row.email, createdAt: row.created_at }
}

export const StudyLeaderRepository = {
  findByStudy(studyId: string): Leader[] {
    const rows = db.query<LeaderRow, [string]>(`
      SELECT l.id, l.name, l.user_id, u.email, l.created_at
      FROM study_leaders sl
      JOIN leaders l ON l.id = sl.leader_id
      LEFT JOIN users u ON u.id = l.user_id
      WHERE sl.study_id = ?
      ORDER BY l.name ASC
    `).all(studyId)
    return rows.map(toLeader)
  },

  findAssignedStudyIds(leaderId: string): string[] {
    const rows = db.query<{ study_id: string }, [string]>(
      "SELECT study_id FROM study_leaders WHERE leader_id = ?"
    ).all(leaderId)
    return rows.map(r => r.study_id)
  },

  add(studyId: string, leaderId: string): void {
    db.query(`
      INSERT OR IGNORE INTO study_leaders (id, study_id, leader_id, created_at)
      VALUES (?, ?, ?, ?)
    `).run(crypto.randomUUID(), studyId, leaderId, Date.now())
  },

  remove(studyId: string, leaderId: string): void {
    db.query("DELETE FROM study_leaders WHERE study_id = ? AND leader_id = ?").run(studyId, leaderId)
  },
}
