import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { extractText } from "@/lib/rag/extractor";
import { chunkText } from "@/lib/rag/chunker";
import { generateEmbeddingsBatch } from "@/lib/rag/embeddings";
import { ProtectedKnowledgeError, assertDocumentWritable, buildCompanyDocumentMetadata } from "@/lib/knowledge/protection";

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "knowledge:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { documentId, action } = await req.json();

    if (action === "review") {
      const document = await db.document.findFirst({
        where: {
          id: documentId,
          knowledgeBase: { organizationId: ctx.organizationId },
        },
      });
      if (!document) return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });

      return NextResponse.json({
        id: document.id,
        name: document.name,
        status: document.status,
        content: document.content?.slice(0, 5000) ?? null,
        contentPreview: document.content
          ? document.content.slice(0, 800) + (document.content.length > 800 ? "..." : "")
          : "O conteúdo será extraído durante o processamento. Aprove para iniciar a análise.",
        type: document.type,
        size: document.size,
        metadata: document.metadata,
        isProtected: document.metadata ? (document.metadata as Record<string, unknown>).isInherited === true : false,
        validation: (document.metadata as Record<string, unknown> | null)?.knowledgeCenter ?? null,
      });
    }

    if (action === "reject") {
      const doc = await db.document.findFirst({
        where: { id: documentId, knowledgeBase: { organizationId: ctx.organizationId } },
      });
      if (!doc) return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });

      try {
        assertDocumentWritable(doc.metadata);
      } catch (e) {
        if (e instanceof ProtectedKnowledgeError) {
          return NextResponse.json({ error: e.message }, { status: 403 });
        }
        throw e;
      }

      await db.document.update({
        where: { id: documentId },
        data: { status: "REJECTED" },
      });

      await logAdminWriteAction(ctx, {
        action: "KNOWLEDGE_APPROVE",
        description: `Documento "${doc.name}" rejeitado`,
        ipAddress: getClientIp(req),
        metadata: { documentId, action: "reject" },
      });

      return NextResponse.json({ success: true, status: "REJECTED" });
    }

    // Approve: start indexing
    const document = await db.document.findFirst({
      where: { id: documentId, knowledgeBase: { organizationId: ctx.organizationId } },
    });
    if (!document) return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });

    try {
      assertDocumentWritable(document.metadata);
    } catch (e) {
      if (e instanceof ProtectedKnowledgeError) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const validation = (document.metadata as Record<string, unknown> | null)?.knowledgeCenter as
      | { recommendation?: string }
      | undefined;
    if (validation?.recommendation === "REJECT") {
      return NextResponse.json(
        { error: "Documento rejeitado pela IA Mãe no Centro de Conhecimento." },
        { status: 422 }
      );
    }

    await db.document.update({
      where: { id: documentId },
      data: {
        status: "PROCESSING",
        approvedAt: new Date(),
        approvedById: ctx.userId,
      },
    });

    // Async indexing
    indexDocument(documentId, document.content ?? "", ctx.organizationId).catch(console.error);

    await logAdminWriteAction(ctx, {
      action: "KNOWLEDGE_APPROVE",
      description: `Documento "${document.name}" aprovado para indexação`,
      ipAddress: getClientIp(req),
      metadata: { documentId, action: "approve" },
    });

    return NextResponse.json({ success: true, status: "PROCESSING" });
  } catch (error) {
    console.error("[APPROVE]", error);
    return NextResponse.json({ error: "Erro ao aprovar documento." }, { status: 500 });
  }
}

async function indexDocument(documentId: string, content: string, organizationId: string) {
  try {
    const chunks = chunkText(content, documentId);
    if (chunks.length === 0) return;

    const embeddings = await generateEmbeddingsBatch(
      chunks.map((c) => c.content),
      organizationId
    );

    await db.documentChunk.createMany({
      data: chunks.map((chunk, i) => ({
        documentId,
        content: chunk.content,
        embedding: embeddings[i] as any,
        chunkIndex: chunk.index,
        metadata: chunk.metadata as any,
      })),
    });

    await db.document.update({
      where: { id: documentId },
      data: {
        status: "INDEXED",
        metadata: buildCompanyDocumentMetadata({ chunks: chunks.length }),
      },
    });
  } catch (e) {
    await db.document.update({
      where: { id: documentId },
      data: { status: "REJECTED" },
    });
    throw e;
  }
}
