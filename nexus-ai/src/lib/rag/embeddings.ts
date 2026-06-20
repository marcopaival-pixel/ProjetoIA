import OpenAI from "openai";
import { resolveEmbeddingClient } from "@/lib/llm/provider";

const EMBEDDING_MODEL = "text-embedding-3-small";
const BATCH_SIZE = 100;

async function getOpenAIClient(organizationId?: string) {
  if (organizationId) {
    const resolved = await resolveEmbeddingClient(organizationId);
    return new OpenAI({
      apiKey: resolved.apiKey,
      ...(resolved.baseURL ? { baseURL: resolved.baseURL } : {}),
    });
  }

  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function generateEmbedding(text: string, organizationId?: string): Promise<number[]> {
  const openai = await getOpenAIClient(organizationId);
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text.slice(0, 8000),
  });
  return response.data[0].embedding;
}

export async function generateEmbeddingsBatch(
  texts: string[],
  organizationId?: string
): Promise<number[][]> {
  const openai = await getOpenAIClient(organizationId);
  const embeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch.map((t) => t.slice(0, 8000)),
    });
    embeddings.push(...response.data.map((d) => d.embedding));

    if (i + BATCH_SIZE < texts.length) {
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  return embeddings;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
