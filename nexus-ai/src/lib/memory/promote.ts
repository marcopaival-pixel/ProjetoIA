import { db } from "@/lib/db";
import { ensureChildAIKnowledgeBase, ensureOrgKnowledgeBase } from "@/lib/org";
import { chunkText } from "@/lib/rag/chunker";
import { generateEmbeddingsBatch } from "@/lib/rag/embeddings";
import { buildCompanyDocumentMetadata } from "@/lib/knowledge/protection";
import { runKnowledgeCenterPipeline } from "@/lib/knowledge/validation-pipeline";
import { parseMemoryMetadata } from "@/lib/memory/expiry-warnings";

export class MemoryPromotionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemoryPromotionError";
  }
}

export type MemoryPromotionResult = {
  documentId: string;
  documentName: string;
  status: "INDEXED" | "PENDING";
  knowledgeBaseId: string;
  validation: Awaited<ReturnType<typeof runKnowledgeCenterPipeline>>;
};

export async function promoteMemoryToCompanyKnowledge(
  memoryId: string,
  organizationId: string,
  userId: string
): Promise<MemoryPromotionResult> {
  const memory = await db.memory.findFirst({
    where: { id: memoryId, organizationId, mergedIntoId: null },
    include: { childAI: { select: { name: true, segment: true } } },
  });

  if (!memory) {
    throw new MemoryPromotionError("Memória não encontrada.");
  }

  const meta = parseMemoryMetadata(memory.metadata);
  if (meta.promotedToDocumentId) {
    throw new MemoryPromotionError("Esta memória já foi promovida para a Camada 2.");
  }

  const validation = await runKnowledgeCenterPipeline(
    memory.content,
    memory.title,
    memory.childAI?.segment
  );

  if (validation.recommendation === "REJECT") {
    throw new MemoryPromotionError(
      validation.motherAnalysis ||
        "A IA Mãe rejeitou a promoção deste conteúdo para conhecimento empresarial."
    );
  }

  let knowledgeBaseId: string;
  if (memory.childAIId && memory.childAI) {
    const kb = await ensureChildAIKnowledgeBase(
      organizationId,
      memory.childAIId,
      memory.childAI.name
    );
    knowledgeBaseId = kb.id;
  } else {
    const kb = await ensureOrgKnowledgeBase(organizationId);
    knowledgeBaseId = kb.id;
  }

  const documentName = `[Promovido] ${memory.title}`;
  const fullContent = [
    `# ${memory.title}`,
    "",
    memory.content,
    "",
    "---",
    `Promovido da Camada Operacional (Memória ${memory.id})`,
    `Categoria: ${memory.category}`,
    memory.tags.length > 0 ? `Tags: ${memory.tags.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const autoApprove = validation.recommendation === "APPROVE";
  const document = await db.document.create({
    data: {
      knowledgeBaseId,
      name: documentName,
      type: "TXT",
      content: fullContent.slice(0, 50000),
      status: autoApprove ? "PROCESSING" : "PENDING",
      approvedAt: autoApprove ? new Date() : null,
      approvedById: autoApprove ? userId : null,
      metadata: buildCompanyDocumentMetadata({
        promotedFromMemoryId: memory.id,
        promotedAt: new Date().toISOString(),
        promotedBy: userId,
        sourceLayer: "operacional",
        knowledgeCenter: validation,
        validatedAt: new Date().toISOString(),
      }),
    },
  });

  if (autoApprove) {
    const chunks = chunkText(fullContent, documentName);
    if (chunks.length > 0) {
      const embeddings = await generateEmbeddingsBatch(
        chunks.map((c) => c.content),
        organizationId
      );

      await db.documentChunk.createMany({
        data: chunks.map((chunk, index) => ({
          documentId: document.id,
          content: chunk.content,
          embedding: embeddings[index] as never,
          chunkIndex: chunk.index,
          metadata: chunk.metadata as never,
        })),
      });
    }

    await db.document.update({
      where: { id: document.id },
      data: {
        status: "INDEXED",
        metadata: buildCompanyDocumentMetadata({
          promotedFromMemoryId: memory.id,
          promotedAt: new Date().toISOString(),
          promotedBy: userId,
          sourceLayer: "operacional",
          knowledgeCenter: validation,
          validatedAt: new Date().toISOString(),
          chunks: chunks.length,
        }),
      },
    });
  }

  await db.memory.delete({ where: { id: memory.id } });

  return {
    documentId: document.id,
    documentName,
    status: autoApprove ? "INDEXED" : "PENDING",
    knowledgeBaseId,
    validation,
  };
}
