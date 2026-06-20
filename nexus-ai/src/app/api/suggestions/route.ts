import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { generateSuggestions } from "@/lib/suggestions/generator";
import { getSuggestionState } from "@/lib/suggestions/types";
import { subDays } from "date-fns";

function isSimulation(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== "object") return false;
  return (metadata as Record<string, unknown>).mode === "simulation";
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const childAIId = searchParams.get("childAIId");
    if (!childAIId) {
      return NextResponse.json({ error: "childAIId é obrigatório." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const since = subDays(new Date(), 30);
    const config = (childAI.config as Record<string, unknown>) ?? {};
    const state = getSuggestionState(config);

    const [logs, pendingDocs, totalMemories, pendingApprovals, topTopics] = await Promise.all([
      db.usageLog.findMany({
        where: { organizationId: ctx.organizationId, childAIId, type: "CHAT", createdAt: { gte: since } },
        select: { metadata: true },
      }),
      db.document.count({
        where: { status: "PENDING", knowledgeBase: { organizationId: ctx.organizationId, childAIId } },
      }),
      db.memory.count({
        where: { organizationId: ctx.organizationId, childAIId, mergedIntoId: null },
      }),
      db.approvalRequest.count({
        where: { status: "PENDING", source: { childAIId } },
      }),
      db.memory.groupBy({
        by: ["category"],
        where: { organizationId: ctx.organizationId, childAIId, mergedIntoId: null },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 5,
      }),
    ]);

    const productionChats = logs.filter((l) => !isSimulation(l.metadata)).length;
    const simulationChats = logs.filter((l) => isSimulation(l.metadata)).length;

    const all = generateSuggestions({
      childAIName: childAI.name,
      segment: childAI.segment,
      pendingDocuments: pendingDocs,
      totalMemories,
      simulationChats,
      productionChats,
      topTopics: topTopics.map((t) => ({ topic: t.category, count: t._count.id })),
      pendingTrainings: pendingApprovals,
    });

    const active = all.filter(
      (s) => !state.dismissed.includes(s.id) && !state.completed.includes(s.id)
    );

    return NextResponse.json({ suggestions: active, state });
  } catch (error) {
    console.error("[SUGGESTIONS_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "suggestions:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { childAIId, suggestionId, action, data } = await req.json();
    if (!childAIId || !suggestionId || !action) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
    });
    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const config = (childAI.config as Record<string, unknown>) ?? {};
    const state = getSuggestionState(config);

    if (action === "dismiss") {
      state.dismissed = [...new Set([...state.dismissed, suggestionId])];
    } else if (action === "complete") {
      state.completed = [...new Set([...state.completed, suggestionId])];

      if (data?.type === "faq" && data?.content) {
        await db.memory.create({
          data: {
            organizationId: ctx.organizationId,
            childAIId,
            title: data.title ?? "FAQ gerado",
            content: data.content,
            category: data.category ?? "Perguntas frequentes",
            source: "MANUAL",
            tags: ["faq", "sugestão"],
          },
        });
      } else if (data?.type === "campaign") {
        state.drafts[suggestionId] = {
          type: "campaign",
          title: data.title ?? "Campanha",
          message: data.message ?? "",
          createdAt: new Date().toISOString(),
        };
      }
    }

    await db.childAI.update({
      where: { id: childAIId },
      data: {
        config: { ...config, suggestions: state } as Prisma.InputJsonValue,
      },
    });

    await logAdminWriteAction(ctx, {
      action: "SUGGESTION_UPDATE",
      description: `Sugestão ${action === "dismiss" ? "dispensada" : "concluída"} para IA "${childAI.name}"`,
      ipAddress: getClientIp(req),
      metadata: { childAIId, suggestionId, action },
    });

    return NextResponse.json({ success: true, state });
  } catch (error) {
    console.error("[SUGGESTIONS_POST]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
