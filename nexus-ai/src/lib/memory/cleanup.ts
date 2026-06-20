import { db } from "@/lib/db";

export type MemoryCleanupResult = {
  deletedCount: number;
  organizationIds: string[];
  ranAt: string;
};

export async function purgeExpiredMemories(options?: {
  organizationId?: string;
}): Promise<MemoryCleanupResult> {
  const now = new Date();

  const expired = await db.memory.findMany({
    where: {
      ...(options?.organizationId ? { organizationId: options.organizationId } : {}),
      expiresAt: { not: null, lt: now },
    },
    select: { id: true, organizationId: true, title: true },
  });

  if (expired.length === 0) {
    return {
      deletedCount: 0,
      organizationIds: [],
      ranAt: now.toISOString(),
    };
  }

  await db.memory.deleteMany({
    where: { id: { in: expired.map((m) => m.id) } },
  });

  const organizationIds = [...new Set(expired.map((m) => m.organizationId).filter(Boolean))] as string[];

  console.log(
    `[MEMORY_CLEANUP] Removidas ${expired.length} memórias expiradas` +
      (options?.organizationId ? ` (org ${options.organizationId})` : "")
  );

  return {
    deletedCount: expired.length,
    organizationIds,
    ranAt: now.toISOString(),
  };
}
