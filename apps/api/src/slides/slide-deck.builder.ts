import type { Session, Slide, SlideAccent, SlideDeck, SlideKind, SlideLayout, Study } from "@lampstand/types"

export interface SlideDeckBuilder<TInput> {
  build(input: TInput): SlideDeck
}

export type SessionSlideDeckInput = {
  study: Study
  session: Session
}

function compact(items: Array<string | null | undefined>): string[] {
  return items.map(item => item?.trim()).filter((item): item is string => Boolean(item))
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength - 1).trim()}...`
}

function splitParagraphs(text: string, maxItems = 3): string[] {
  return compact(text.split(/\n{2,}|\n/).map(item => truncate(item, 220))).slice(0, maxItems)
}

function slide(
  kind: SlideKind,
  title: string,
  body: Array<string | null | undefined>,
  speakerNotes: Array<string | null | undefined> = [],
  layout?: SlideLayout,
  accent?: SlideAccent,
  emphasis?: string,
): Slide {
  const result: Slide = {
    id: crypto.randomUUID(),
    kind,
    title,
    body: compact(body),
    speakerNotes: compact(speakerNotes),
  }
  if (layout) result.layout = layout
  if (accent) result.accent = accent
  if (emphasis) result.emphasis = emphasis
  return result
}

export class SessionSlideDeckBuilder implements SlideDeckBuilder<SessionSlideDeckInput> {
  build({ study, session }: SessionSlideDeckInput): SlideDeck {
    if (!session.content) {
      throw new Error("Session content must be generated before slides can be built")
    }

    const content = session.content
    const slides: Slide[] = [
      slide("title", session.title, [
        study.title,
        `Week ${session.week}`,
        session.passage,
      ], content.teacherNotes, "title", "blue", session.passage),
      slide("objective", "Goals", [
        ...content.goals.know.map(goal => `Know: ${goal}`),
        ...content.goals.feel.map(goal => `Feel: ${goal}`),
        ...content.goals.act.map(goal => `Act: ${goal}`),
      ], [], "bullets", "green"),
      slide("warmup", "Opening Question", [
        content.openingQuestion.question,
      ], [`Suggested time: ${content.openingQuestion.durationMinutes} minutes.`], "discussion", "amber"),
      slide("teaching", "Introduction", splitParagraphs(content.introduction.text), [
        `Suggested time: ${content.introduction.durationMinutes} minutes.`,
      ], "bullets", "slate"),
    ]

    for (const block of content.passageBlocks) {
      slides.push(slide("passage", block.passage, [
        block.mainPoint,
        ...block.notes.slice(0, 3).map(note => note.point),
      ], [
        `Suggested time: ${block.durationMinutes} minutes.`,
        ...block.notes.flatMap(note => note.details).slice(0, 6),
        block.crossReferences.length ? `Cross references: ${block.crossReferences.join(", ")}` : null,
      ], "quote", "blue", block.mainPoint))
    }

    slides.push(
      slide("discussion", "Observation", content.questions.observation.map(q => q.question), content.questions.observation.map(q => q.teacherHint), "discussion", "violet"),
      slide("discussion", "Interpretation", content.questions.interpretation.map(q => q.question), content.questions.interpretation.map(q => q.teacherHint), "discussion", "violet"),
      slide("application", "Application", content.questions.application.map(q => q.question), content.questions.application.map(q => q.teacherHint), "discussion", "green"),
      slide("summary", "Summary", [
        content.passageBlocks.map(block => block.mainPoint).join(" "),
      ], [`Discussion block: ${content.questions.durationMinutes} minutes.`], "summary", "slate"),
      slide("next-week", "For Next Week", [content.nextWeekReading], [], "summary", "amber"),
    )

    return {
      id: crypto.randomUUID(),
      title: `${study.title}: Week ${session.week}`,
      subtitle: `${session.title} - ${session.passage}`,
      theme: "teaching",
      source: {
        studyId: study.id,
        sessionId: session.id,
        week: session.week,
      },
      slides,
      createdAt: Date.now(),
    }
  }
}
