import type { StudyInputs } from "@lampstand/types"

export function buildPlanPrompt(inputs: StudyInputs): string {
  const { topic, angle, context } = inputs

  return `You are helping a Bible study leader build a ${context.weekCount}-week study plan.

Topic: ${topic}
Approach: ${angle.title} — ${angle.description}
Audience: ${context.audience}
Session length: ${context.sessionMinutes} minutes
Teaching style: ${context.teachingStyle}
Depth: ${context.depth.join(", ")}

Generate a complete week-by-week study plan.
Divide the material intelligently — not mechanically.
Weight passages by their theological density, not just verse count.
If this is a book study, map passages to weeks thoughtfully.
If this is a topical study, sequence themes to build on each other.

The plan must have exactly ${context.weekCount} sessions.

Return JSON with this shape:
{
  "title": "Series title (creative, not just the topic name)",
  "description": "2–3 sentence series description for the leader",
  "sessions": [
    {
      "week": 1,
      "title": "Session title",
      "passage": "Scripture reference (e.g. Heb 1:1–4)",
      "theme": "One-sentence core theme for this week"
    }
  ]
}`
}
