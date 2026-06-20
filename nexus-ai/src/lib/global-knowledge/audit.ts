import { getNexusCoreDb } from "@/lib/db/nexus-core-db";
import type { Prisma } from "@prisma/client";

export type AuditActor = {
  userId: string;
  email?: string | null;
};

export async function logGlobalKnowledgeAudit(input: {
  action: string;
  summary: string;
  actor?: AuditActor;
  packageId?: string | null;
  knowledgeVersionId?: string | null;
  globalMemoryId?: string | null;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
}) {
  await getNexusCoreDb().globalKnowledgeAuditLog.create({
    data: {
      action: input.action,
      summary: input.summary,
      actorId: input.actor?.userId,
      actorEmail: input.actor?.email ?? undefined,
      packageId: input.packageId ?? undefined,
      knowledgeVersionId: input.knowledgeVersionId ?? undefined,
      globalMemoryId: input.globalMemoryId ?? undefined,
      before: input.before,
      after: input.after,
    },
  });
}

export async function listAuditLogs(filters: {
  packageId?: string;
  knowledgeVersionId?: string;
  limit?: number;
}) {
  return getNexusCoreDb().globalKnowledgeAuditLog.findMany({
    where: {
      ...(filters.packageId ? { packageId: filters.packageId } : {}),
      ...(filters.knowledgeVersionId ? { knowledgeVersionId: filters.knowledgeVersionId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: filters.limit ?? 50,
  });
}
