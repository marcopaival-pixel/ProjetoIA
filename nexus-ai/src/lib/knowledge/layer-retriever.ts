import { db } from "@/lib/db";
import { generateEmbedding, cosineSimilarity } from "@/lib/rag/embeddings";
import type { RetrievedChunk } from "@/lib/rag/retriever";
import { KNOWLEDGE_LAYER } from "./layers";

function scoreChunks(
  chunks: Array<{
    content: string;
    chunkIndex: number;
    embedding?: unknown;
    document: { name: string };
  }>,
  queryEmbedding: number[],
  minScore: number,
  topK: number
): RetrievedChunk[] {
  return chunks
    .map((chunk) => {
      const embedding = chunk.embedding as number[] | null | undefined;
      if (!embedding || embedding.length === 0) return null;
      const score = cosineSimilarity(queryEmbedding, embedding);
      return {
        content: chunk.content,
        score,
        documentName: chunk.document.name,
        chunkIndex: chunk.chunkIndex,
      } satisfies RetrievedChunk;
    })
    .filter((c): c is RetrievedChunk => c !== null && c.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function retrieveProtectedBaseChunks(
  query: string,
  knowledgeBaseIds: string[],
  organizationId: string,
  topK = 4,
  minScore = 0.62
): Promise<RetrievedChunk[]> {
  if (!query.trim() || knowledgeBaseIds.length === 0) return [];

  const queryEmbedding = await generateEmbedding(query, organizationId);

  const chunks = await db.documentChunk.findMany({
    where: {
      document: {
        knowledgeBaseId: { in: knowledgeBaseIds },
        status: "INDEXED",
        OR: [
          { metadata: { path: ["isInherited"], equals: true } },
          { metadata: { path: ["knowledgeLayer"], equals: KNOWLEDGE_LAYER.BASE } },
        ],
      },
    },
    include: {
      document: { select: { name: true } },
    },
    take: 2000,
  });

  return scoreChunks(chunks as Parameters<typeof scoreChunks>[0], queryEmbedding, minScore, topK);
}

export async function retrieveCompanyKnowledgeChunks(
  query: string,
  orgKnowledgeBaseId: string,
  childKnowledgeBaseIds: string[],
  organizationId: string,
  topK = 5,
  minScore = 0.65
): Promise<RetrievedChunk[]> {
  const kbIds = [...new Set([orgKnowledgeBaseId, ...childKnowledgeBaseIds])];
  if (!query.trim() || kbIds.length === 0) return [];

  const queryEmbedding = await generateEmbedding(query, organizationId);

  const chunks = await db.documentChunk.findMany({
    where: {
      document: {
        knowledgeBaseId: { in: kbIds },
        status: "INDEXED",
        NOT: {
          OR: [
            { metadata: { path: ["isInherited"], equals: true } },
            { metadata: { path: ["knowledgeLayer"], equals: KNOWLEDGE_LAYER.BASE } },
          ],
        },
      },
    },
    include: {
      document: { select: { name: true } },
    },
    take: 2000,
  });

  return scoreChunks(chunks as Parameters<typeof scoreChunks>[0], queryEmbedding, minScore, topK);
}
