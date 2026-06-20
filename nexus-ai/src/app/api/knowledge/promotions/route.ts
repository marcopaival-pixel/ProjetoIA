import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";
import { parseDocumentMetadata } from "@/lib/knowledge/protection";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const childAIId = searchParams.get("childAIId");

    if (childAIId) {
      const childAI = await db.childAI.findFirst({
        where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
      });
      if (!childAI) {
        return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
      }
    }

    const documents = await db.document.findMany({
      where: {
        knowledgeBase: {
          organizationId: ctx.organizationId,
          ...(childAIId ? { childAIId } : {}),
        },
      },
      include: {
        knowledgeBase: {
          select: {
            category: true,
            childAI: { select: { id: true, name: true } },
          },
        },
        _count: { select: { chunks: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const promotedDocs = documents.filter((doc) => {
      const meta = parseDocumentMetadata(doc.metadata);
      return typeof meta.promotedFromMemoryId === "string";
    });

    const promoterIds = [
      ...new Set(
        promotedDocs
          .map((doc) => parseDocumentMetadata(doc.metadata).promotedBy)
          .filter((id): id is string => typeof id === "string")
      ),
    ];

    const promoters =
      promoterIds.length > 0
        ? await db.user.findMany({
            where: { id: { in: promoterIds } },
            select: { id: true, name: true, email: true },
          })
        : [];

    const promoterMap = new Map(promoters.map((u) => [u.id, u]));

    const promotions = promotedDocs.map((doc) => {
      const meta = parseDocumentMetadata(doc.metadata);
      const knowledgeCenter = meta.knowledgeCenter as
        | { recommendation?: string; summary?: string; score?: number; motherAnalysis?: string }
        | undefined;
      const promoter = typeof meta.promotedBy === "string" ? promoterMap.get(meta.promotedBy) : null;

      return {
        documentId: doc.id,
        documentName: doc.name,
        status: doc.status,
        category: doc.knowledgeBase.category ?? "Geral",
        childAIId: doc.knowledgeBase.childAI?.id ?? null,
        childAIName: doc.knowledgeBase.childAI?.name ?? "IA Filha",
        chunks: doc._count.chunks,
        promotedFromMemoryId: meta.promotedFromMemoryId as string,
        promotedAt: (meta.promotedAt as string) ?? doc.createdAt.toISOString(),
        promotedBy: (meta.promotedBy as string) ?? null,
        promotedByName: promoter?.name ?? promoter?.email ?? null,
        validation: knowledgeCenter ?? null,
        createdAt: doc.createdAt.toISOString(),
      };
    });

    promotions.sort(
      (a, b) => new Date(b.promotedAt).getTime() - new Date(a.promotedAt).getTime()
    );

    return NextResponse.json({ promotions, total: promotions.length });
  } catch (error) {
    console.error("[KNOWLEDGE_PROMOTIONS_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar promoções." }, { status: 500 });
  }
}
