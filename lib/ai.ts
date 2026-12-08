import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// Ollama tourne en local et expose une API compatible OpenAI.
// Aucune donnée ne quitte la machine.
const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: "http://localhost:11434/v1",
  supportsStructuredOutputs: true, // nécessaire pour Output.object
});

export const model = ollama(process.env.AI_MODEL ?? "qwen3:8b");
