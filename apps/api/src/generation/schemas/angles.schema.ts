import { z } from "zod"

export const AnglesResponseSchema = z.object({
  angles: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      bestFor: z.string(),
    })
  ).min(2).max(5),
})

export type AnglesResponse = z.infer<typeof AnglesResponseSchema>
