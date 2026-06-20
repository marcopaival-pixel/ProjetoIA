import { isRemoteNexusCore } from "./config";
import * as embedded from "./embedded";
import * as remote from "./remote";
import * as gkEmbedded from "./global-knowledge-embedded";
import * as gkRemote from "./global-knowledge-remote";
import type { GatewayRequestInput, GatewayResult } from "@/lib/security/nexus-gateway";
import type { AuditActor } from "@/lib/global-knowledge/audit";

export type ReviewRequestResult =
  | { success: true; status: string; execution?: unknown }
  | { error: string; status: number };

export const nexusCoreClient = {
  async processGateway(input: GatewayRequestInput): Promise<GatewayResult> {
    return isRemoteNexusCore()
      ? remote.remoteProcessGateway(input)
      : embedded.embeddedProcessGateway(input);
  },

  async getGatewayAudit(limit = 100) {
    return isRemoteNexusCore()
      ? remote.remoteGetGatewayAudit(limit)
      : embedded.embeddedGetGatewayAudit(limit);
  },

  async getPendingRequests() {
    return isRemoteNexusCore()
      ? remote.remoteGetPendingRequests()
      : embedded.embeddedGetPendingRequests();
  },

  async reviewRequest(params: {
    requestId: string;
    action: "approve" | "reject";
    reviewedById: string;
    reviewNotes?: string;
  }): Promise<ReviewRequestResult> {
    const result = isRemoteNexusCore()
      ? await remote.remoteReviewRequest(params)
      : await embedded.embeddedReviewRequest(params);

    if ("error" in result && result.error) {
      const status = typeof result.status === "number" ? result.status : 400;
      return { error: result.error, status };
    }

    const status =
      typeof result.status === "string" ? result.status : String(result.status ?? "APPROVED");
    const execution = "execution" in result ? result.execution : undefined;
    return { success: true, status, execution };
  },

  async getMotherAI() {
    return isRemoteNexusCore()
      ? remote.remoteGetMotherAI()
      : embedded.embeddedGetMotherAI();
  },

  async updateMotherAI(data: Parameters<typeof embedded.embeddedUpdateMotherAI>[0]) {
    return isRemoteNexusCore()
      ? remote.remoteUpdateMotherAI(data)
      : embedded.embeddedUpdateMotherAI(data);
  },

  async getMotherAIForInheritance() {
    return isRemoteNexusCore()
      ? remote.remoteGetMotherAIForInheritance()
      : embedded.embeddedGetMotherAIForInheritance();
  },

  async healthCheck() {
    if (!isRemoteNexusCore()) {
      return {
        status: "ok",
        service: "nexus-core-embedded",
        mode: "embedded" as const,
        nodes: [],
        summary: { total: 1, healthy: 1, unhealthy: 0, redundancy: false, quorum: true, mode: "single" as const },
      };
    }
    return remote.probeClusterHealth(true);
  },

  async getClusterStatus(force = false) {
    if (!isRemoteNexusCore()) {
      return {
        nodes: [{ id: "embedded", url: "in-process", healthy: true }],
        summary: { total: 1, healthy: 1, unhealthy: 0, redundancy: false, quorum: true, mode: "single" as const },
      };
    }
    return remote.probeClusterHealth(force);
  },

  globalKnowledge: {
    async list() {
      return isRemoteNexusCore() ? gkRemote.remoteListGlobalKnowledge() : gkEmbedded.embeddedListGlobalKnowledge();
    },
    async seed(actor: AuditActor) {
      return isRemoteNexusCore()
        ? gkRemote.remoteSeedGlobalKnowledge(actor)
        : gkEmbedded.embeddedSeedGlobalKnowledge(actor);
    },
    async createPackage(data: Record<string, unknown>, actor: AuditActor) {
      return isRemoteNexusCore()
        ? gkRemote.remoteCreateGlobalPackage(data, actor)
        : gkEmbedded.embeddedCreateGlobalPackage(data as never, actor);
    },
    async getPackage(id: string) {
      return isRemoteNexusCore()
        ? gkRemote.remoteGetGlobalPackage(id)
        : gkEmbedded.embeddedGetGlobalPackage(id);
    },
    async updatePackage(id: string, body: Record<string, unknown>) {
      return isRemoteNexusCore()
        ? gkRemote.remoteUpdateGlobalPackage(id, body)
        : gkEmbedded.embeddedUpdateGlobalPackage(id, body);
    },
    async packageAction(id: string, body: Record<string, unknown>, actor: AuditActor) {
      return isRemoteNexusCore()
        ? gkRemote.remoteGlobalPackageAction(id, body, actor)
        : gkEmbedded.embeddedGlobalPackageAction(id, body, actor);
    },
    async getVersion(id: string, audit?: boolean) {
      return isRemoteNexusCore()
        ? gkRemote.remoteGetGlobalVersion(id, audit)
        : gkEmbedded.embeddedGetGlobalVersion(id, audit);
    },
    async versionAction(id: string, body: Record<string, unknown>, actor: AuditActor) {
      return isRemoteNexusCore()
        ? gkRemote.remoteGlobalVersionAction(id, body, actor)
        : gkEmbedded.embeddedGlobalVersionAction(id, body, actor);
    },
    async updateMemory(id: string, body: Record<string, unknown>, actor: AuditActor) {
      return isRemoteNexusCore()
        ? gkRemote.remoteUpdateGlobalMemory(id, body, actor)
        : gkEmbedded.embeddedUpdateGlobalMemory(id, body, actor);
    },
    async deleteMemory(id: string, actor: AuditActor) {
      return isRemoteNexusCore()
        ? gkRemote.remoteDeleteGlobalMemory(id, actor)
        : gkEmbedded.embeddedDeleteGlobalMemory(id, actor);
    },
  },
};

export { isRemoteNexusCore, getNexusCoreConfig } from "./config";
export { isClusterMode, getClusterSummary } from "./cluster";
