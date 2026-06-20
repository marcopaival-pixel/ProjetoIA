import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import OpenAI from "openai";
import { retrieveRelevantChunks, buildContextFromChunks, buildRAGSystemPrompt } from "@/lib/rag/retriever";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orgSlug: string }> }
) {
  try {
    const { orgSlug } = await params;
    const { message, sessionId, aiSlug } = await req.json();

    const org = await db.organization.findUnique({ where: { slug: orgSlug } });
    if (!org) return NextResponse.json({ error: "Organization not found" }, { status: 404 });

    // Check widget integration
    const integration = await db.integration.findFirst({
      where: { organizationId: org.id, type: "SITE_WIDGET", isActive: true },
    });
    if (!integration) return NextResponse.json({ error: "Widget not configured" }, { status: 403 });

    let systemPrompt = "Você é um assistente virtual. Responda em português do Brasil.";
    let model = "gpt-4o-mini";

    if (aiSlug) {
      const childAI = await db.childAI.findFirst({
        where: { slug: aiSlug, organizationId: org.id },
        include: { knowledgeBases: true },
      });
      if (childAI) {
        systemPrompt = childAI.systemPrompt;
        model = childAI.model;
        if (childAI.knowledgeBases.length > 0) {
          const chunks = await retrieveRelevantChunks(
            message,
            childAI.knowledgeBases.map((k: any) => k.id),
            4,
            0.65,
            org.id
          );
          if (chunks.length > 0) {
            systemPrompt = buildRAGSystemPrompt(systemPrompt, buildContextFromChunks(chunks));
          }
        }
      }
    }

    const completion = await openai.chat.completions.create({
      model,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: message }],
      max_tokens: 512,
    });

    const reply = completion.choices[0].message.content ?? "Como posso ajudar?";

    return NextResponse.json({ reply, sessionId });
  } catch (error) {
    console.error("[WIDGET]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
