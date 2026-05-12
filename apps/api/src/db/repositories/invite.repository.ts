import db from "../client"

export type Invite = {
  id: string
  orgId: string
  code: string
  createdBy: string
  createdAt: number
}

type InviteRow = {
  id: string
  org_id: string
  code: string
  created_by: string
  created_at: number
}

function toInvite(row: InviteRow): Invite {
  return {
    id: row.id,
    orgId: row.org_id,
    code: row.code,
    createdBy: row.created_by,
    createdAt: row.created_at,
  }
}

export const InviteRepository = {
  upsertForOrg(orgId: string, createdBy: string): Invite {
    // Delete any existing invite for the org, then create a new one
    db.query("DELETE FROM invites WHERE org_id = ?").run(orgId)
    const now = Date.now()
    const id = crypto.randomUUID()
    const code = crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()
    db.query(`
      INSERT INTO invites (id, org_id, code, created_by, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, orgId, code, createdBy, now)
    return { id, orgId, code, createdBy, createdAt: now }
  },

  findByCode(code: string): Invite | null {
    const row = db.query<InviteRow, [string]>("SELECT * FROM invites WHERE code = ?").get(code)
    return row ? toInvite(row) : null
  },

  findByOrg(orgId: string): Invite | null {
    const row = db.query<InviteRow, [string]>("SELECT * FROM invites WHERE org_id = ?").get(orgId)
    return row ? toInvite(row) : null
  },
}
