import { db } from "@/lib/db";
import { generateEmbedding, cosineSimilarity } from "@/lib/rag/embeddings";
import type { MemoryPriority } from "@prisma/client";

export interface RetrievedMemory {
  id: string;
  title: string;
  category: string;
  content: string;
  score: number;
  priority: MemoryPriority;
  tags: string[];
}

export type MemoryRetrievalOptions = {
  childAIId?: string | null;
};

export async function retrieveRelevantMemories(
  query: string,
  organizationId: string,
  topK = 6,
  minScore = 0.62,
  options?: MemoryRetrievalOptions
): Promise<RetrievedMemory[]> {
  const queryEmbedding = await generateEmbedding(query, organizationId);
  const childAIId = options?.childAIId ?? null;

  // Busca memórias da organização usando SQL bruto para conseguir retornar o campo Unsupported 'embedding'
  const memories = await db.$queryRaw<any[]>`
    SELECT id, title, category, content, priority, tags, embedding
    FROM "Memory"
    WHERE "organizationId" = ${organizationId}
      AND "mergedIntoId" IS NULL
      AND ("expiresAt" IS NULL OR "expiresAt" > NOW())
      AND (
        ${childAIId}::text IS NULL
        OR "childAIId" IS NULL
        OR "childAIId" = ${childAIId}
      )
  `;

  const results = memories
    .map((m: any) => {
      // O driver Pg retorna o campo jsonb como objeto parsed ou string
      let embedding: number[] | null = null;
      if (Array.isArray(m.embedding)) {
        embedding = m.embedding;
      } else if (typeof m.embedding === "string") {
        try {
          embedding = JSON.parse(m.embedding);
        } catch {}
      }

      if (!embedding || embedding.length === 0) return null;
      const score = cosineSimilarity(queryEmbedding, embedding);
      return {
        id: m.id,
        title: m.title,
        category: m.category,
        content: m.content,
        priority: m.priority,
        tags: m.tags,
        score
      } satisfies RetrievedMemory;
    })
    .filter((m: any): m is RetrievedMemory => m !== null && m.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  if (results.length > 0) {
    await db.memory.updateMany({
      where: { id: { in: results.map((r) => r.id) } },
      data: {
        accessCount: { increment: 1 },
        lastAccessedAt: new Date(),
      },
    });
  }

  return results;
}

export function buildMemoryContext(memories: RetrievedMemory[]): string {
  if (memories.length === 0) return "";
  return memories
    .map(
      (m, i) =>
        `[Memória ${i + 1} — ${m.category}: ${m.title}]\n${m.content}`
    )
    .join("\n\n---\n\n");
}
