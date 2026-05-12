import type { Study } from "@lampstand/types"

export function buildSeriesGuidePrompt(study: Study): string {
  const sessionList = study.sessions
    .map(s => `  Week ${s.week}: ${s.title} (${s.passage}) — ${s.theme}`)
    .join("\n")

  return `You are helping a Bible study leader prepare a comprehensive teacher's background document for their series.

Series: "${study.title}"
Topic: ${study.topic}
Approach: ${study.angle.title}
Audience: ${study.context.audience}
Depth: ${study.context.depth.join(", ")}

Session outline:
${sessionList}

Generate a series-level background document. This is "Information for Teachers" at the series level —
the orientation document a leader reads before beginning the study, not material delivered in class.

SECTION REQUIREMENTS:

background
  If this is a Bible book study: include author (if known/relevant), date and original audience,
  and purpose of the writing. For topical studies, describe the theological and historical context
  of the topic instead.
  historicalContext: the broader world the original audience lived in — what made this text
  or topic urgent or meaningful to them. 2–4 sentences.

themes
  3–6 major themes that run through the entire series. These should be theological or
  pastoral threads a teacher should watch for across all sessions.

outline
  A high-level structural outline of the material. For a book study, major literary sections.
  For a topical study, the conceptual arc. Each entry: a section title and 1–2 sentence description.

glossary
  8–15 key terms a teacher needs to understand to teach this series well. These might be:
  theological terms ("justification", "covenant"), cultural terms ("Pharisee", "patron-client"),
  or terms specific to this text. Definitions should be substantive — 2–4 sentences each.
  Use language like "in this context" or "Paul uses this to mean" rather than presenting
  contested definitions as settled. Do NOT invent scholarly citations.

recommendedReading
  4–8 real, verifiable resources a teacher could consult. Include accessible titles (marked with
  a note like "accessible and readable") and more technical ones. Only include titles you are
  confident exist. If uncertain, omit rather than fabricate. Include the author's name.

Return valid JSON. No markdown. No preamble. JSON only.

JSON shape:
{
  "background": {
    "author": "string (optional, omit for topical studies)",
    "dateAndAudience": "string",
    "purpose": "string",
    "historicalContext": "string"
  },
  "themes": ["string"],
  "outline": [{ "section": "string", "description": "string" }],
  "glossary": [{ "term": "string", "definition": "string" }],
  "recommendedReading": [{ "title": "string", "author": "string", "note": "string (optional)" }]
}`
}
