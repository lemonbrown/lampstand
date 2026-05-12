export type Series = {
  id: string
  name: string
  createdAt: number
}

export type StudyDepth = "devotional" | "practical" | "theological" | "verse-by-verse" | "survey"
export type TeachingStyle = "lecture-focused" | "balanced" | "discussion-heavy"
export type Audience = "mixed-adults" | "mature-believers" | "new-believers" | "mens-class" | "womens-class" | "seniors" | "young-adults"
export type StudyStatus = "draft" | "active" | "completed"
export type SessionStatus = "stub" | "generated" | "published"

export type StudyAngle = {
  id: string
  title: string
  description: string
  bestFor: string
}

export type StudyContext = {
  weekCount: number
  sessionMinutes: number
  leaderCount: number
  audience: Audience
  teachingStyle: TeachingStyle
  depth: StudyDepth[]
}

export type StudyInputs = {
  topic: string
  angle: StudyAngle
  context: StudyContext
}

export type SessionStub = {
  week: number
  title: string
  passage: string
  theme: string
}

export type StudyPlan = {
  title: string
  description: string
  sessions: SessionStub[]
}

// --- Exegetical building blocks ---

export type KeyTerm = {
  term: string
  definition: string
}

export type TeachingNote = {
  point: string
  details: string[]
}

export type PassageBlock = {
  passage: string
  durationMinutes: number
  mainPoint: string
  notes: TeachingNote[]
  crossReferences: string[]
  keyTerms: KeyTerm[]
}

export type DiscussionQuestion = {
  question: string
  teacherHint?: string
}

// --- Session content ---

export type SessionContent = {
  teacherNotes: string[]

  goals: {
    know: string[]
    feel: string[]
    act: string[]
  }

  openingQuestion: {
    question: string
    durationMinutes: number
  }

  introduction: {
    text: string
    durationMinutes: number
  }

  // "Understanding the Text" — structured exegetical preparation per passage block
  passageBlocks: PassageBlock[]

  questions: {
    observation: DiscussionQuestion[]
    interpretation: DiscussionQuestion[]
    application: DiscussionQuestion[]
    durationMinutes: number
  }

  nextWeekReading: string
}

// --- Series-level background document ---

export type SeriesGuide = {
  background: {
    author?: string
    dateAndAudience: string
    purpose: string
    historicalContext: string
  }
  themes: string[]
  outline: {
    section: string
    description: string
  }[]
  glossary: KeyTerm[]
  recommendedReading: {
    title: string
    author: string
    note?: string
  }[]
}

// --- Top-level entities ---

export type Study = {
  id: string
  title: string
  topic: string
  description: string
  angle: StudyAngle
  context: StudyContext
  sessions: SessionStub[]
  seriesGuide: SeriesGuide | null
  status: StudyStatus
  seriesId: string | null
  track: string | null
  startDate: string | null
  cadenceDays: number
  skipSlots: number[]
  createdAt: number
  updatedAt: number
}

export type Session = {
  id: string
  studyId: string
  week: number
  title: string
  passage: string
  content: SessionContent | null
  status: SessionStatus
  assignedLeaderId: string | null
  scheduledDate: string | null
  updatedAt: number
}

export type AssignedStudy = {
  study: Study
  hasAvailability: boolean
}
