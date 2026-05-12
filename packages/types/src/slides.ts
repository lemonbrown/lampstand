export type SlideKind =
  | "title"
  | "objective"
  | "warmup"
  | "teaching"
  | "passage"
  | "discussion"
  | "application"
  | "summary"
  | "next-week"

export type SlideDeckTheme = "classic" | "warm" | "teaching" | "minimal"
export type SlideLayout = "title" | "bullets" | "quote" | "discussion" | "summary"
export type SlideAccent = "blue" | "green" | "amber" | "violet" | "slate"

export type Slide = {
  id: string
  kind: SlideKind
  title: string
  body: string[]
  speakerNotes: string[]
  layout?: SlideLayout
  accent?: SlideAccent
  emphasis?: string
}

export type SlideDeckSource = {
  studyId: string
  sessionId?: string
  week?: number
}

export type SlideDeck = {
  id: string
  title: string
  subtitle?: string
  theme?: SlideDeckTheme
  source: SlideDeckSource
  slides: Slide[]
  createdAt: number
}
