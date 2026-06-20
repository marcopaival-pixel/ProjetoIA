import { db } from "@/lib/db";
import { generateEmbedding } from "@/lib/rag/embeddings";
import { normalizeCategory } from "./categories";
import { resolveExpiresAtFromDays } from "./ttl";
import { parseMemoryMetadata } from "./expiry-warnings";
import type { MemoryPriority, MemorySource, MemoryType, Prisma } from "@prisma/client";

import { KNOWLEDGE_LAYER } from "@/lib/knowledge/layers";

export type CreateMemoryInput = {
  organizationId: string;
  motherAIId?: string | null;
  childAIId?: string | null;
  category?: string;
  title: string;
  content: string;
  type?: MemoryType;
  source?: MemorySource;
  tags?: string[];
  priority?: MemoryPriority;
  expiresAt?: Date | null;
  metadata?: Prisma.InputJsonValue;
};

export async function createMemory(input: CreateMemoryInput) {
  const textForEmbedding = `${input.title}\n${input.category ?? "Geral"}\n${input.content}`;
  const embedding = await generateEmbedding(textForEmbedding, input.organizationId);

  const memory = await db.memory.create({
    data: {
      organizationId: input.organizationId,
      motherAIId: input.motherAIId ?? null,
      childAIId: input.childAIId ?? null,
      category: normalizeCategory(input.category),
      title: input.title.trim(),
      content: input.content.trim(),
      type: input.type ?? "SEMANTIC",
      source: input.source ?? "MANUAL",
      tags: input.tags ?? [],
      priority: input.priority ?? "NORMAL",
      expiresAt: input.expiresAt ?? null,
      metadata: {
        knowledgeLayer: KNOWLEDGE_LAYER.OPERATIONAL,
        ...(input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
          ? (input.metadata as Record<string, unknown>)
          : {}),
      } as Prisma.InputJsonValue,
    },
  });

  if (embedding) {
    await db.$executeRaw`UPDATE "Memory" SET "embedding" = ${JSON.stringify(embedding)}::jsonb WHERE id = ${memory.id}`;
  }

  return memory;
}

export async function updateMemory(
  id: string,
  organizationId: string,
  data: Partial<CreateMemoryInput>
) {
  const existing = await db.memory.findFirst({ where: { id, organizationId } });
  if (!existing) return null;

  const title = data.title?.trim() ?? existing.title;
  const content = data.content?.trim() ?? existing.content;
  const category = data.category ? normalizeCategory(data.category) : existing.category;

  const needsReembed =
    title !== existing.title ||
    content !== existing.content ||
    category !== existing.category;

  const existingMeta = parseMemoryMetadata(existing.metadata);
  const expiresChanged =
    data.expiresAt !== undefined &&
    (data.expiresAt?.toISOString() ?? null) !== (existing.expiresAt?.toISOString() ?? null);

  let metadata = data.metadata ?? existing.metadata ?? undefined;
  if (expiresChanged && data.metadata === undefined) {
    const {
      expiryWarningSentAt: _a,
      expiryWarningForExpiresAt: _b,
      expiryWarningAcknowledgedAt: _c,
      ...rest
    } = existingMeta;
    metadata = rest as Prisma.InputJsonValue;
  }

  const updated = await db.memory.update({
    where: { id },
    data: {
      title,
      content,
      category,
      tags: data.tags ?? existing.tags,
      priority: data.priority ?? existing.priority,
      type: data.type ?? existing.type,
      ...(data.expiresAt !== undefined ? { expiresAt: data.expiresAt } : {}),
      metadata,
    },
  });

  if (needsReembed) {
    const embedding = await generateEmbedding(`${title}\n${category}\n${content}`, organizationId);
    if (embedding) {
      await db.$executeRaw`UPDATE "Memory" SET "embedding" = ${JSON.stringify(embedding)}::jsonb WHERE id = ${id}`;
    }
  }

  return updated;
}

export async function mergeMemories(
  organizationId: string,
  targetId: string,
  sourceIds: string[]
) {
  const target = await db.memory.findFirst({
    where: { id: targetId, organizationId, mergedIntoId: null },
  });
  if (!target) throw new Error("Memória alvo não encontrada.");

  const sources = await db.memory.findMany({
    where: {
      id: { in: sourceIds.filter((id) => id !== targetId) },
      organizationId,
      mergedIntoId: null,
    },
  });

  const mergedContent = [
    target.content,
    ...sources.map((s: any) => `[${s.category} — ${s.title}]\n${s.content}`),
  ].join("\n\n---\n\n");

  const updated = await updateMemory(targetId, organizationId, {
    content: mergedContent,
    tags: [...new Set([...target.tags, ...sources.flatMap((s: any) => s.tags)])],
    metadata: {
      ...(typeof target.metadata === "object" && target.metadata ? target.metadata : {}),
      mergedFrom: sources.map((s: any) => s.id),
      mergedAt: new Date().toISOString(),
    },
  });

  await db.memory.updateMany({
    where: { id: { in: sources.map((s: any) => s.id) } },
    data: { mergedIntoId: targetId },
  });

  return updated;
}
