import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, ensureChildAIKnowledgeBase, ensureOrgKnowledgeBase } from "@/lib/org";
import { db } from "@/lib/db";
import { resolveDocumentLayer } from "@/lib/knowledge/layer-ui";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { getDbForOrganization } = await import("@/lib/db/tenant-db");
    const tenantDb = await getDbForOrganization(ctx.organizationId);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const childAIId = searchParams.get("childAIId");

    let childKnowledgeBaseId: string | null = null;

    if (childAIId) {
      const childAI = await tenantDb.childAI.findFirst({
        where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
      });
      if (!childAI) {
        return NextResponse.json({ error: "IA Filha não encontrada." }, { status: 404 });
      }
      const kb = await ensureChildAIKnowledgeBase(ctx.organizationId, childAIId, childAI.name);
      childKnowledgeBaseId = kb.id;
    }

    const orgKb = await ensureOrgKnowledgeBase(ctx.organizationId);

    const knowledgeBases = await tenantDb.knowledgeBase.findMany({
      where: {
        organizationId: ctx.organizationId,
        ...(childAIId ? { childAIId } : {}),
      },
      include: {
        childAI: { select: { id: true, name: true, isProject: true } },
        _count: { select: { documents: true } },
      },
    });

    const documents = await tenantDb.document.findMany({
      where: {
        knowledgeBase: {
          organizationId: ctx.organizationId,
          ...(childAIId ? { childAIId } : {}),
        },
        ...(status ? { status: status as any } : {}),
      },
      include: {
        knowledgeBase: {
          select: { id: true, name: true, category: true, childAI: { select: { name: true } } },
        },
        _count: { select: { chunks: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({
      orgKnowledgeBaseId: orgKb.id,
      childKnowledgeBaseId,
      knowledgeBases,
      documents: documents.map((d: any) => {
        const meta = (d.metadata as Record<string, unknown> | null) ?? {};
        const knowledgeCenter = meta.knowledgeCenter as
          | { recommendation?: string; summary?: string; score?: number; motherAnalysis?: string }
          | undefined;
        const layer = resolveDocumentLayer({
          metadata: d.metadata,
          category: d.knowledgeBase.category,
        });

        return {
          id: d.id,
          name: d.name,
          type: d.type,
          size: d.size,
          status: d.status,
          category: d.knowledgeBase.category ?? "Geral",
          project: d.knowledgeBase.childAI?.name ?? "IA Filha",
          knowledgeBaseId: d.knowledgeBaseId,
          chunks: d._count.chunks,
          createdAt: d.createdAt,
          metadata: d.metadata,
          isProtected: layer.isProtected,
          knowledgeLayer: layer.layer,
          knowledgeLayerLabel: layer.shortLabel,
          validation: knowledgeCenter
            ? {
                recommendation: knowledgeCenter.recommendation,
                summary: knowledgeCenter.summary,
                score: knowledgeCenter.score,
                motherAnalysis: knowledgeCenter.motherAnalysis,
              }
            : null,
        };
      }),
      pendingCount: documents.filter((d: any) => d.status === "PENDING").length,
    });
  } catch (error) {
    console.error("[GET /api/knowledge]", error);
    return NextResponse.json({ error: "Erro ao listar conhecimento." }, { status: 500 });
  }
}
