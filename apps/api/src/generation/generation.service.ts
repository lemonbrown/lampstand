import type { Session, SlideDeck, Study, StudyAngle, StudyContext, StudyInputs, StudyPlan, SessionContent, SeriesGuide } from "@lampstand/types"
import { provider } from "./index"

export const GenerationService = {
  async getAngles(topic: string, context: Partial<StudyContext>): Promise<StudyAngle[]> {
    return provider.generateAngles(topic, context)
  },

  async buildPlan(inputs: StudyInputs): Promise<StudyPlan> {
    return provider.generatePlan(inputs)
  },

  async buildSession(study: Study, week: number): Promise<SessionContent> {
    return provider.generateSession(study, week)
  },

  async buildSeriesGuide(study: Study): Promise<SeriesGuide> {
    return provider.generateSeriesGuide(study)
  },

  async refineSlideDeck(study: Study, session: Session, deck: SlideDeck): Promise<SlideDeck> {
    return provider.refineSlideDeck(study, session, deck)
  },
}
