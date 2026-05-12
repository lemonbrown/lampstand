import type { Study, StudyAngle, StudyContext, StudyInputs, StudyPlan, SessionContent, SeriesGuide, Session } from "./study"
import type { SlideDeck } from "./slides"

export interface GenerationProvider {
  generateAngles(topic: string, context: Partial<StudyContext>): Promise<StudyAngle[]>
  generatePlan(inputs: StudyInputs): Promise<StudyPlan>
  generateSession(study: Study, week: number): Promise<SessionContent>
  generateSeriesGuide(study: Study): Promise<SeriesGuide>
  refineSlideDeck(study: Study, session: Session, deck: SlideDeck): Promise<SlideDeck>
}
