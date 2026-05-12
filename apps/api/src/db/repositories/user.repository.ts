import db from "../client"

export type UserRow = {
  id: string
  email: string
  password_hash: string
  name: string
  created_at: number
}

export type User = {
  id: string
  email: string
  name: string
  createdAt: number
}

export const UserRepository = {
  create(user: { id: string; email: string; passwordHash: string; name: string }): User {
    const now = Date.now()
    db.query(`
      INSERT INTO users (id, email, password_hash, name, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(user.id, user.email, user.passwordHash, user.name, now)
    return { id: user.id, email: user.email, name: user.name, createdAt: now }
  },

  findById(id: string): User | null {
    const row = db.query<UserRow, [string]>("SELECT * FROM users WHERE id = ?").get(id)
    if (!row) return null
    return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at }
  },

  findByEmail(email: string): (User & { passwordHash: string }) | null {
    const row = db.query<UserRow, [string]>("SELECT * FROM users WHERE email = ?").get(email)
    if (!row) return null
    return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at, passwordHash: row.password_hash }
  },
}
