import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { DEFAULT_MODELS, type LlmProvider } from "./provider";

export type LlmTestResult = {
  ok: boolean;
  provider: LlmProvider;
  model: string;
  latencyMs: number;
  message: string;
};

function resolveModel(provider: LlmProvider, model?: string | null) {
  return model?.trim() || DEFAULT_MODELS[provider];
}

function buildModel(provider: LlmProvider, apiKey: string, modelId: string) {
  switch (provider) {
    case "OPENROUTER":
      return createOpenAI({
        apiKey,
        baseURL: "https://openrouter.ai/api/v1",
      })(modelId);
    case "OPENAI":
      return createOpenAI({ apiKey })(modelId);
    case "ANTHROPIC":
      return createAnthropic({ apiKey })(modelId);
    case "GOOGLE":
      return createGoogleGenerativeAI({ apiKey })(modelId);
  }
}

export async function testLlmConnection(
  provider: LlmProvider,
  apiKey: string,
  model?: string | null
): Promise<LlmTestResult> {
  const modelId = resolveModel(provider, model);
  const startedAt = Date.now();

  try {
    const result = await generateText({
      model: buildModel(provider, apiKey, modelId),
      prompt: "Responda apenas com a palavra OK.",
      maxOutputTokens: 8,
      temperature: 0,
    });

    const latencyMs = Date.now() - startedAt;
    const response = result.text.trim();

    return {
      ok: true,
      provider,
      model: modelId,
      latencyMs,
      message: response
        ? `Conexão verificada (${latencyMs}ms). Resposta: ${response.slice(0, 40)}`
        : `Conexão verificada (${latencyMs}ms).`,
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const message =
      error instanceof Error ? error.message : "Falha ao testar conexão com o provedor.";

    return {
      ok: false,
      provider,
      model: modelId,
      latencyMs,
      message,
    };
  }
}
