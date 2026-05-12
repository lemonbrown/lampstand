import { z } from "zod"

const SlideKindSchema = z.enum([
  "title",
  "objective",
  "warmup",
  "teaching",
  "passage",
  "discussion",
  "application",
  "summary",
  "next-week",
])

const SlideDeckThemeSchema = z.enum(["classic", "warm", "teaching", "minimal"])
const SlideLayoutSchema = z.enum(["title", "bullets", "quote", "discussion", "summary"])
const SlideAccentSchema = z.enum(["blue", "green", "amber", "violet", "slate"])

const SlideSchema = z.object({
  id: z.string(),
  kind: SlideKindSchema,
  title: z.string().min(1),
  body: z.array(z.string()).min(1),
  speakerNotes: z.array(z.string()),
  layout: SlideLayoutSchema.optional(),
  accent: SlideAccentSchema.optional(),
  emphasis: z.string().optional(),
})

export const SlideDeckSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  theme: SlideDeckThemeSchema.optional(),
  source: z.object({
    studyId: z.string(),
    sessionId: z.string().optional(),
    week: z.number().int().positive().optional(),
  }),
  slides: z.array(SlideSchema).min(1),
  createdAt: z.number(),
})

export type SlideDeckResponse = z.infer<typeof SlideDeckSchema>
