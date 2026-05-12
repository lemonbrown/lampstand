import OpenAI from "openai"
import type { ResponseFormatJSONSchema } from "openai/resources/shared"
import type { ZodTypeAny } from "zod"
import { zodToJsonSchema } from "zod-to-json-schema"
import { BaseGenerationProvider } from "./base.provider"

function stripMarkdown(text: string): string {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  return match?.[1]?.trim() ?? text.trim()
}

export class OpenRouterProvider extends BaseGenerationProvider {
  private client: OpenAI
  private model: string
  private slideModel: string

  constructor() {
    super()
    this.client = new OpenAI({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "https://lampstand.app",
        "X-Title": "Lampstand",
      },
    })
    this.model = process.env.OPENROUTER_MODEL ?? "anthropic/claude-opus-4-7"
    this.slideModel = process.env.OPENROUTER_SLIDE_MODEL ?? this.model
  }

  protected async callApi(prompt: string, schema: ZodTypeAny, options?: { task?: "slides" }): Promise<unknown> {
    const jsonSchema = zodToJsonSchema(schema, { target: "openApi3" })
    const model = options?.task === "slides" ? this.slideModel : this.model

    const strictResponseFormat: ResponseFormatJSONSchema = {
      type: "json_schema",
      json_schema: {
        name: "output",
        strict: true,
        schema: jsonSchema as Record<string, unknown>,
      },
    }

    try {
      return await this.callChat(prompt, model, strictResponseFormat)
    } catch (err) {
      if (!this.shouldRetryWithJsonObject(err)) throw err
      console.warn("[openrouter] json_schema response_format failed; retrying with json_object")
      return this.callChat(prompt, model, { type: "json_object" })
    }
  }

  private async callChat(
    prompt: string,
    model: string,
    responseFormat: ResponseFormatJSONSchema | { type: "json_object" },
  ): Promise<unknown> {
    const response = await this.client.chat.completions.create({
      model,
      response_format: responseFormat,
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant. Always respond with valid JSON only. No markdown, no explanation - raw JSON.",
        },
        { role: "user", content: prompt },
      ],
    })

    const content = response.choices[0]?.message.content
    if (!content) throw new Error("OpenRouter response was empty")
    return JSON.parse(stripMarkdown(content))
  }

  private shouldRetryWithJsonObject(err: unknown): boolean {
    if (!(err instanceof Error)) return false
    const status = (err as Error & { status?: number }).status
    return status === 400 || err.message.includes("response_format") || err.message.includes("Provider returned error")
  }
}
