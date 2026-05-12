import db from "../client"

export type Leader = {
  id: string
  name: string
  userId: string | null
  email: string | null
  createdAt: number
}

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

export const LeaderRepository = {
  findAllByOrg(orgId: string): Leader[] {
    const rows = db.query<LeaderRow, [string]>(`
      SELECT l.id, l.name, l.user_id, u.email, l.created_at
      FROM leaders l
      LEFT JOIN users u ON u.id = l.user_id
      WHERE l.org_id = ?
      ORDER BY l.created_at ASC
    `).all(orgId)
    return rows.map(toLeader)
  },

  findById(id: string): Leader | null {
    const row = db.query<LeaderRow, [string]>(`
      SELECT l.id, l.name, l.user_id, u.email, l.created_at
      FROM leaders l
      LEFT JOIN users u ON u.id = l.user_id
      WHERE l.id = ?
    `).get(id)
    return row ? toLeader(row) : null
  },

  findByUserId(orgId: string, userId: string): Leader | null {
    const row = db.query<LeaderRow, [string, string]>(`
      SELECT l.id, l.name, l.user_id, u.email, l.created_at
      FROM leaders l
      LEFT JOIN users u ON u.id = l.user_id
      WHERE l.org_id = ? AND l.user_id = ?
    `).get(orgId, userId)
    return row ? toLeader(row) : null
  },

  create(leader: { orgId: string; name: string; userId: string | null }): Leader {
    const id = crypto.randomUUID()
    const now = Date.now()
    db.query(`
      INSERT INTO leaders (id, org_id, name, user_id, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, leader.orgId, leader.name, leader.userId ?? null, now)
    return { id, name: leader.name, userId: leader.userId, email: null, createdAt: now }
  },

  delete(id: string): boolean {
    const result = db.query<unknown, [string]>("DELETE FROM leaders WHERE id = ?").run(id)
    return (result as { changes: number }).changes > 0
  },
}
