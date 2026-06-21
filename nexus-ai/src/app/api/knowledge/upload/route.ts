import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { extractText } from "@/lib/rag/extractor";
import { chunkText } from "@/lib/rag/chunker";
import { generateEmbeddingsBatch } from "@/lib/rag/embeddings";
import { buildCompanyDocumentMetadata } from "@/lib/knowledge/protection";
import { runKnowledgeCenterPipeline } from "@/lib/knowledge/validation-pipeline";
import { KNOWLEDGE_LAYER } from "@/lib/knowledge/layers";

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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const knowledgeBaseId = formData.get("knowledgeBaseId") as string;
    const autoApprove = formData.get("autoApprove") === "true";

    const childAIId = formData.get("childAIId") as string | null;

    if (!file || !knowledgeBaseId) {
      return NextResponse.json({ error: "Arquivo e knowledgeBaseId são obrigatórios." }, { status: 400 });
    }

    const { getDbForOrganization } = await import("@/lib/db/tenant-db");
    const tenantDb = await getDbForOrganization(ctx.organizationId);

    const kb = await tenantDb.knowledgeBase.findFirst({
      where: { id: knowledgeBaseId, organizationId: ctx.organizationId },
    });
    if (!kb) {
      return NextResponse.json({ error: "Base de conhecimento não encontrada." }, { status: 404 });
    }

    // Validate file size (10 MB limit)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Arquivo muito grande. Máximo: 10MB." }, { status: 400 });
    }

    // Validate file extension strictly
    const allowedExtensions = ["pdf", "docx", "xlsx", "txt", "csv", "png", "jpg", "jpeg", "webp", "gif"];
    const fileExt = file.name.split(".").pop()?.toLowerCase();
    if (!fileExt || !allowedExtensions.includes(fileExt)) {
      return NextResponse.json({ error: "Tipo de arquivo não permitido." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type;
    const filename = file.name;

    // Determine document type
    const typeMap: Record<string, string> = {
      "application/pdf": "PDF",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "WORD",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "EXCEL",
      "text/plain": "TXT",
      "text/csv": "CSV",
      "image/png": "IMAGE",
      "image/jpeg": "IMAGE",
      "image/webp": "IMAGE",
      "image/gif": "IMAGE",
    };
    const docType = (typeMap[mimeType] ?? "TXT") as any;

    let segment: string | undefined;
    if (childAIId) {
      const childAI = await tenantDb.childAI.findFirst({
        where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
        select: { segment: true },
      });
      segment = childAI?.segment;
    }

    // Create document record
    const document = await tenantDb.document.create({
      data: {
        knowledgeBaseId,
        name: filename,
        type: docType,
        size: file.size,
        status: autoApprove ? "PROCESSING" : "PENDING",
        version: 1,
        metadata: buildCompanyDocumentMetadata({ uploadedBy: ctx.userId }),
      },
    });

    if (autoApprove) {
      processDocument(document.id, buffer, mimeType, filename, ctx.organizationId, tenantDb).catch((e) =>
        console.error("Background processing error:", e)
      );
    } else {
      extractValidateAndStore(document.id, buffer, mimeType, filename, segment, tenantDb).catch((e) =>
        console.error("Background extraction error:", e)
      );
    }

    await logAdminWriteAction(ctx, {
      action: "KNOWLEDGE_UPLOAD",
      description: `Documento "${filename}" enviado para a base de conhecimento`,
      ipAddress: getClientIp(req),
      metadata: { documentId: document.id, knowledgeBaseId, autoApprove },
    });

    return NextResponse.json({
      id: document.id,
      name: filename,
      status: document.status,
      message: autoApprove
        ? "Documento enviado e em processamento."
        : "Documento enviado. Aguardando aprovação do administrador.",
    });
  } catch (error) {
    console.error("[UPLOAD]", error);
    return NextResponse.json({ error: "Erro ao processar upload." }, { status: 500 });
  }
}

async function extractValidateAndStore(
  documentId: string,
  buffer: Buffer,
  mimeType: string,
  filename: string,
  segment: string | undefined,
  tenantDb: any
) {
  try {
    const text = await extractText(buffer, mimeType, filename);
    if (!text || text.trim().length < 10) {
      await tenantDb.document.update({
        where: { id: documentId },
        data: { metadata: { error: "Conteúdo muito curto ou ilegível.", knowledgeLayer: KNOWLEDGE_LAYER.COMPANY } },
      });
      return;
    }

    const validation = await runKnowledgeCenterPipeline(text, filename, segment);

    await tenantDb.document.update({
      where: { id: documentId },
      data: {
        content: text.slice(0, 50000),
        status: validation.recommendation === "REJECT" ? "REJECTED" : "PENDING",
        metadata: buildCompanyDocumentMetadata({
          knowledgeCenter: validation,
          validatedAt: new Date().toISOString(),
        }),
      },
    });
  } catch (e) {
    console.error("[EXTRACT_VALIDATE]", e);
  }
}

async function processDocument(
  documentId: string,
  buffer: Buffer,
  mimeType: string,
  filename: string,
  organizationId: string,
  tenantDb: any
) {
  try {
    await tenantDb.document.update({
      where: { id: documentId },
      data: { status: "PROCESSING" },
    });

    // 1. Extract text
    const text = await extractText(buffer, mimeType, filename);
    if (!text || text.trim().length < 50) {
      await tenantDb.document.update({
        where: { id: documentId },
        data: { status: "REJECTED", metadata: { error: "Conteúdo muito curto ou ilegível." } },
      });
      return;
    }

    await tenantDb.document.update({
      where: { id: documentId },
      data: { content: text.slice(0, 50000) },
    });

    // 2. Chunk text
    const chunks = chunkText(text, filename);
    if (chunks.length === 0) {
      await tenantDb.document.update({
        where: { id: documentId },
        data: { status: "REJECTED" },
      });
      return;
    }

    // 3. Generate embeddings in batch
    const embeddings = await generateEmbeddingsBatch(
      chunks.map((c) => c.content),
      organizationId
    );

    // 4. Save chunks to DB
    await tenantDb.documentChunk.createMany({
      data: chunks.map((chunk, i) => ({
        documentId,
        content: chunk.content,
        embedding: embeddings[i] as any,
        chunkIndex: chunk.index,
        metadata: chunk.metadata as any,
      })),
    });

    // 5. Mark as indexed
    await tenantDb.document.update({
      where: { id: documentId },
      data: {
        status: "INDEXED",
        approvedAt: new Date(),
        metadata: buildCompanyDocumentMetadata({ chunks: chunks.length, model: "text-embedding-3-small" }),
      },
    });

    console.log(`[RAG] Document ${documentId} indexed with ${chunks.length} chunks`);
  } catch (error) {
    console.error("[PROCESS_DOCUMENT]", error);
    await tenantDb.document.update({
      where: { id: documentId },
      data: { status: "REJECTED", metadata: { error: String(error) } },
    });
  }
}
