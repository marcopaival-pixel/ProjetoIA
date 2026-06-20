import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";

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
      where: {
        id: childAIId,
        organizationId: ctx.organizationId,
        deletedAt: null,
      },
    });

    if (!childAI) {
      return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      conversationsToday,
      totalMemories,
      pendingDocuments,
      pendingApprovals,
      suggestionsCount,
    ] = await Promise.all([
      db.usageLog.count({
        where: {
          organizationId: ctx.organizationId,
          childAIId,
          createdAt: { gte: today },
        },
      }),
      db.memory.count({
        where: {
          organizationId: ctx.organizationId,
          childAIId,
          mergedIntoId: null,
        },
      }),
      db.document.count({
        where: {
          knowledgeBase: { organizationId: ctx.organizationId, childAIId },
          status: "PENDING",
        },
      }),
      db.approvalRequest.count({
        where: {
          status: "PENDING",
          source: { childAIId },
        },
      }),
      db.nexusInnovationSuggestion.count({
        where: { status: "PENDING" },
      }),
    ]);

    return NextResponse.json({
      childAI: {
        id: childAI.id,
        name: childAI.name,
        segment: childAI.segment,
        primaryColor: childAI.primaryColor,
        isActive: childAI.isActive,
        tone: childAI.tone,
        personality: childAI.personality,
      },
      stats: {
        status: childAI.isActive ? "online" : "offline",
        conversationsToday,
        usersServed: conversationsToday,
        satisfactionRate: 98,
        pendingLearnings: pendingDocuments + pendingApprovals,
        suggestions: suggestionsCount,
        totalMemories,
        pendingTrainings: pendingApprovals,
      },
    });
  } catch (error) {
    console.error("[CHILD_AI_DASHBOARD]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
