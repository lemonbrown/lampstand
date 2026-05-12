import type { Role } from "./db/repositories/membership.repository"

export type AppEnv = {
  Variables: {
    userId: string
    orgId: string
    userRole: Role
  }
}
