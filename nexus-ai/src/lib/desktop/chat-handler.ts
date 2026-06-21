import { db } from "@/lib/db";
import { generateText, streamText } from "ai";
import { buildChildAIContext } from "@/lib/knowledge/context-orchestrator";
import { resolveLlmForOrganization } from "@/lib/llm/provider";
import { shieldUserMessage } from "@/lib/security/nexus-gateway";
import { triggerAutomations } from "@/lib/automations/executor";
import type { DesktopContext } from "@/lib/desktop/context";
import { getEligibleChildAIById } from "@/lib/desktop/child-ai-access";
import { parseDesktopCommand } from "@/lib/desktop/commands";
import { resolveMotherScreenFromText, parseWeatherWidgetData } from "@/lib/mother-screens/commands";

export type DesktopChatInput = {
  message: string;
  childAIId?: string;
  conversationId?: string;
  mode?: "simulation" | "production";
  baseUrl: string;
  orgSlug: string;
  stream?: boolean;
};

export type DesktopChatResult = {
  reply: string;
  conversationId?: string;
  actions: Array<Record<string, unknown>>;
};

export async function handleDesktopChat(
  ctx: DesktopContext,
  input: DesktopChatInput
): Promise<DesktopChatResult | Response> {
  const chatMode = input.mode === "production" ? "production" : "simulation";
  const lastUserMessage = input.message.trim();
  if (!lastUserMessage) {
    return { reply: "Como posso ajudar?", actions: [] };
  }

  const resolvedScreen = resolveMotherScreenFromText(lastUserMessage);
  if (resolvedScreen) {
    const data =
      resolvedScreen.screenId === "weather"
        ? parseWeatherWidgetData(lastUserMessage)
        : resolvedScreen.data;
    return {
      reply: `Carregando o painel de ${resolvedScreen.screen.name} na tela...`,
      actions: [{ type: "show_widget", widgetId: resolvedScreen.screenId, data }],
    };
  }

  const command = await parseDesktopCommand({
    message: lastUserMessage,
    organizationId: ctx.organizationId,
    userId: ctx.userId,
    role: ctx.role,
    deviceId: ctx.deviceId,
    orgSlug: input.orgSlug,
    baseUrl: input.baseUrl,
  });

  const actions: Array<Record<string, unknown>> = [];
  if (command.type === "change_environment") {
    actions.push(command);
    return { reply: command.reply, actions };
  }
  if (command.type === "toggle_dashboard") {
    actions.push(command);
    return { reply: command.reply, actions };
  }
  if (command.type === "open_module" || command.type === "open_nexus" || command.type === "open_url") {
    actions.push(command);
    const label =
      command.type === "open_module"
        ? command.label
        : command.type === "open_nexus"
          ? "Nexus"
          : "link";
    return {
      reply: `Abrindo ${label}.`,
      actions,
    };
  }
  if (command.type === "show_widget") {
    actions.push(command);
    return { reply: command.reply, actions };
  }

  const shield = shieldUserMessage(lastUserMessage);
  if (!shield.allowed) {
    return {
      reply: "Mensagem bloqueada pelo Nexus Shield.",
      actions: [],
    };
  }

  const childAIId = input.childAIId ?? ctx.childAIId;
  if (!childAIId) {
    return {
      reply: "Nenhuma IA Filha ativa encontrada. Configure uma IA no painel Nexus.",
      actions: [],
    };
  }

  const eligible = await getEligibleChildAIById(ctx.organizationId, childAIId);
  if (!eligible) {
    return {
      reply: "Esta IA Filha não está incluída no seu plano ou foi desativada.",
      actions: [],
    };
  }

  const childAI = await db.childAI.findFirst({
    where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
  });
  if (!childAI) {
    return { reply: "IA Filha não encontrada.", actions: [] };
  }

  let activeConversationId = input.conversationId;
  if (!activeConversationId) {
    const conv = await db.conversation.create({
      data: {
        organizationId: ctx.organizationId,
        childAIId: childAI.id,
        userId: ctx.userId,
        title: lastUserMessage.slice(0, 80) || "Desktop",
        channel: "DESKTOP",
        metadata: { mode: chatMode, deviceId: ctx.deviceId },
      },
    });
    activeConversationId = conv.id;

    if (chatMode === "production") {
      void triggerAutomations({
        childAIId: childAI.id,
        organizationId: ctx.organizationId,
        trigger: "NEW_CONVERSATION",
        context: { channel: "DESKTOP", conversationId: conv.id },
      }).catch((err) => console.error("[DESKTOP_AUTOMATION]", err));
    }
  }

  const config = (childAI.config as Record<string, unknown>) ?? {};
  const greeting = config.greeting as string | undefined;
  let basePrompt = childAI.systemPrompt;
  if (childAI.personality) basePrompt += `\n\nPersonalidade: ${childAI.personality}`;
  if (childAI.tone) basePrompt += `\nTom de voz: ${childAI.tone}`;
  if (greeting) basePrompt += `\nSaudação: ${greeting}`;
  basePrompt +=
    "\n\nVocê está respondendo pelo Athenas Desktop. Seja concisa. Se o usuário pedir para abrir um módulo, informe que pode abrir pelo comando 'Abra [módulo]'.";

  const systemPrompt = await buildChildAIContext(
    ctx.organizationId,
    childAI.id,
    lastUserMessage,
    basePrompt,
    { simulation: chatMode === "simulation" }
  );

  const llm = await resolveLlmForOrganization(ctx.organizationId, childAI.model);

  if (input.stream) {
    const result = streamText({
      model: llm.model,
      system: systemPrompt,
      messages: [{ role: "user", content: lastUserMessage }],
      onFinish: async ({ text, usage }) => {
        await db.message
          .createMany({
            data: [
              {
                conversationId: activeConversationId!,
                role: "USER",
                content: lastUserMessage,
                tokens: (usage as any).promptTokens ?? 0,
                model: llm.modelId,
              },
              {
                conversationId: activeConversationId!,
                role: "ASSISTANT",
                content: text,
                tokens: (usage as any).completionTokens ?? 0,
                model: llm.modelId,
              },
            ],
          })
          .catch(() => {});

        await db.usageLog
          .create({
            data: {
              organizationId: ctx.organizationId,
              childAIId: childAI.id,
              type: "CHAT",
              tokensUsed: usage.totalTokens ?? 0,
              inputTokens: (usage as any).promptTokens ?? 0,
              outputTokens: (usage as any).completionTokens ?? 0,
              cost: 0,
              model: llm.modelId,
              channel: "DESKTOP",
              conversationId: activeConversationId,
              metadata: {
                mode: chatMode,
                deviceId: ctx.deviceId,
                llmBillingMode: llm.billingMode,
                llmProvider: llm.provider,
              },
            },
          })
          .catch(() => {});
      },
    });

    const response = result.toTextStreamResponse();
    if (activeConversationId) {
      response.headers.set("X-Conversation-Id", activeConversationId);
    }
    return response;
  }

  const { text, usage } = await generateText({
    model: llm.model,
    system: systemPrompt,
    messages: [{ role: "user", content: lastUserMessage }],
  });

  await db.message
    .createMany({
      data: [
        {
          conversationId: activeConversationId,
          role: "USER",
          content: lastUserMessage,
          tokens: usage.inputTokens ?? 0,
          model: llm.modelId,
        },
        {
          conversationId: activeConversationId,
          role: "ASSISTANT",
          content: text,
          tokens: usage.outputTokens ?? 0,
          model: llm.modelId,
        },
      ],
    })
    .catch(() => {});

  await db.usageLog
    .create({
      data: {
        organizationId: ctx.organizationId,
        childAIId: childAI.id,
        type: "CHAT",
        tokensUsed: usage.totalTokens ?? 0,
        inputTokens: usage.inputTokens ?? 0,
        outputTokens: usage.outputTokens ?? 0,
        cost: 0,
        model: llm.modelId,
        channel: "DESKTOP",
        conversationId: activeConversationId,
        metadata: {
          mode: chatMode,
          deviceId: ctx.deviceId,
          llmBillingMode: llm.billingMode,
          llmProvider: llm.provider,
        },
      },
    })
    .catch(() => {});

  return {
    reply: text,
    conversationId: activeConversationId,
    actions,
  };
}
