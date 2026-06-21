import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { db } from "@/lib/db";
import {
  assertDocumentWritable,
  isProtectedDocument,
  ProtectedKnowledgeError,
} from "@/lib/knowledge/protection";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { getDbForOrganization } = await import("@/lib/db/tenant-db");
    const tenantDb = await getDbForOrganization(ctx.organizationId);

    const { id } = await params;
    const document = await tenantDb.document.findFirst({
      where: {
        id,
        knowledgeBase: { organizationId: ctx.organizationId },
      },
      include: {
        knowledgeBase: { select: { name: true, childAI: { select: { name: true } } } },
        _count: { select: { chunks: true } },
      },
    });

    if (!document) {
      return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });
    }

    return NextResponse.json({
      id: document.id,
      name: document.name,
      type: document.type,
      size: document.size,
      status: document.status,
      content: document.content?.slice(0, 5000) ?? null,
      contentPreview: document.content
        ? document.content.slice(0, 500) + (document.content.length > 500 ? "..." : "")
        : "Conteúdo será extraído após processamento.",
      chunks: document._count.chunks,
      knowledgeBase: document.knowledgeBase.name,
      childAI: document.knowledgeBase.childAI?.name ?? null,
      createdAt: document.createdAt,
      metadata: document.metadata,
      isProtected: isProtectedDocument(document.metadata),
    });
  } catch (error) {
    console.error("[KNOWLEDGE_DOC_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { getDbForOrganization } = await import("@/lib/db/tenant-db");
    const tenantDb = await getDbForOrganization(ctx.organizationId);

    try {
      requireOrgWrite(ctx, "knowledge:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { id } = await params;
    const document = await tenantDb.document.findFirst({
      where: {
        id,
        knowledgeBase: { organizationId: ctx.organizationId },
      },
    });

    if (!document) {
      return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });
    }

    try {
      assertDocumentWritable(document.metadata);
    } catch (e) {
      if (e instanceof ProtectedKnowledgeError) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    await tenantDb.document.delete({ where: { id: document.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[KNOWLEDGE_DOC_DELETE]", error);
    return NextResponse.json({ error: "Erro ao excluir documento." }, { status: 500 });
  }
}
