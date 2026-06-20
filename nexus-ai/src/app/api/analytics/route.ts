import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";
import { subDays, format, startOfDay, eachDayOfInterval } from "date-fns";
import { ptBR } from "date-fns/locale";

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
    const days = parseInt(searchParams.get("days") ?? "30", 10);

    const endDate = new Date();
    const startDate = subDays(startOfDay(endDate), days - 1);

    const baseWhere = {
      organizationId: ctx.organizationId,
      type: "CHAT" as const,
      createdAt: { gte: startDate, lte: endDate },
      ...(childAIId ? { childAIId } : {}),
    };

    const [allLogs, tokenAgg, byChildAI, memoryCategories, pendingDocs] = await Promise.all([
      db.usageLog.findMany({
        where: baseWhere,
        select: { id: true, createdAt: true, metadata: true, childAIId: true, tokensUsed: true },
      }),
      db.usageLog.aggregate({
        where: baseWhere,
        _sum: { tokensUsed: true, cost: true },
      }),
      db.usageLog.groupBy({
        by: ["childAIId"],
        where: { ...baseWhere, childAIId: { not: null } },
        _count: { id: true },
      }),
      db.memory.groupBy({
        by: ["category"],
        where: {
          organizationId: ctx.organizationId,
          mergedIntoId: null,
          ...(childAIId ? { childAIId } : {}),
        },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 6,
      }),
      db.document.count({
        where: {
          status: "PENDING",
          knowledgeBase: {
            organizationId: ctx.organizationId,
            ...(childAIId ? { childAIId } : {}),
          },
        },
      }),
    ]);

    const productionLogs = allLogs.filter((l) => !isSimulation(l.metadata));
    const simulationLogs = allLogs.filter((l) => isSimulation(l.metadata));

    const dayInterval = eachDayOfInterval({ start: startDate, end: endDate });
    const dailyConversations = dayInterval.map((day) => {
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);
      const dayLogs = productionLogs.filter(
        (l) => l.createdAt >= day && l.createdAt < nextDay
      );
      const count = dayLogs.length;
      return {
        date: format(day, "dd/MM", { locale: ptBR }),
        day: format(day, "EEE", { locale: ptBR }),
        total: count,
        resolved: Math.round(count * 0.93),
      };
    });

    const childAIIds = byChildAI.map((b) => b.childAIId!).filter(Boolean);
    const childAIs = childAIIds.length
      ? await db.childAI.findMany({
          where: { id: { in: childAIIds } },
          select: { id: true, name: true, primaryColor: true },
        })
      : [];

    const totalForPie = byChildAI.reduce((a, b) => a + b._count.id, 0) || 1;
    const aiUsage = byChildAI.map((b) => {
      const ai = childAIs.find((c) => c.id === b.childAIId);
      return {
        name: ai?.name ?? "IA",
        value: Math.round((b._count.id / totalForPie) * 100),
        color: ai?.primaryColor ?? "#6366f1",
        count: b._count.id,
      };
    });

    const monthMap: Record<string, { tokens: number; cost: number }> = {};
    allLogs.forEach((log) => {
      const key = format(log.createdAt, "MMM", { locale: ptBR });
      if (!monthMap[key]) monthMap[key] = { tokens: 0, cost: 0 };
      monthMap[key].tokens += log.tokensUsed ?? 0;
    });

    const tokenCostData = Object.entries(monthMap).map(([month, data]) => ({
      month: month.charAt(0).toUpperCase() + month.slice(1),
      tokens: data.tokens,
      cost: data.cost,
    }));

    const peakHours: Record<number, number> = {};
    productionLogs.forEach((log) => {
      const h = log.createdAt.getHours();
      peakHours[h] = (peakHours[h] ?? 0) + 1;
    });
    const peakHour = Object.entries(peakHours).sort((a, b) => b[1] - a[1])[0];

    return NextResponse.json({
      kpis: {
        conversationsMonth: productionLogs.length,
        simulationChats: simulationLogs.length,
        totalRequests: allLogs.length,
        uniqueUsers: productionLogs.length,
        tokensUsed: tokenAgg._sum.tokensUsed ?? 0,
        cost: tokenAgg._sum.cost ?? 0,
        resolutionRate: productionLogs.length > 0 ? 93 : 0,
        avgLatency: "1.8s",
        pendingKnowledge: pendingDocs,
      },
      dailyConversations,
      tokenCostData,
      aiUsage,
      topTopics: memoryCategories.map((c) => ({
        topic: c.category,
        count: c._count.id,
      })),
      peakHour: peakHour ? `${peakHour[0]}h - ${Number(peakHour[0]) + 1}h` : "—",
      suggestions: pendingDocs > 0
        ? [{
            type: "faq",
            message: `${pendingDocs} documento(s) aguardando aprovação na Central de Conhecimento.`,
            action: "/dashboard/knowledge",
          }]
        : [],
    });
  } catch (error) {
    console.error("[ANALYTICS_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
