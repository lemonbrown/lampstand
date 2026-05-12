import db from "../client"

export type Role = "admin" | "member"

export type Membership = {
  id: string
  userId: string
  orgId: string
  role: Role
  createdAt: number
}

type MembershipRow = {
  id: string
  user_id: string
  org_id: string
  role: string
  created_at: number
}

function toMembership(row: MembershipRow): Membership {
  return {
    id: row.id,
    userId: row.user_id,
    orgId: row.org_id,
    role: row.role as Role,
    createdAt: row.created_at,
  }
}

export type OrgMember = {
  id: string
  name: string
  email: string
  role: Role
  joinedAt: number
}

export const MembershipRepository = {
  create(m: { id: string; userId: string; orgId: string; role: Role }): Membership {
    const now = Date.now()
    db.query(`
      INSERT INTO memberships (id, user_id, org_id, role, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(m.id, m.userId, m.orgId, m.role, now)
    return { ...m, createdAt: now }
  },

  findByUser(userId: string): Membership | null {
    const row = db.query<MembershipRow, [string]>(
      "SELECT * FROM memberships WHERE user_id = ? LIMIT 1"
    ).get(userId)
    return row ? toMembership(row) : null
  },

  findAllByOrg(orgId: string): OrgMember[] {
    const rows = db.query<{
      user_id: string; name: string; email: string; role: string; created_at: number
    }, [string]>(`
      SELECT m.user_id, u.name, u.email, m.role, m.created_at
      FROM memberships m
      JOIN users u ON u.id = m.user_id
      WHERE m.org_id = ?
      ORDER BY m.created_at ASC
    `).all(orgId)
    return rows.map(r => ({ id: r.user_id, name: r.name, email: r.email, role: r.role as Role, joinedAt: r.created_at }))
  },
}
