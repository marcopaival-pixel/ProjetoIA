import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";
import { requirePermission, PermissionError } from "@/lib/permissions";
import { subDays } from "date-fns";
import { getTrackForSegment, type UniversityProgress } from "@/lib/university/modules";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requirePermission(ctx.role, "security:read", ctx.adminAccess?.mode);
    } catch (e) {
      if (e instanceof PermissionError) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { searchParams } = new URL(req.url);
    const childAIId = searchParams.get("childAIId");
    const days = parseInt(searchParams.get("days") ?? "30", 10);
    const since = subDays(new Date(), days);

    const baseWhere = {
      organizationId: ctx.organizationId,
      createdAt: { gte: since },
      ...(childAIId ? { childAIId } : {}),
    };

    const [
      usageLogs,
      memories,
      documents,
      members,
      childAI,
    ] = await Promise.all([
      db.usageLog.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          type: true,
          createdAt: true,
          model: true,
          channel: true,
          metadata: true,
          childAIId: true,
          tokensUsed: true,
        },
      }),
      db.memory.findMany({
        where: {
          organizationId: ctx.organizationId,
          createdAt: { gte: since },
          ...(childAIId ? { childAIId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: { id: true, title: true, category: true, source: true, createdAt: true, updatedAt: true },
      }),
      db.document.findMany({
        where: {
          knowledgeBase: {
            organizationId: ctx.organizationId,
            ...(childAIId ? { childAIId } : {}),
          },
          updatedAt: { gte: since },
        },
        orderBy: { updatedAt: "desc" },
        take: 20,
        select: { id: true, name: true, status: true, approvedAt: true, createdAt: true, updatedAt: true },
      }),
      db.organizationMember.findMany({
        where: { organizationId: ctx.organizationId },
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      childAIId
        ? db.childAI.findFirst({
            where: { id: childAIId, organizationId: ctx.organizationId },
            select: { id: true, name: true, config: true, segment: true },
          })
        : null,
    ]);

    const activeUserIds = new Set(
      usageLogs
        .filter((l) => l.type === "CHAT")
        .map(() => ctx.userId)
    );

    const auditTrail = [
      ...usageLogs.map((l) => ({
        id: l.id,
        type: "usage" as const,
        action: `Uso de ${l.type}`,
        detail: `${l.tokensUsed} tokens · ${l.model ?? "—"} · ${l.channel ?? "WEB"}`,
        timestamp: l.createdAt,
      })),
      ...memories.map((m) => ({
        id: m.id,
        type: "memory" as const,
        action: "Conhecimento adicionado",
        detail: `${m.title} (${m.category})`,
        timestamp: m.createdAt,
      })),
      ...documents
        .filter((d) => d.status === "INDEXED" || d.status === "REJECTED")
        .map((d) => ({
          id: d.id,
          type: "document" as const,
          action: d.status === "INDEXED" ? "Documento aprovado" : "Documento rejeitado",
          detail: d.name,
          timestamp: d.approvedAt ?? d.updatedAt,
        })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 40);

    let trainingsCompleted = 0;
    if (childAI) {
      const track = getTrackForSegment(childAI.segment);
      const config = (childAI.config as Record<string, unknown>) ?? {};
      const progress = config.university as UniversityProgress | undefined;
      if (progress) {
        trainingsCompleted = progress.modules.filter((m) => m.completed).length;
      }
    }

    return NextResponse.json({
      summary: {
        totalLogs: usageLogs.length,
        knowledgeChanges: memories.length,
        documentsProcessed: documents.length,
        activeMembers: members.length,
        trainingsCompleted,
      },
      auditTrail,
      activeUsers: members.map((m) => ({
        id: m.userId,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        isActive: activeUserIds.has(m.userId) || m.userId === ctx.userId,
        joinedAt: m.createdAt,
      })),
      knowledgeChanges: memories,
      documentChanges: documents.map((d) => ({
        id: d.id,
        name: d.name,
        status: d.status,
        date: d.approvedAt ?? d.updatedAt,
      })),
    });
  } catch (error) {
    console.error("[SECURITY_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
