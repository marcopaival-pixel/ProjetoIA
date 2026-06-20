import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";
import { db } from "@/lib/db";
import { getOrgLlmApiKey } from "@/lib/secrets/vault";

export type LlmBillingMode = "PLATFORM" | "BYOK";
export type LlmProvider = "OPENAI" | "ANTHROPIC" | "GOOGLE" | "OPENROUTER";

export type ResolvedLlm = {
  model: LanguageModel;
  modelId: string;
  billingMode: LlmBillingMode;
  provider: LlmProvider | "PLATFORM";
  apiKey?: string;
};

export const DEFAULT_MODELS: Record<LlmProvider, string> = {
  OPENAI: "gpt-4o",
  ANTHROPIC: "claude-sonnet-4-20250514",
  GOOGLE: "gemini-2.0-flash",
  OPENROUTER: "openai/gpt-4o",
};

const DEFAULT_MODEL = DEFAULT_MODELS.OPENAI;

export async function resolveLlmForOrganization(
  organizationId: string,
  preferredModel?: string
): Promise<ResolvedLlm> {
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: {
      llmBillingMode: true,
      llmProvider: true,
      llmApiKey: true,
      llmModel: true,
    },
  });

  const platformOpenAI = createOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  if (org?.llmBillingMode === "BYOK" && org.llmProvider) {
    const apiKey = await getOrgLlmApiKey(org.llmApiKey);
    if (!apiKey) {
      throw new Error("BYOK key missing for organization");
    }
    const provider = org.llmProvider as LlmProvider;
    const modelId =
      org.llmModel?.trim() ||
      DEFAULT_MODELS[provider] ||
      preferredModel ||
      DEFAULT_MODEL;

    switch (provider) {
      case "OPENROUTER": {
        const openRouter = createOpenAI({
          apiKey,
          baseURL: "https://openrouter.ai/api/v1",
        });
        return {
          model: openRouter(modelId),
          modelId,
          billingMode: "BYOK",
          provider: "OPENROUTER",
          apiKey,
        };
      }
      case "OPENAI": {
        const client = createOpenAI({ apiKey });
        return {
          model: client(modelId),
          modelId,
          billingMode: "BYOK",
          provider: "OPENAI",
          apiKey,
        };
      }
      case "ANTHROPIC": {
        const anthropic = createAnthropic({ apiKey });
        return {
          model: anthropic(modelId),
          modelId,
          billingMode: "BYOK",
          provider: "ANTHROPIC",
          apiKey,
        };
      }
      case "GOOGLE": {
        const google = createGoogleGenerativeAI({ apiKey });
        return {
          model: google(modelId),
          modelId,
          billingMode: "BYOK",
          provider: "GOOGLE",
          apiKey,
        };
      }
    }
  }

  const modelId = preferredModel ?? DEFAULT_MODEL;
  return {
    model: platformOpenAI(modelId),
    modelId,
    billingMode: "PLATFORM",
    provider: "PLATFORM",
    apiKey: process.env.OPENAI_API_KEY,
  };
}

/** Embeddings continuam via OpenAI; BYOK OpenAI/OpenRouter usam a chave do cliente. */
export type ResolvedEmbeddingClient = {
  apiKey: string | undefined;
  baseURL?: string;
  usesPlatformKey: boolean;
  provider: LlmProvider | "PLATFORM";
};

export async function resolveEmbeddingClient(
  organizationId: string
): Promise<ResolvedEmbeddingClient> {
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { llmBillingMode: true, llmProvider: true, llmApiKey: true },
  });

  if (org?.llmBillingMode === "BYOK" && org.llmProvider === "OPENAI") {
    const apiKey = await getOrgLlmApiKey(org.llmApiKey);
    if (apiKey) {
      return {
        apiKey,
        usesPlatformKey: false,
        provider: "OPENAI",
      };
    }
  }

  if (
    org?.llmBillingMode === "BYOK" &&
    org.llmProvider === "OPENROUTER"
  ) {
    const apiKey = await getOrgLlmApiKey(org.llmApiKey);
    if (apiKey) {
      return {
        apiKey,
        baseURL: "https://openrouter.ai/api/v1",
        usesPlatformKey: false,
        provider: "OPENROUTER",
      };
    }
  }

  return {
    apiKey: process.env.OPENAI_API_KEY,
    usesPlatformKey: true,
    provider: org?.llmProvider ?? "PLATFORM",
  };
}

/** @deprecated Use resolveEmbeddingClient */
export async function resolveEmbeddingApiKey(organizationId: string): Promise<string | undefined> {
  const client = await resolveEmbeddingClient(organizationId);
  return client.apiKey;
}

export function maskApiKey(key: string | null | undefined): string | null {
  if (!key) return null;
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export function getDefaultModelForProvider(provider: LlmProvider): string {
  return DEFAULT_MODELS[provider];
}
