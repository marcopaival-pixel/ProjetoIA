import { NextResponse } from "next/server";
import { getOrgContext, ensureOrgKnowledgeBase } from "@/lib/org";
import { db } from "@/lib/db";
import { MEMORY_CATEGORIES } from "@/lib/memory/categories";

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const orgKb = await ensureOrgKnowledgeBase(ctx.organizationId);

    const [
      totalMemories,
      totalDocuments,
      recentMemories,
      topMemories,
      categoryGroups,
      recentLearnings,
    ] = await Promise.all([
      db.memory.count({
        where: {
          organizationId: ctx.organizationId,
          mergedIntoId: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      }),
      db.document.count({
        where: { knowledgeBase: { organizationId: ctx.organizationId } },
      }),
      db.memory.findMany({
        where: {
          organizationId: ctx.organizationId,
          mergedIntoId: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, title: true, category: true, source: true, createdAt: true },
      }),
      db.memory.findMany({
        where: {
          organizationId: ctx.organizationId,
          mergedIntoId: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { accessCount: "desc" },
        take: 5,
        select: { id: true, title: true, category: true, accessCount: true },
      }),
      db.memory.groupBy({
        by: ["category"],
        where: {
          organizationId: ctx.organizationId,
          mergedIntoId: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        _count: { id: true },
      }),
      db.memory.findMany({
        where: {
          organizationId: ctx.organizationId,
          source: { in: ["CONVERSATION", "SUPERVISED"] },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { id: true, title: true, category: true, source: true, createdAt: true },
      }),
    ]);

    const categories = categoryGroups
      .map((g: any) => ({ name: g.category, count: g._count.id }))
      .sort((a: any, b: any) => b.count - a.count);

    const indexedDocs = await db.document.count({
      where: {
        knowledgeBase: { organizationId: ctx.organizationId },
        status: "INDEXED",
      },
    });

    return NextResponse.json({
      stats: {
        totalMemories,
        totalDocuments,
        indexedDocuments: indexedDocs,
        totalCategories: categories.length,
        orgKnowledgeBaseId: orgKb.id,
      },
      categories,
      availableCategories: MEMORY_CATEGORIES,
      recentMemories,
      topMemories,
      recentLearnings,
    });
  } catch (error) {
    console.error("[GET /api/memory/dashboard]", error);
    return NextResponse.json({ error: "Erro ao carregar dashboard." }, { status: 500 });
  }
}
