import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getOrgContext, isOrgWriteError } from "@/lib/org";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { stepCountIs, streamText } from "ai";
import { buildChildAIContext } from "@/lib/knowledge/context-orchestrator";
import { buildMotherAIContext } from "@/lib/learning/context-builder";
import { detectMemoryCandidate } from "@/lib/learning/detect";
import { resolveLlmForOrganization } from "@/lib/llm/provider";
import { triggerAutomations } from "@/lib/automations/executor";
import { shieldUserMessage } from "@/lib/security/nexus-gateway";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import { systemTools } from "@/lib/ai/tools/system-tools";
import { VOICE_DUAL_CHANNEL_INSTRUCTION } from "@/lib/voice/speech-preprocessor";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    console.log("[CHAT] session:", session?.user?.id ? `user=${session.user.id} isSuperAdmin=${session.user.isSuperAdmin}` : "NO SESSION");
    if (!session?.user?.id) {
      console.log("[CHAT] Rejecting: no session");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { messages, aiId, childAIId, mode = "simulation", conversationId, motherPersona, weather, voiceMode } = body;
    const chatMode = mode === "production" ? "production" : "simulation";
    const lastUserMessage = messages.findLast((m: { role: string }) => m.role === "user")?.content ?? "";
    const voicePromptAddon = voiceMode ? `\n\n${VOICE_DUAL_CHANNEL_INSTRUCTION}` : "";
    console.log("[CHAT] aiId:", aiId, "childAIId:", childAIId, "mode:", chatMode, "msgLen:", lastUserMessage.length);

    // --- Mother AI: superAdmin path (may not have orgContext) ---
    if (aiId === "mother") {
      console.log("[CHAT-MOTHER] Entering Mother AI path");
      if (!session.user.isSuperAdmin) {
        console.log("[CHAT-MOTHER] Rejecting: not superAdmin");
        return NextResponse.json(
          { error: "Acesso à IA Mãe restrito. Use sua IA Filha." },
          { status: 403 }
        );
      }

      // Try to get org context; for superAdmins without admin access it will be null
      let ctx = await getOrgContext();
      console.log("[CHAT-MOTHER] orgContext:", ctx ? `orgId=${ctx.organizationId}` : "NULL");

      // If no org context, find an organization the superAdmin can use
      let organizationId: string | null = ctx?.organizationId ?? null;
      if (!organizationId) {
        const firstOrg = await db.organization.findFirst({
          orderBy: { createdAt: "asc" },
          select: { id: true },
        });
        organizationId = firstOrg?.id ?? null;
        console.log("[CHAT-MOTHER] Fallback org:", organizationId);
      }

      let systemPrompt = "Você é a Athenas IA Mãe. Responda em português do Brasil de forma clara e útil.";
      let model = "gpt-4o";

      const motherAI = await nexusCoreClient.getMotherAI();
      console.log("[CHAT-MOTHER] motherAI found:", motherAI ? `id=${(motherAI as any).id} model=${(motherAI as any).model}` : "NULL");
      if (motherAI && typeof motherAI === "object" && "id" in motherAI) {
        const m = motherAI as {
          id: string;
          systemPrompt?: string | null;
          model?: string;
        };
        if (organizationId) {
          systemPrompt = await buildMotherAIContext(
            organizationId,
            m.id,
            lastUserMessage,
            m.systemPrompt ?? "Você é a Athenas IA Mãe."
          );
        } else {
          systemPrompt = m.systemPrompt ?? systemPrompt;
        }
        if (typeof motherPersona === "string" && motherPersona.trim()) {
          systemPrompt += `\n\n${motherPersona.trim()}`;
        }
        model = m.model ?? model;
      }

      if (weather?.temp != null && weather?.description) {
        systemPrompt += `\n\n[CONTEXTO CLIMÁTICO REALTIME]\nCidade: ${weather.city}\nTemperatura Atual: ${weather.temp}°C (Sensação Térmica: ${weather.feelsLike}°C)\nCondição: ${weather.condition} (${weather.description})\nUmidade: ${weather.humidity}%\nVento: ${weather.windSpeed} km/h\nQuando o usuário perguntar sobre clima, temperatura ou previsão, responda diretamente com esses dados. Use a ferramenta consultarClimaClimatico apenas se precisar de outra cidade ou previsão detalhada de 7 dias.`;
      } else if (weather?.city) {
        systemPrompt += `\n\n[CONTEXTO CLIMÁTICO]\nCidade do usuário: ${weather.city}. Se perguntarem sobre o clima, use a ferramenta consultarClimaClimatico com essa cidade.`;
      }

      console.log("[CHAT-MOTHER] Resolving LLM model:", model, "orgId:", organizationId);
      const llm = organizationId
        ? await resolveLlmForOrganization(organizationId, model)
        : await resolvePlatformLlm(model);
      console.log("[CHAT-MOTHER] LLM resolved:", llm.modelId, "provider:", llm.provider);

      console.log("[CHAT-MOTHER] Starting streamText...");
      const result = streamText({
        model: llm.model,
        system: systemPrompt + voicePromptAddon,
        messages,
        tools: systemTools,
        stopWhen: stepCountIs(5),
        onFinish: async ({ text, usage }: { text: string; usage: any }) => {
          console.log("[CHAT-MOTHER] Stream finished. Response length:", text?.length, "tokens:", usage.totalTokens);
          if (organizationId) {
            await db.usageLog
              .create({
                data: {
                  organizationId,
                  childAIId: null,
                  type: "CHAT",
                  tokensUsed: usage.totalTokens || 0,
                  inputTokens: (usage as { promptTokens?: number }).promptTokens || 0,
                  outputTokens: (usage as { completionTokens?: number }).completionTokens || 0,
                  cost: 0,
                  model: llm.modelId,
                  channel: "WEB",
                  conversationId: null,
                  metadata: { mode: chatMode, llmBillingMode: llm.billingMode, llmProvider: llm.provider, motherAI: true },
                },
              })
              .catch(() => {});
          }
        },
      } as any);

      const response = result.toTextStreamResponse();
      response.headers.set("X-Chat-Mode", chatMode);
      console.log("[CHAT-MOTHER] Returning streaming response");
      return response;
    }

    // --- Non-mother paths: require org context ---
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { getDbForOrganization } = await import("@/lib/db/tenant-db");
    const tenantDb = await getDbForOrganization(ctx.organizationId);

    try {
      requirePermission(ctx.role, "chat:use", ctx.adminAccess?.mode);
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    if (lastUserMessage) {
      const { analyzePromptShieldAsync } = await import("@/lib/security/nexus-gateway/shield");
      const shield = await analyzePromptShieldAsync(lastUserMessage);
      if (!shield.allowed) {
        return NextResponse.json(
          { error: "Mensagem bloqueada pelo Nexus Shield.", reason: shield.reason },
          { status: 403 }
        );
      }
    }

    let systemPrompt = "Você é um assistente inteligente. Responda em português do Brasil de forma clara e útil.";
    let model = "gpt-4o";
    let resolvedChildAIId: string | null = childAIId ?? null;

    if (childAIId) {
      const childAI = await tenantDb.childAI.findFirst({
        where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
      });

      if (childAI) {
        resolvedChildAIId = childAI.id;
        const config = (childAI.config as Record<string, unknown>) ?? {};
        const greeting = config.greeting as string | undefined;

        let basePrompt = childAI.systemPrompt;
        if (childAI.personality) basePrompt += `\n\nPersonalidade: ${childAI.personality}`;
        if (childAI.tone) basePrompt += `\nTom de voz: ${childAI.tone}`;
        if (greeting) basePrompt += `\nSaudação: ${greeting}`;

        model = childAI.model;

        systemPrompt = await buildChildAIContext(
          ctx.organizationId,
          childAI.id,
          lastUserMessage,
          basePrompt,
          { simulation: chatMode === "simulation" }
        );
      }
    } else if (aiId && aiId !== "mother") {
      const childAI = await tenantDb.childAI.findFirst({
        where: { slug: aiId, organizationId: ctx.organizationId, deletedAt: null },
      });

      if (childAI) {
        resolvedChildAIId = childAI.id;
        model = childAI.model;
        systemPrompt = await buildChildAIContext(
          ctx.organizationId,
          childAI.id,
          lastUserMessage,
          childAI.systemPrompt,
          { simulation: chatMode === "simulation" }
        );
      }
    }

    const llm = await resolveLlmForOrganization(ctx.organizationId, model);

    let activeConversationId = conversationId as string | undefined;

    if (chatMode === "production" && resolvedChildAIId && !activeConversationId) {
      const conv = await tenantDb.conversation.create({
        data: {
          organizationId: ctx.organizationId,
          childAIId: resolvedChildAIId,
          userId: ctx.userId,
          title: lastUserMessage.slice(0, 80) || "Nova conversa",
          channel: "WEB",
          metadata: { mode: chatMode },
        },
      });
      activeConversationId = conv.id;

      void triggerAutomations({
        childAIId: resolvedChildAIId,
        organizationId: ctx.organizationId,
        trigger: "NEW_CONVERSATION",
        context: { channel: "WEB", conversationId: conv.id },
      }).catch((err) => console.error("[AUTOMATION_NEW_CONVERSATION]", err));
    } else if (chatMode === "simulation" && !activeConversationId) {
      const conv = await tenantDb.conversation.create({
        data: {
          organizationId: ctx.organizationId,
          childAIId: resolvedChildAIId,
          userId: ctx.userId,
          title: `[Simulação] ${lastUserMessage.slice(0, 60) || "Teste"}`,
          channel: "WEB",
          metadata: { mode: "simulation" },
        },
      });
      activeConversationId = conv.id;
    }

    if (weather?.temp != null && weather?.description) {
      systemPrompt += `\n\n[CONTEXTO CLIMÁTICO REALTIME]\nCidade: ${weather.city}\nTemperatura Atual: ${weather.temp}°C (Sensação Térmica: ${weather.feelsLike}°C)\nCondição: ${weather.condition} (${weather.description})\nUmidade: ${weather.humidity}%\nVento: ${weather.windSpeed} km/h\nQuando o usuário perguntar sobre clima, temperatura ou previsão, responda diretamente com esses dados. Use a ferramenta consultarClimaClimatico apenas se precisar de outra cidade ou previsão detalhada de 7 dias.`;
    } else if (weather?.city) {
      systemPrompt += `\n\n[CONTEXTO CLIMÁTICO]\nCidade do usuário: ${weather.city}. Se perguntarem sobre o clima, use a ferramenta consultarClimaClimatico com essa cidade.`;
    }

    const result = streamText({
      model: llm.model,
      system: systemPrompt + voicePromptAddon,
      messages,
      tools: systemTools,
      stopWhen: stepCountIs(5),
      onFinish: async ({ text, usage }: { text: string; usage: any }) => {
        if (chatMode === "production" && resolvedChildAIId && lastUserMessage && text) {
          const suggestion = await detectMemoryCandidate(lastUserMessage, text);
          if (suggestion.shouldSuggest) {
            console.log("[MEMORY SUGGESTION]", suggestion);
          }
        }

        if (activeConversationId) {
          await tenantDb.message
            .createMany({
              data: [
                {
                  conversationId: activeConversationId,
                  role: "USER",
                  content: lastUserMessage,
                  tokens: (usage as { promptTokens?: number }).promptTokens ?? 0,
                  model: llm.modelId,
                },
                {
                  conversationId: activeConversationId,
                  role: "ASSISTANT",
                  content: text,
                  tokens: (usage as { completionTokens?: number }).completionTokens ?? 0,
                  model: llm.modelId,
                },
              ],
            })
            .catch(() => {});
        }

        await tenantDb.usageLog
          .create({
            data: {
              organizationId: ctx.organizationId,
              childAIId: resolvedChildAIId,
              type: "CHAT",
              tokensUsed: usage.totalTokens || 0,
              inputTokens: (usage as { promptTokens?: number }).promptTokens || 0,
              outputTokens: (usage as { completionTokens?: number }).completionTokens || 0,
              cost: 0,
              model: llm.modelId,
              channel: "WEB",
              conversationId: activeConversationId ?? null,
              metadata: { mode: chatMode, llmBillingMode: llm.billingMode, llmProvider: llm.provider },
            },
          })
          .catch(() => {});
      },
    } as any);

    const response = result.toTextStreamResponse();
    if (activeConversationId) {
      response.headers.set("X-Conversation-Id", activeConversationId);
    }
    response.headers.set("X-Chat-Mode", chatMode);
    return response;
  } catch (error) {
    console.error("[CHAT]", error);
    return NextResponse.json({ error: "Erro ao processar mensagem." }, { status: 500 });
  }
}

/** Fallback LLM when no organization is available (superAdmin without org) */
async function resolvePlatformLlm(preferredModel?: string) {
  const { createOpenAI } = await import("@ai-sdk/openai");
  const platformOpenAI = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const modelId = preferredModel ?? "gpt-4o";
  return {
    model: platformOpenAI(modelId),
    modelId,
    billingMode: "PLATFORM" as const,
    provider: "PLATFORM" as const,
    apiKey: process.env.OPENAI_API_KEY,
  };
}

