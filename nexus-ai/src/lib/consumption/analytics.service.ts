import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { format, startOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

function buildDateFilter(startDate?: Date, endDate?: Date): Prisma.UsageLogWhereInput {
  if (!startDate && !endDate) return {};
  return {
    createdAt: {
      ...(startDate ? { gte: startDate } : {}),
      ...(endDate ? { lte: endDate } : {}),
    },
  };
}
export class AnalyticsService {
  static async getOverview(organizationId?: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.UsageLogWhereInput = {};
    if (organizationId) where.organizationId = organizationId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const aggregations = await db.usageLog.aggregate({
      where,
      _sum: {
        tokensUsed: true,
        cost: true,
        revenue: true,
        profit: true,
      },
      _count: {
        id: true,
      }
    });

    // Count distinct conversations
    const conversationsCount = await db.usageLog.groupBy({
      by: ['conversationId'],
      where: {
        ...where,
        conversationId: { not: null }
      }
    });

    // Count distinct chatbots
    const chatbotsCount = await db.usageLog.groupBy({
      by: ['childAIId'],
      where: {
        ...where,
        childAIId: { not: null }
      }
    });

    return {
      totalTokens: aggregations._sum.tokensUsed || 0,
      totalCost: aggregations._sum.cost || 0,
      totalRevenue: aggregations._sum.revenue || 0,
      totalProfit: aggregations._sum.profit || 0,
      totalRequests: aggregations._count.id || 0,
      totalConversations: conversationsCount.length,
      totalChatbots: chatbotsCount.length
    };
  }

  static async getByClient(startDate?: Date, endDate?: Date) {
    const where: Prisma.UsageLogWhereInput = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const usageByOrg = await db.usageLog.groupBy({
      by: ['organizationId'],
      where,
      _sum: {
        tokensUsed: true,
        cost: true,
        revenue: true,
        profit: true
      }
    });

    const orgs = await db.organization.findMany({
      where: { id: { in: usageByOrg.map(u => u.organizationId) } },
      select: { id: true, name: true, plan: true, aiCreditsBalance: true }
    });

    return usageByOrg.map(u => ({
      organization: orgs.find(o => o.id === u.organizationId),
      tokensUsed: u._sum.tokensUsed || 0,
      cost: u._sum.cost || 0,
      revenue: u._sum.revenue || 0,
      profit: u._sum.profit || 0
    }));
  }

  static async getByChatbot(organizationId?: string, startDate?: Date, endDate?: Date) {
     const where: Prisma.UsageLogWhereInput = {};
    if (organizationId) where.organizationId = organizationId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }
    
    const usageByBot = await db.usageLog.groupBy({
      by: ['childAIId', 'model'],
      where: {
        ...where,
        childAIId: { not: null }
      },
      _sum: {
        tokensUsed: true,
        cost: true,
        revenue: true
      },
      _count: {
        id: true
      }
    });

    const bots = await db.childAI.findMany({
      where: { id: { in: usageByBot.map(u => u.childAIId!).filter(Boolean) } },
      select: { id: true, name: true, organization: { select: { name: true } } }
    });

    return usageByBot.map(u => ({
      chatbot: bots.find(b => b.id === u.childAIId),
      model: u.model,
      tokensUsed: u._sum.tokensUsed || 0,
      cost: u._sum.cost || 0,
      revenue: u._sum.revenue || 0,
      messages: u._count.id || 0
    }));
  }

  static async getByChannel(organizationId?: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.UsageLogWhereInput = {};
    if (organizationId) where.organizationId = organizationId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const usageByChannel = await db.usageLog.groupBy({
      by: ['channel'],
      where: {
        ...where,
        channel: { not: null }
      },
      _sum: {
        tokensUsed: true,
        cost: true,
        revenue: true,
        profit: true
      }
    });

    return usageByChannel.map(u => ({
      channel: u.channel || "UNKNOWN",
      tokensUsed: u._sum.tokensUsed || 0,
      cost: u._sum.cost || 0,
      revenue: u._sum.revenue || 0,
      profit: u._sum.profit || 0
    }));
  }

  static async getByModel(organizationId?: string, startDate?: Date, endDate?: Date) {
     const where: Prisma.UsageLogWhereInput = {};
    if (organizationId) where.organizationId = organizationId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const usageByModel = await db.usageLog.groupBy({
      by: ['model'],
      where: {
        ...where,
        model: { not: null }
      },
      _sum: {
        inputTokens: true,
        outputTokens: true,
        tokensUsed: true,
        cost: true,
        revenue: true
      },
      _count: {
        id: true
      }
    });

    return usageByModel.map(u => ({
      model: u.model,
      inputTokens: u._sum.inputTokens || 0,
      outputTokens: u._sum.outputTokens || 0,
      totalTokens: u._sum.tokensUsed || 0,
      cost: u._sum.cost || 0,
      revenue: u._sum.revenue || 0,
      calls: u._count.id || 0
    }));
  }

  static async getBySegment(startDate?: Date, endDate?: Date) {
    const where: Prisma.UsageLogWhereInput = {
      childAIId: { not: null },
      ...buildDateFilter(startDate, endDate),
    };

    const usageByBot = await db.usageLog.groupBy({
      by: ["childAIId"],
      where,
      _sum: {
        tokensUsed: true,
        cost: true,
        revenue: true,
        profit: true,
      },
    });

    const bots = await db.childAI.findMany({
      where: { id: { in: usageByBot.map((u) => u.childAIId!).filter(Boolean) } },
      select: { id: true, segment: true },
    });

    const segmentMap = new Map<
      string,
      { name: string; lucro: number; custo: number; tokensUsed: number }
    >();

    for (const row of usageByBot) {
      const bot = bots.find((b) => b.id === row.childAIId);
      const name = bot?.segment?.trim() || "Outros";
      const current = segmentMap.get(name) ?? { name, lucro: 0, custo: 0, tokensUsed: 0 };
      current.lucro += row._sum.revenue || row._sum.profit || 0;
      current.custo += row._sum.cost || 0;
      current.tokensUsed += row._sum.tokensUsed || 0;
      segmentMap.set(name, current);
    }

    return [...segmentMap.values()].sort((a, b) => b.lucro - a.lucro);
  }

  static async getChurnRisk() {
    const now = new Date();
    const last7Start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const prev7Start = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const [recent, previous] = await Promise.all([
      db.usageLog.groupBy({
        by: ["organizationId"],
        where: { createdAt: { gte: last7Start } },
        _sum: { tokensUsed: true },
      }),
      db.usageLog.groupBy({
        by: ["organizationId"],
        where: { createdAt: { gte: prev7Start, lt: last7Start } },
        _sum: { tokensUsed: true },
      }),
    ]);

    const prevMap = new Map(previous.map((p) => [p.organizationId, p._sum.tokensUsed || 0]));
    const atRisk = recent
      .map((r) => {
        const recentTokens = r._sum.tokensUsed || 0;
        const previousTokens = prevMap.get(r.organizationId) || 0;
        if (previousTokens < 50) return null;
        const dropPercent = Math.round((1 - recentTokens / previousTokens) * 100);
        if (dropPercent < 40) return null;
        return {
          organizationId: r.organizationId,
          recentTokens,
          previousTokens,
          dropPercent,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.dropPercent - a.dropPercent)
      .slice(0, 8);

    const orgs = await db.organization.findMany({
      where: { id: { in: atRisk.map((r) => r.organizationId) } },
      select: { id: true, name: true, plan: true },
    });

    return atRisk.map((r) => ({
      ...r,
      organization: orgs.find((o) => o.id === r.organizationId) ?? null,
    }));
  }

  static async getMonthlyTrend(months = 6) {
    const start = startOfMonth(subMonths(new Date(), months - 1));
    const logs = await db.usageLog.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true, revenue: true, cost: true, tokensUsed: true },
    });

    const monthMap = new Map<string, { month: string; atual: number; custo: number; tokens: number }>();

    for (const log of logs) {
      const key = format(log.createdAt, "yyyy-MM");
      const label = format(log.createdAt, "MMM", { locale: ptBR });
      const entry = monthMap.get(key) ?? {
        month: label.charAt(0).toUpperCase() + label.slice(1),
        atual: 0,
        custo: 0,
        tokens: 0,
      };
      entry.atual += log.revenue || 0;
      entry.custo += log.cost || 0;
      entry.tokens += log.tokensUsed || 0;
      monthMap.set(key, entry);
    }

    const sorted = [...monthMap.entries()].sort(([a], [b]) => a.localeCompare(b));
    return sorted.map(([, value], index, arr) => ({
      ...value,
      projetado: Math.round(value.atual * (1 + (index + 1) / Math.max(arr.length, 1) / 10)),
    }));
  }
}
