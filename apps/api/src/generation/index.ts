import type { GenerationProvider } from "@lampstand/types"
import { AnthropicProvider } from "./providers/anthropic.provider"
import { OpenAIProvider } from "./providers/openai.provider"
import { OllamaProvider } from "./providers/ollama.provider"
import { OpenRouterProvider } from "./providers/openrouter.provider"

function resolveProvider(): GenerationProvider {
  switch (process.env.GENERATION_PROVIDER) {
    case "openai":      return new OpenAIProvider()
    case "ollama":      return new OllamaProvider()
    case "openrouter":  return new OpenRouterProvider()
    default:            return new AnthropicProvider()
  }
}

export const provider = resolveProvider()
