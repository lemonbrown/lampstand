import { z } from "zod"

export const SeriesGuideSchema = z.object({
  background: z.object({
    author: z.string().optional(),
    dateAndAudience: z.string(),
    purpose: z.string(),
    historicalContext: z.string(),
  }),
  themes: z.array(z.string()).min(2),
  outline: z.array(z.object({
    section: z.string(),
    description: z.string(),
  })),
  glossary: z.array(z.object({
    term: z.string(),
    definition: z.string(),
  })),
  recommendedReading: z.array(z.object({
    title: z.string(),
    author: z.string(),
    note: z.string().optional(),
  })),
})

export type SeriesGuideResponse = z.infer<typeof SeriesGuideSchema>
