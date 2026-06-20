import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import OpenAI from "openai";
import { retrieveRelevantChunks, buildContextFromChunks, buildRAGSystemPrompt } from "@/lib/rag/retriever";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const update = await req.json();
    const message = update.message || update.edited_message;
    if (!message?.text) return NextResponse.json({ ok: true });

    const chatId = message.chat.id;
    const text = message.text;
    const botToken = req.headers.get("x-bot-token");

    if (!botToken) return NextResponse.json({ ok: true });

    // Find integration
    const integration = await db.integration.findFirst({
      where: {
        type: "TELEGRAM",
        isActive: true,
        config: { path: ["botToken"], equals: botToken },
      },
    });

    if (!integration) return NextResponse.json({ ok: true });

    const config = integration.config as any;

    let systemPrompt = "Você é um assistente virtual no Telegram. Responda em português do Brasil. Use formatação Markdown quando útil.";
    let model = "gpt-4o-mini";

    if (config.childAIId) {
      const childAI = await db.childAI.findUnique({
        where: { id: config.childAIId },
        include: { knowledgeBases: true },
      });
      if (childAI) {
        systemPrompt = childAI.systemPrompt;
        model = childAI.model;
        if (childAI.knowledgeBases.length > 0) {
          const chunks = await retrieveRelevantChunks(
            text,
            childAI.knowledgeBases.map((k: any) => k.id),
            4,
            0.65,
            integration.organizationId
          );
          if (chunks.length > 0) {
            systemPrompt = buildRAGSystemPrompt(systemPrompt, buildContextFromChunks(chunks));
          }
        }
      }
    }

    // Get conversation history
    const conversation = await db.conversation.upsert({
      where: { id: `tg-${chatId}` },
      create: { id: `tg-${chatId}`, organizationId: integration.organizationId, channel: "TELEGRAM", sessionId: String(chatId) },
      update: { updatedAt: new Date() },
    });

    await db.message.create({ data: { conversationId: conversation.id, role: "USER", content: text } });

    const history = await db.message.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    const completion = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.reverse().map((m: any) => ({ role: m.role.toLowerCase() as "user" | "assistant", content: m.content })),
      ],
      max_tokens: 1024,
    });

    const reply = completion.choices[0].message.content ?? "Não consegui processar sua mensagem.";

    await db.message.create({ data: { conversationId: conversation.id, role: "ASSISTANT", content: reply, tokens: completion.usage?.total_tokens, model } });

    // Send Telegram reply
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: reply, parse_mode: "Markdown" }),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[TELEGRAM]", error);
    return NextResponse.json({ ok: true });
  }
}
