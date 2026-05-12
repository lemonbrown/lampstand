import type { Study } from "@lampstand/types"

export function buildSessionPrompt(study: Study, week: number): string {
  const session = study.sessions[week - 1]
  if (!session) throw new Error(`No session stub for week ${week}`)

  const outline = study.sessions
    .map(s => `  Week ${s.week}: ${s.title} (${s.passage})${s.week === week ? " ← CURRENT" : ""}`)
    .join("\n")

  const priorWeeks = study.sessions
    .filter(s => s.week < week)
    .map(s => `  Week ${s.week}: ${s.title} — ${s.theme}`)
    .join("\n")

  const remaining = study.context.sessionMinutes

  return `You are helping a Bible study leader prepare a single session.

Series: "${study.title}"
Topic: ${study.topic}
Approach: ${study.angle.title}
Audience: ${study.context.audience}
Session length: ${study.context.sessionMinutes} minutes total
Teaching style: ${study.context.teachingStyle}
Depth: ${study.context.depth.join(", ")}

Full series outline:
${outline}

${priorWeeks ? `Themes already covered:\n${priorWeeks}\n\nBuild on these — do not repeat them.` : "This is the first session."}

Generate a complete session for Week ${week}: "${session.title}" (${session.passage}).

---

SECTION REQUIREMENTS:

teacherNotes
  Array of 3–5 concise bullet points for the teacher's eyes only. Each bullet is one specific
  piece of meta-advice: what's tricky about this passage, what to emphasize, what pitfalls to
  avoid, pastoral sensitivities, or how this session connects to the next.
  NOT exegesis — that goes in passageBlocks. Each string is a complete sentence.

goals
  Three categories. Be specific to this passage and audience.
  - know: cognitive outcomes (facts, context, theological concepts)
  - feel: affective outcomes (conviction, assurance, empathy)
  - act: behavioral outcomes (concrete things to do differently)

openingQuestion
  MUST be experiential — a life situation, memory, or observation. Never a Bible comprehension
  question. Should be answerable by anyone regardless of Bible knowledge.
  Include a realistic durationMinutes (2–4 min).

introduction
  2–3 paragraphs connecting last week to this week. Orient the class to the passage.
  Include durationMinutes (3–7 min).

passageBlocks
  This is "Understanding the Text" — structured exegetical preparation for the TEACHER.
  Break the main passage into logical sub-sections. For each block:
  - passage: specific verse range (e.g. "Romans 8:1–8")
  - durationMinutes: realistic teaching time
  - mainPoint: one sentence capturing the core idea
  - notes: layered teaching notes
      Each note has a main "point" and supporting "details" array.
      Use language like "Paul likely means…" or "most commentators understand…"
      for contested readings. Do NOT invent citations or quote scholars by name.
  - crossReferences: other scripture passages that illuminate this text
  - keyTerms: terms that need definition for this audience to understand the passage

questions
  Three tiers. Include at least 2 questions per tier.
  Each question may include an optional teacherHint — possible answers or discussion
  directions to help the leader guide when the room goes quiet. Write hints as
  "Possible answers include…" not as definitive answers.
  Include a total durationMinutes for the whole discussion block.
  - observation: what does the text say? (answers found directly in the passage)
  - interpretation: what does it mean? (requires reasoning and context)
  - application: how does this apply today? (personal and corporate)

TIME CONSTRAINT: All durationMinutes values must sum to exactly ${remaining} minutes.
  openingQuestion + introduction + sum(passageBlocks) + questions = ${remaining}

Return valid JSON. No markdown. No preamble. JSON only.

JSON shape:
{
  "teacherNotes": ["string", "string"],
  "goals": { "know": ["..."], "feel": ["..."], "act": ["..."] },
  "openingQuestion": { "question": "string", "durationMinutes": number },
  "introduction": { "text": "string", "durationMinutes": number },
  "passageBlocks": [
    {
      "passage": "string",
      "durationMinutes": number,
      "mainPoint": "string",
      "notes": [{ "point": "string", "details": ["string"] }],
      "crossReferences": ["string"],
      "keyTerms": [{ "term": "string", "definition": "string" }]
    }
  ],
  "questions": {
    "observation": [{ "question": "string", "teacherHint": "string (optional)" }],
    "interpretation": [{ "question": "string", "teacherHint": "string (optional)" }],
    "application": [{ "question": "string", "teacherHint": "string (optional)" }],
    "durationMinutes": number
  },
  "nextWeekReading": "string"
}`
}
