import { generateText, streamText } from "ai";
import { db } from "@/lib/db";
import { buildMotherAIContext } from "@/lib/learning/context-builder";
import { resolveLlmForOrganization } from "@/lib/llm/provider";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import { shieldUserMessage } from "@/lib/security/nexus-gateway";
import type { DesktopContext } from "@/lib/desktop/context";
import { parseDesktopCommand } from "@/lib/desktop/commands";
import { resolveMotherScreenFromText, parseWeatherWidgetData } from "@/lib/mother-screens/commands";
import { getMotherModulesForRole } from "@/lib/desktop/mother-modules";
import { parseAvatarMode } from "@/lib/avatar";
import { parseMotherAvatarConfig } from "@/lib/mother-ai-config";

export type DesktopMotherChatInput = {
  message: string;
  conversationId?: string;
  mode?: "simulation" | "production";
  baseUrl: string;
  stream?: boolean;
};

export type DesktopMotherChatResult = {
  reply: string;
  conversationId?: string;
  actions: Array<Record<string, unknown>>;
};

export async function handleDesktopMotherChat(
  ctx: DesktopContext,
  input: DesktopMotherChatInput
): Promise<DesktopMotherChatResult | Response> {
  const chatMode = input.mode === "production" ? "production" : "simulation";
  const lastUserMessage = input.message.trim();
  if (!lastUserMessage) {
    return { reply: "Como posso auxiliar na estratégia e gestão hoje?", actions: [] };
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

  const motherAI = await nexusCoreClient.getMotherAI();
  const avatarConfig = parseMotherAvatarConfig(
    motherAI && typeof motherAI === "object"
      ? (motherAI as { avatarConfig?: unknown }).avatarConfig
      : undefined
  );
  const defaultAvatarMode = parseAvatarMode(avatarConfig.avatarMode);

  const command = await parseDesktopCommand({
    message: lastUserMessage,
    organizationId: ctx.organizationId,
    userId: ctx.userId,
    role: ctx.role,
    deviceId: ctx.deviceId,
    orgSlug: "platform",
    baseUrl: input.baseUrl,
    nexusPath: "/admin",
    modules: getMotherModulesForRole(ctx.role),
    avatarMode: defaultAvatarMode,
  });

  const actions: Array<Record<string, unknown>> = [];
  if (command.type === "switch_avatar") {
    actions.push({ type: "switch_avatar", mode: command.mode });
    return { reply: command.reply, actions };
  }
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
          ? "Nexus Admin"
          : "link";
    return { reply: `Abrindo ${label}.`, actions };
  }
  if (command.type === "show_widget") {
    actions.push(command);
    return { reply: command.reply, actions };
  }

  const shield = shieldUserMessage(lastUserMessage);
  if (!shield.allowed) {
    return { reply: "Mensagem bloqueada pelo Nexus Shield.", actions: [] };
  }

  if (!motherAI || typeof motherAI !== "object" || !("id" in motherAI)) {
    return { reply: "IA Mãe não configurada no Nexus Core.", actions: [] };
  }

  const m = motherAI as {
    id: string;
    systemPrompt?: string | null;
    model?: string;
    name?: string;
  };

  let activeConversationId = input.conversationId;
  if (!activeConversationId) {
    const conv = await db.conversation.create({
      data: {
        organizationId: ctx.organizationId,
        userId: ctx.userId,
        title: lastUserMessage.slice(0, 80) || "Desktop Mother",
        channel: "DESKTOP",
        metadata: { mode: chatMode, deviceId: ctx.deviceId, persona: "MOTHER" },
      },
    });
    activeConversationId = conv.id;
  }

  const systemPrompt = await buildMotherAIContext(
    ctx.organizationId,
    m.id,
    lastUserMessage,
    m.systemPrompt ?? "Você é a Athenas IA Mãe.",
    ctx.userId
  );

  const llm = await resolveLlmForOrganization(ctx.organizationId, m.model ?? "gpt-4o");
  if (input.stream) {
    const result = streamText({
      model: llm.model,
      system: `${systemPrompt}\n\nVocê está respondendo pelo Athenas Nexus Desktop. Seja concisa e estratégica.`,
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
    system: `${systemPrompt}\n\nVocê está respondendo pelo Athenas Nexus Desktop. Seja concisa e estratégica.`,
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

  return { reply: text, conversationId: activeConversationId, actions };
}
