import db from "../client"

export type Org = {
  id: string
  name: string
  createdAt: number
}

type OrgRow = {
  id: string
  name: string
  created_at: number
}

export const OrgRepository = {
  create(org: { id: string; name: string }): Org {
    const now = Date.now()
    db.query("INSERT INTO organizations (id, name, created_at) VALUES (?, ?, ?)").run(org.id, org.name, now)
    return { id: org.id, name: org.name, createdAt: now }
  },

  findById(id: string): Org | null {
    const row = db.query<OrgRow, [string]>("SELECT * FROM organizations WHERE id = ?").get(id)
    if (!row) return null
    return { id: row.id, name: row.name, createdAt: row.created_at }
  },
}
