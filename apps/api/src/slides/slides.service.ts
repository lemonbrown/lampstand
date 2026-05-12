import type { SlideDeck } from "@lampstand/types"
import { SessionRepository } from "../db/repositories/session.repository"
import { SlideDeckRepository } from "../db/repositories/slide-deck.repository"
import { StudyRepository } from "../db/repositories/study.repository"
import { GenerationService } from "../generation/generation.service"
import { HtmlSlideExporter } from "./html-slides.exporter"
import { PptxSlideExporter, pptxFileName } from "./pptx-slides.exporter"
import { SessionSlideDeckBuilder } from "./slide-deck.builder"

const sessionDeckBuilder = new SessionSlideDeckBuilder()
const htmlExporter = new HtmlSlideExporter()
const pptxExporter = new PptxSlideExporter()

type SessionDeckContext = {
  study: NonNullable<ReturnType<typeof StudyRepository.findById>>
  session: NonNullable<ReturnType<typeof SessionRepository.findByWeek>>
  deck: SlideDeck
}

function getSessionDeckContext(studyId: string, week: number): SessionDeckContext {
  const study = StudyRepository.findById(studyId)
  if (!study) throw new Error("Study not found")

  const session = SessionRepository.findByWeek(studyId, week)
  if (!session) throw new Error("Session not found")

  return {
    study,
    session,
    deck: sessionDeckBuilder.build({ study, session }),
  }
}

async function generateSessionDeck(studyId: string, week: number): Promise<SlideDeck> {
  const { study, session, deck } = getSessionDeckContext(studyId, week)

  try {
    return SlideDeckRepository.upsert(await GenerationService.refineSlideDeck(study, session, deck))
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error("[slides] AI refinement failed; using deterministic deck:", message)
    return SlideDeckRepository.upsert(deck)
  }
}

function getSavedSessionDeck(studyId: string, week: number): SlideDeck {
  const deck = SlideDeckRepository.findBySession(studyId, week)
  if (!deck) throw new Error("Slide deck has not been generated")
  return deck
}

export const SlidesService = {
  buildSessionDeck: getSavedSessionDeck,

  findSessionDeck(studyId: string, week: number): SlideDeck | null {
    return SlideDeckRepository.findBySession(studyId, week)
  },

  generateSessionDeck,

  buildSessionHtml(studyId: string, week: number): string {
    return htmlExporter.export(getSavedSessionDeck(studyId, week))
  },

  async buildSessionPptx(studyId: string, week: number): Promise<{ fileName: string; data: ArrayBuffer }> {
    const deck = getSavedSessionDeck(studyId, week)
    return {
      fileName: pptxFileName(deck),
      data: await pptxExporter.export(deck),
    }
  },
}
