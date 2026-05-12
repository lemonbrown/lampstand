import OpenAI from "openai"
import type { ZodTypeAny } from "zod"
import { zodToJsonSchema } from "zod-to-json-schema"
import { BaseGenerationProvider } from "./base.provider"

export class OpenAIProvider extends BaseGenerationProvider {
  private client: OpenAI
  private model: string

  constructor() {
    super()
    this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    this.model = process.env.OPENAI_MODEL ?? "gpt-4o"
  }

  protected async callApi(prompt: string, schema: ZodTypeAny): Promise<unknown> {
    const jsonSchema = zodToJsonSchema(schema, { target: "openApi3" })

    const response = await this.client.chat.completions.create({
      model: this.model,
      response_format: {
        type: "json_schema",
        json_schema: { name: "output", strict: true, schema: jsonSchema },
      },
      messages: [{ role: "user", content: prompt }],
    })

    const content = response.choices[0]?.message.content
    if (!content) throw new Error("OpenAI response was empty")
    return JSON.parse(content)
  }
}
