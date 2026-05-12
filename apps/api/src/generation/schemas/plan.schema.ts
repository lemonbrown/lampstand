import { z } from "zod"

export const PlanResponseSchema = z.object({
  title: z.string(),
  description: z.string(),
  sessions: z.array(
    z.object({
      week: z.number().int().positive(),
      title: z.string(),
      passage: z.string(),
      theme: z.string(),
    })
  ),
})

export type PlanResponse = z.infer<typeof PlanResponseSchema>
