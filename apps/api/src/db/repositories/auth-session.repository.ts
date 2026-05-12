import db from "../client"

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

type AuthSessionRow = {
  token: string
  user_id: string
  expires_at: number
  created_at: number
}

export const AuthSessionRepository = {
  create(userId: string): string {
    const token = crypto.randomUUID() + crypto.randomUUID()
    const now = Date.now()
    db.query(`
      INSERT INTO auth_sessions (token, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `).run(token, userId, now + SESSION_TTL_MS, now)
    return token
  },

  findUserId(token: string): string | null {
    const row = db.query<AuthSessionRow, [string, number]>(
      "SELECT * FROM auth_sessions WHERE token = ? AND expires_at > ?"
    ).get(token, Date.now())
    return row?.user_id ?? null
  },

  delete(token: string): void {
    db.query("DELETE FROM auth_sessions WHERE token = ?").run(token)
  },
}
