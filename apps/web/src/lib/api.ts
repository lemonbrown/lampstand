import type {
  Study,
  Series,
  Session,
  StudyAngle,
  StudyContext,
  StudyInputs,
  AuthState,
  OrgMember,
  Leader,
  Availability,
  AssignedStudy,
  SlideDeck,
} from "@lampstand/types"

const BASE = "/api"

export type BulkGenerationJob = {
  id: string
  studyId: string
  status: "queued" | "running" | "completed" | "completed_with_errors" | "failed"
  totalSteps: number
  completedSteps: number
  currentStep: string
  errors: string[]
  createdAt: number
  updatedAt: number
  completedAt: number | null
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...init,
  })
  if (!res.ok) {
    const body = await res.text()
    let message = body
    try { message = JSON.parse(body).error ?? body } catch { /* use raw body */ }
    throw new Error(message)
  }
  return res.json() as Promise<T>
}

export const api = {
  auth: {
    me: () => request<AuthState>("/auth/me"),
    login: (email: string, password: string) =>
      request<AuthState>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
    register: (body: { name: string; email: string; password: string; orgName?: string; inviteCode?: string }) =>
      request<AuthState>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
    logout: () => request<{ success: boolean }>("/auth/logout", { method: "POST" }),
  },

  org: {
    get: () => request<{ id: string; name: string; createdAt: number }>("/org"),
    getInvite: () => request<{ code: string | null }>("/org/invites"),
    generateInvite: () => request<{ code: string }>("/org/invites", { method: "POST" }),
    previewInvite: (code: string) =>
      request<{ orgName: string; code: string }>(`/org/invites/${code}`),
    members: () => request<OrgMember[]>("/org/members"),
    leaders: () => request<Leader[]>("/org/leaders"),
    addLeader: (name: string, userId?: string) =>
      request<Leader>("/org/leaders", { method: "POST", body: JSON.stringify({ name, userId }) }),
    removeLeader: (id: string) =>
      request<{ success: boolean }>(`/org/leaders/${id}`, { method: "DELETE" }),
  },

  studies: {
    list: () => request<Study[]>("/studies"),
    assigned: () => request<AssignedStudy[]>("/studies/assigned"),
    get: (id: string) => request<Study>(`/studies/${id}`),
    sessions: (id: string) => request<Session[]>(`/studies/${id}/sessions`),
    session: (id: string, week: number) =>
      request<Session>(`/studies/${id}/sessions/${week}`),
    patch: (id: string, patch: Partial<Pick<Study, "title" | "description" | "sessions" | "status" | "seriesId" | "track" | "startDate" | "cadenceDays" | "skipSlots">>) =>
      request<Study>(`/studies/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
    delete: (id: string) =>
      request<{ success: boolean }>(`/studies/${id}`, { method: "DELETE" }),
    availability: (id: string) => request<Availability[]>(`/studies/${id}/availability`),
    submitAvailability: (id: string, weeks: number[]) =>
      request<{ success: boolean }>(`/studies/${id}/availability`, { method: "POST", body: JSON.stringify({ weeks }) }),
    assign: (studyId: string, week: number, leaderId: string | null) =>
      request<Session>(`/studies/${studyId}/sessions/${week}/assign`, { method: "PATCH", body: JSON.stringify({ leaderId }) }),
    studyLeaders: (id: string) => request<Leader[]>(`/studies/${id}/leaders`),
    addStudyLeader: (id: string, leaderId: string) =>
      request<Leader>(`/studies/${id}/leaders`, { method: "POST", body: JSON.stringify({ leaderId }) }),
    removeStudyLeader: (id: string, leaderId: string) =>
      request<{ success: boolean }>(`/studies/${id}/leaders/${leaderId}`, { method: "DELETE" }),
    autoAssign: (id: string) => request<Session[]>(`/studies/${id}/auto-assign`, { method: "POST" }),
    swapSessions: (id: string, weekA: number, weekB: number) =>
      request<[Session, Session]>(`/studies/${id}/sessions/swap`, { method: "POST", body: JSON.stringify({ weekA, weekB }) }),
    setSessionDate: (id: string, week: number, date: string | null) =>
      request<Session>(`/studies/${id}/sessions/${week}/date`, { method: "PATCH", body: JSON.stringify({ date }) }),
    clearDateOverrides: (id: string) =>
      request<{ success: boolean }>(`/studies/${id}/sessions/clear-dates`, { method: "POST" }),
  },

  series: {
    list: () => request<Series[]>("/series"),
    create: (name: string) => request<Series>("/series", { method: "POST", body: JSON.stringify({ name }) }),
    delete: (id: string) => request<{ success: boolean }>(`/series/${id}`, { method: "DELETE" }),
    leaders: (id: string) => request<Leader[]>(`/series/${id}/leaders`),
    addLeader: (id: string, leaderId: string) =>
      request<Leader>(`/series/${id}/leaders`, { method: "POST", body: JSON.stringify({ leaderId }) }),
    removeLeader: (id: string, leaderId: string) =>
      request<{ success: boolean }>(`/series/${id}/leaders/${leaderId}`, { method: "DELETE" }),
    syncStudy: (id: string, studyId: string) =>
      request<Leader[]>(`/series/${id}/sync-study/${studyId}`, { method: "POST" }),
  },

  generation: {
    angles: (topic: string, context?: Partial<StudyContext>) =>
      request<StudyAngle[]>("/generation/angles", {
        method: "POST",
        body: JSON.stringify({ topic, context: context ?? {} }),
      }),
    plan: (inputs: StudyInputs) =>
      request<{ study: Study; sessions: Session[] }>("/generation/plan", {
        method: "POST",
        body: JSON.stringify(inputs),
      }),
    session: (studyId: string, week: number) =>
      request<Session>(`/generation/session/${studyId}/${week}`, { method: "POST" }),
    seriesGuide: (studyId: string) =>
      request<Study>(`/generation/series-guide/${studyId}`, { method: "POST" }),
    all: (studyId: string) =>
      request<BulkGenerationJob>(`/generation/study/${studyId}/all`, { method: "POST" }),
    job: (jobId: string) =>
      request<BulkGenerationJob>(`/generation/jobs/${jobId}`),
  },

  slides: {
    session: (studyId: string, week: number) =>
      request<SlideDeck>(`/slides/session/${studyId}/${week}`),
    status: (studyId: string, week: number) =>
      request<{ generated: boolean; deck: SlideDeck | null }>(`/slides/session/${studyId}/${week}/status`),
    generate: (studyId: string, week: number) =>
      request<SlideDeck>(`/slides/session/${studyId}/${week}`, { method: "POST" }),
    pptxUrl: (studyId: string, week: number) =>
      `/api/slides/session/${studyId}/${week}/pptx`,
  },
}
