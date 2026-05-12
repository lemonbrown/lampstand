import type { Session, SlideDeck, Study } from "@lampstand/types"

export function buildSlideDeckRefinementPrompt(study: Study, session: Session, deck: SlideDeck): string {
  return `You are improving a classroom slide deck for a Bible study teacher.

Study: ${study.title}
Topic: ${study.topic}
Audience: ${study.context.audience}
Teaching style: ${study.context.teachingStyle}
Session length: ${study.context.sessionMinutes} minutes
Session: Week ${session.week}, "${session.title}" (${session.passage})

Refine the supplied SlideDeck JSON so it is clearer, more presentation-ready, and easier for a teacher to use in class.

Rules:
- Return the same SlideDeck JSON shape.
- Preserve deck.id, deck.source, deck.createdAt, slide ids, slide kinds, and scripture references.
- Choose one deck theme: "classic", "warm", "teaching", or "minimal".
- Assign each slide a layout: "title", "bullets", "quote", "discussion", or "summary".
- Assign each slide an accent: "blue", "green", "amber", "violet", or "slate".
- Use "title" layout only for the opening title slide.
- Use "quote" layout for passage/main-point slides where one idea should dominate.
- Use "discussion" layout for question and application slides.
- Use "summary" layout for takeaway and next-week slides.
- Use "emphasis" only for a short phrase already present in the slide body, such as a passage reference or main point.
- Do not invent new biblical claims, historical claims, application points, citations, or references.
- Do not remove major content. Move detail into speakerNotes when a slide is too crowded.
- Keep most slide bodies to 3-5 bullets.
- Keep bullets short enough for a projected slide.
- Rewrite teacher-prep language into classroom-facing slide language when it appears in body bullets.
- Keep teacher-only guidance, caveats, and timing notes in speakerNotes.
- Split a slide only if absolutely necessary. If you split one, create a stable id by suffixing the original id with "-2".
- Keep the deck useful even without speaker notes.

Return valid JSON only. No markdown. No preamble.

SlideDeck JSON:
${JSON.stringify(deck, null, 2)}`
}
