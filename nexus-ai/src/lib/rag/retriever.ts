import { db } from "@/lib/db";
import { generateEmbedding, cosineSimilarity } from "./embeddings";

export interface RetrievedChunk {
  content: string;
  score: number;
  documentName: string;
  chunkIndex: number;
}

export async function retrieveRelevantChunks(
  query: string,
  knowledgeBaseIds: string[],
  topK = 5,
  minScore = 0.7,
  organizationId?: string
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await generateEmbedding(query, organizationId);

  const chunks = await db.documentChunk.findMany({
    where: {
      document: {
        knowledgeBaseId: { in: knowledgeBaseIds },
        status: "INDEXED",
      },
    },
    include: {
      document: { select: { name: true } },
    },
    take: 2000,
  });

  const scored = chunks
    .map((chunk: any) => {
      const embedding = chunk.embedding as number[] | null;
      if (!embedding || embedding.length === 0) return null;
      const score = cosineSimilarity(queryEmbedding, embedding);
      return {
        content: chunk.content,
        score,
        documentName: chunk.document.name,
        chunkIndex: chunk.chunkIndex,
      } satisfies RetrievedChunk;
    })
    .filter((c: any): c is RetrievedChunk => c !== null && c.score >= minScore)
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, topK);

  return scored;
}

export function buildContextFromChunks(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) return "";
  return chunks
    .map((chunk, i) => `[Fonte ${i + 1}: ${chunk.documentName}]\n${chunk.content}`)
    .join("\n\n---\n\n");
}

export function buildRAGSystemPrompt(basePrompt: string, context: string): string {
  if (!context) return basePrompt;
  return `${basePrompt}

## Base de Conhecimento
Use as informações abaixo para responder com precisão. Se a pergunta não puder ser respondida com elas, diga claramente.

${context}

## Instruções
- Baseie suas respostas nas fontes fornecidas
- Cite a fonte quando relevante
- Seja preciso e objetivo`;
}
