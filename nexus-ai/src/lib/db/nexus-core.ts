import { getNexusCoreDb } from "@/lib/db/nexus-core-db";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

const coreDb = () => getNexusCoreDb();

/**
 * Camada lógica de acesso ao núcleo Nexus (Fase 3 — banco isolado).
 * Rotas SaaS não devem importar este módulo — use o Gateway Nexus / nexusCoreClient.
 */
export const nexusCore = {
  get motherAI() {
    return coreDb().motherAI;
  },
  get knowledgePackage() {
    return coreDb().knowledgePackage;
  },
  get knowledgeVersion() {
    return coreDb().knowledgeVersion;
  },
  get globalMemory() {
    return coreDb().globalMemory;
  },
  get globalKnowledgeAuditLog() {
    return coreDb().globalKnowledgeAuditLog;
  },

  requests: {
    create: (data: Prisma.NexusRequestCreateInput) => db.nexusRequest.create({ data }),
    findByOrg: (organizationId: string) =>
      db.nexusRequest.findMany({
        where: { organizationId },
        orderBy: { createdAt: "desc" },
      }),
    findPending: () =>
      db.nexusRequest.findMany({
        where: { status: "PENDING" },
        include: {
          organization: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
    findById: (id: string) =>
      db.nexusRequest.findUnique({
        where: { id },
        include: { organization: { select: { id: true, name: true } } },
      }),
    approve: (id: string, reviewedById: string, reviewNotes?: string) =>
      db.nexusRequest.update({
        where: { id },
        data: {
          status: "APPROVED",
          reviewedById,
          reviewedAt: new Date(),
          reviewNotes,
        },
      }),
    reject: (id: string, reviewedById: string, reviewNotes?: string) =>
      db.nexusRequest.update({
        where: { id },
        data: {
          status: "REJECTED",
          reviewedById,
          reviewedAt: new Date(),
          reviewNotes,
        },
      }),
    complete: (id: string, result: Prisma.InputJsonValue) =>
      db.nexusRequest.update({
        where: { id },
        data: { status: "COMPLETED", result },
      }),
  },

  gateway: {
    log: (data: Prisma.GatewayAuditLogCreateInput) => coreDb().gatewayAuditLog.create({ data }),
    recent: (limit = 50) =>
      coreDb().gatewayAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
    stats: async () => {
      const [total, blocked, pending] = await Promise.all([
        coreDb().gatewayAuditLog.count(),
        coreDb().gatewayAuditLog.count({ where: { status: "BLOCKED" } }),
        db.nexusRequest.count({ where: { status: "PENDING" } }),
      ]);
      return { total, blocked, pendingApprovals: pending };
    },
  },
};
