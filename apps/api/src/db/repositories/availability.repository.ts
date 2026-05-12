import db from "../client"

export type AvailabilityEntry = {
  leaderId: string
  week: number
}

type AvailabilityRow = {
  leader_id: string
  week: number
}

export const AvailabilityRepository = {
  findByStudy(studyId: string): AvailabilityEntry[] {
    const rows = db.query<AvailabilityRow, [string]>(
      "SELECT leader_id, week FROM availability WHERE study_id = ? ORDER BY week ASC"
    ).all(studyId)
    return rows.map(r => ({ leaderId: r.leader_id, week: r.week }))
  },

  hasAny(studyId: string, leaderId: string): boolean {
    const row = db.query<{ n: number }, [string, string]>(
      "SELECT COUNT(*) as n FROM availability WHERE study_id = ? AND leader_id = ?"
    ).get(studyId, leaderId)
    return (row?.n ?? 0) > 0
  },

  // Replace all availability entries for a leader on a study atomically
  replaceForLeader(studyId: string, leaderId: string, weeks: number[]): void {
    const del = db.query<unknown, [string, string]>(
      "DELETE FROM availability WHERE study_id = ? AND leader_id = ?"
    )
    const ins = db.query<unknown, [string, string, string, number, number]>(
      "INSERT INTO availability (id, study_id, leader_id, week, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    const now = Date.now()
    db.transaction(() => {
      del.run(studyId, leaderId)
      for (const week of weeks) {
        ins.run(crypto.randomUUID(), studyId, leaderId, week, now)
      }
    })()
  },
}
