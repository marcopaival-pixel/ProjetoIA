import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import OpenAI from "openai";
import { retrieveRelevantChunks, buildContextFromChunks, buildRAGSystemPrompt } from "@/lib/rag/retriever";
import { sendWhatsAppText } from "@/lib/integrations/whatsapp";
import { triggerAutomations } from "@/lib/automations/executor";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// WhatsApp Cloud API webhook verification
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// WhatsApp Cloud API webhook handler
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Validate webhook
    if (body.object !== "whatsapp_business_account") {
      return NextResponse.json({ status: "ok" });
    }

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        if (!value?.messages) continue;

        for (const message of value.messages) {
          if (message.type !== "text") continue;

          const from = message.from;
          const text = message.text?.body ?? "";
          const phoneNumberId = value.metadata?.phone_number_id;

          // Find integration config
          const integration = await db.integration.findFirst({
            where: {
              type: "WHATSAPP",
              isActive: true,
              config: { path: ["phoneNumberId"], equals: phoneNumberId },
            },
          });

          if (!integration) continue;

          const config = integration.config as any;
          const childAIId = config.childAIId;

          let systemPrompt = "Você é um assistente virtual. Responda em português do Brasil de forma clara e concisa. Máximo 160 caracteres para WhatsApp.";
          let model = "gpt-4o-mini";

          if (childAIId) {
            const childAI = await db.childAI.findUnique({
              where: { id: childAIId },
              include: { knowledgeBases: true },
            });
            if (childAI) {
              systemPrompt = childAI.systemPrompt + "\n\nIMPORTANTE: Respostas curtas e diretas, máximo 500 caracteres.";
              model = childAI.model;

              if (childAI.knowledgeBases.length > 0) {
                const kbIds = childAI.knowledgeBases.map((kb: any) => kb.id);
                const chunks = await retrieveRelevantChunks(
                  text,
                  kbIds,
                  3,
                  0.65,
                  integration.organizationId
                );
                if (chunks.length > 0) {
                  const context = buildContextFromChunks(chunks);
                  systemPrompt = buildRAGSystemPrompt(systemPrompt, context);
                }
              }
            }
          }

          // Get or create conversation
          const existingMessages = await db.message.count({
            where: { conversationId: `wa-${from}` },
          });

          const conversation = await db.conversation.upsert({
            where: { id: `wa-${from}` },
            create: {
              id: `wa-${from}`,
              organizationId: integration.organizationId,
              childAIId: childAIId ?? null,
              channel: "WHATSAPP",
              sessionId: from,
            },
            update: { updatedAt: new Date() },
          });

          // Save user message
          await db.message.create({
            data: {
              conversationId: conversation.id,
              role: "USER",
              content: text,
            },
          });

          if (existingMessages === 0 && childAIId) {
            void triggerAutomations({
              childAIId,
              organizationId: integration.organizationId,
              trigger: "NEW_CONVERSATION",
              context: {
                channel: "WHATSAPP",
                phone: from,
                phoneNumberId,
                accessToken: config.accessToken,
                conversationId: conversation.id,
              },
            }).catch((err) => console.error("[AUTOMATION_WA_NEW_CONV]", err));
          }

          // Get AI response
          const recentMessages = await db.message.findMany({
            where: { conversationId: conversation.id },
            orderBy: { createdAt: "desc" },
            take: 10,
          });

          const messagesForAI = recentMessages
            .reverse()
            .map((m: any) => ({ role: m.role.toLowerCase() as "user" | "assistant", content: m.content }));

          const completion = await openai.chat.completions.create({
            model,
            messages: [{ role: "system", content: systemPrompt }, ...messagesForAI],
            max_tokens: 512,
          });

          const replyText = completion.choices[0].message.content ?? "Desculpe, não consegui processar sua mensagem.";

          // Save assistant message
          await db.message.create({
            data: {
              conversationId: conversation.id,
              role: "ASSISTANT",
              content: replyText,
              tokens: completion.usage?.total_tokens,
              model,
            },
          });

          // Send WhatsApp reply
          await sendWhatsAppText(from, replyText, phoneNumberId, config.accessToken);

          // Log usage
          await db.usageLog.create({
            data: {
              organizationId: integration.organizationId,
              type: "CHAT",
              tokensUsed: completion.usage?.total_tokens ?? 0,
              cost: ((completion.usage?.total_tokens ?? 0) / 1000) * 0.001,
              model,
              metadata: { channel: "whatsapp", from },
            },
          });
        }
      }
    }

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("[WHATSAPP]", error);
    return NextResponse.json({ status: "ok" }); // Always 200 for WhatsApp
  }
}
