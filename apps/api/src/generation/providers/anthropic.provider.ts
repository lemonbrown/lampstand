import Anthropic from "@anthropic-ai/sdk"
import type { ZodTypeAny } from "zod"
import { zodToJsonSchema } from "zod-to-json-schema"
import { BaseGenerationProvider } from "./base.provider"

export class AnthropicProvider extends BaseGenerationProvider {
  private client: Anthropic
  private model: string

  constructor() {
    super()
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
    this.model = process.env.ANTHROPIC_MODEL ?? "claude-opus-4-7"
  }

  protected async callApi(prompt: string, schema: ZodTypeAny): Promise<unknown> {
    const jsonSchema = zodToJsonSchema(schema, { target: "openApi3" })

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      tools: [{
        name: "output",
        description: "Structured generation output",
        input_schema: jsonSchema as Anthropic.Tool["input_schema"],
      }],
      tool_choice: { type: "tool", name: "output" },
      messages: [{ role: "user", content: prompt }],
    })

    const toolUse = response.content.find(b => b.type === "tool_use")
    if (!toolUse || toolUse.type !== "tool_use") {
      throw new Error("Anthropic response did not include tool use")
    }
    return toolUse.input
  }
}
