import type { ZodTypeAny } from "zod"
import { BaseGenerationProvider } from "./base.provider"

export class OllamaProvider extends BaseGenerationProvider {
  private baseUrl: string
  private model: string

  constructor() {
    super()
    this.baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434"
    this.model = process.env.OLLAMA_MODEL ?? "llama3"
  }

  protected async callApi(prompt: string, _schema: ZodTypeAny): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: this.model, prompt, format: "json", stream: false }),
    })

    if (!response.ok) throw new Error(`Ollama error: ${response.statusText}`)
    const data = await response.json() as { response: string }
    return JSON.parse(data.response)
  }
}
