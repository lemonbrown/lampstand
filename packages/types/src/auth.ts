export type AuthUser = {
  id: string
  email: string
  name: string
  createdAt: number
}

export type AuthOrg = {
  id: string
  name: string
  createdAt: number
}

export type UserRole = "admin" | "member"

export type AuthState = {
  user: AuthUser
  org: AuthOrg
  role: UserRole
}

export type OrgMember = {
  id: string
  name: string
  email: string
  role: UserRole
  joinedAt: number
}

export type Leader = {
  id: string
  name: string
  userId: string | null
  email: string | null
  createdAt: number
}

export type Availability = {
  leaderId: string
  week: number
}
