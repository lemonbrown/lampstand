import { z } from "zod"

const KeyTermSchema = z.object({
  term: z.string(),
  definition: z.string(),
})

const TeachingNoteSchema = z.object({
  point: z.string(),
  details: z.array(z.string()),
})

const PassageBlockSchema = z.object({
  passage: z.string(),
  durationMinutes: z.number().int().positive(),
  mainPoint: z.string(),
  notes: z.array(TeachingNoteSchema),
  crossReferences: z.array(z.string()),
  keyTerms: z.array(KeyTermSchema),
})

const DiscussionQuestionSchema = z.object({
  question: z.string(),
  teacherHint: z.string().optional(),
})

export const SessionResponseSchema = z.object({
  teacherNotes: z.array(z.string()).min(1),
  goals: z.object({
    know: z.array(z.string()).min(1),
    feel: z.array(z.string()).min(1),
    act: z.array(z.string()).min(1),
  }),
  openingQuestion: z.object({
    question: z.string(),
    durationMinutes: z.number().int().positive(),
  }),
  introduction: z.object({
    text: z.string(),
    durationMinutes: z.number().int().positive(),
  }),
  passageBlocks: z.array(PassageBlockSchema).min(1),
  questions: z.object({
    observation: z.array(DiscussionQuestionSchema).min(2),
    interpretation: z.array(DiscussionQuestionSchema).min(2),
    application: z.array(DiscussionQuestionSchema).min(2),
    durationMinutes: z.number().int().positive(),
  }),
  nextWeekReading: z.string(),
})

export type SessionResponse = z.infer<typeof SessionResponseSchema>
