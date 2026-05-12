import type { ZodTypeAny } from "zod"
import type { GenerationProvider, Session, SlideDeck, Study, StudyAngle, StudyContext, StudyInputs, StudyPlan, SessionContent, SeriesGuide } from "@lampstand/types"
import { AnglesResponseSchema } from "../schemas/angles.schema"
import { PlanResponseSchema } from "../schemas/plan.schema"
import { SessionResponseSchema } from "../schemas/session.schema"
import { SlideDeckSchema } from "../schemas/slide-deck.schema"
import { SeriesGuideSchema } from "../schemas/series-guide.schema"
import { buildAnglesPrompt } from "../prompts/angles.prompt"
import { buildPlanPrompt } from "../prompts/plan.prompt"
import { buildSessionPrompt } from "../prompts/session.prompt"
import { buildSlideDeckRefinementPrompt } from "../prompts/slide-deck.prompt"
import { buildSeriesGuidePrompt } from "../prompts/series-guide.prompt"

export abstract class BaseGenerationProvider implements GenerationProvider {
  protected abstract callApi(prompt: string, schema: ZodTypeAny, options?: { task?: "slides" }): Promise<unknown>

  async generateAngles(topic: string, context: Partial<StudyContext>): Promise<StudyAngle[]> {
    const prompt = buildAnglesPrompt(topic, context)
    const raw = await this.callApi(prompt, AnglesResponseSchema)
    return AnglesResponseSchema.parse(raw).angles
  }

  async generatePlan(inputs: StudyInputs): Promise<StudyPlan> {
    const prompt = buildPlanPrompt(inputs)
    const raw = await this.callApi(prompt, PlanResponseSchema)
    return PlanResponseSchema.parse(raw)
  }

  async generateSession(study: Study, week: number): Promise<SessionContent> {
    const prompt = buildSessionPrompt(study, week)
    const raw = await this.callApi(prompt, SessionResponseSchema)
    return SessionResponseSchema.parse(raw) as SessionContent
  }

  async generateSeriesGuide(study: Study): Promise<SeriesGuide> {
    const prompt = buildSeriesGuidePrompt(study)
    const raw = await this.callApi(prompt, SeriesGuideSchema)
    return SeriesGuideSchema.parse(raw) as SeriesGuide
  }

  async refineSlideDeck(study: Study, session: Session, deck: SlideDeck): Promise<SlideDeck> {
    const prompt = buildSlideDeckRefinementPrompt(study, session, deck)
    const raw = await this.callApi(prompt, SlideDeckSchema, { task: "slides" })
    return SlideDeckSchema.parse(raw) as SlideDeck
  }
}
