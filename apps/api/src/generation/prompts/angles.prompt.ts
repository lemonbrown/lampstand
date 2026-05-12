import type { StudyContext } from "@lampstand/types"

export function buildAnglesPrompt(topic: string, context: Partial<StudyContext>): string {
  const durationHint = context.weekCount ? `The study will run ${context.weekCount} weeks.` : ""
  const audienceHint = context.audience ? `The audience is ${context.audience}.` : ""

  return `You are helping a Bible study leader plan a group study.

The leader wants to study: "${topic}"
${durationHint}
${audienceHint}

Generate 3–5 distinct angles or approaches for studying this topic.
Each angle should represent a meaningfully different focus or lens.
Avoid generic options — be specific to the material.

Return JSON with this shape:
{
  "angles": [
    {
      "id": "slug-style-id",
      "title": "Short angle title",
      "description": "1–2 sentence description of this approach",
      "bestFor": "Description of what kind of group or goal this suits best"
    }
  ]
}`
}
