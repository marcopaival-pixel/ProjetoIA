import { nexusCore } from "@/lib/db/nexus-core";
import {
  executeApprovedRequest,
  processGatewayRequest,
} from "@/lib/security/nexus-gateway";
import type { GatewayRequestInput, GatewayResult } from "@/lib/security/nexus-gateway";
import { parseMotherAvatarConfig } from "@/lib/mother-ai-config";
import { getNexusCoreDb } from "@/lib/db/nexus-core-db";

export async function embeddedProcessGateway(input: GatewayRequestInput): Promise<GatewayResult> {
  return processGatewayRequest(input);
}

export async function embeddedGetGatewayAudit(limit = 100) {
  const [logs, stats] = await Promise.all([
    nexusCore.gateway.recent(limit),
    nexusCore.gateway.stats(),
  ]);
  return { logs, stats };
}

export async function embeddedGetPendingRequests() {
  const [pending, stats] = await Promise.all([
    nexusCore.requests.findPending(),
    nexusCore.gateway.stats(),
  ]);
  return { pending, stats };
}

export async function embeddedReviewRequest(params: {
  requestId: string;
  action: "approve" | "reject";
  reviewedById: string;
  reviewNotes?: string;
}) {
  const existing = await nexusCore.requests.findById(params.requestId);
  if (!existing) return { error: "Solicitação não encontrada.", status: 404 as const };
  if (existing.status !== "PENDING") {
    return { error: "Solicitação já foi revisada.", status: 409 as const };
  }

  if (params.action === "reject") {
    await nexusCore.requests.reject(params.requestId, params.reviewedById, params.reviewNotes);
    return { success: true, status: "REJECTED" as const };
  }

  await nexusCore.requests.approve(params.requestId, params.reviewedById, params.reviewNotes);
  const execution = await executeApprovedRequest(params.requestId);
  return {
    success: true,
    status: execution.success ? ("COMPLETED" as const) : ("APPROVED" as const),
    execution,
  };
}

export async function embeddedGetMotherAI() {
  const coreDb = getNexusCoreDb();
  return (
    (await coreDb.motherAI.findFirst({ where: { isActive: true } })) ??
    (await coreDb.motherAI.findFirst())
  );
}

export async function embeddedUpdateMotherAI(data: {
  name?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  isActive?: boolean;
  voiceId?: string;
  showWrittenResponse?: boolean;
}) {
  const coreDb = getNexusCoreDb();
  const motherAI = await coreDb.motherAI.findFirst();
  if (!motherAI) return null;

  const existingConfig = parseMotherAvatarConfig(motherAI.avatarConfig);
  const avatarConfig =
    data.showWrittenResponse !== undefined
      ? { ...existingConfig, showWrittenResponse: Boolean(data.showWrittenResponse) }
      : undefined;

  return coreDb.motherAI.update({
    where: { id: motherAI.id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.model !== undefined && { model: data.model }),
      ...(data.temperature !== undefined && { temperature: data.temperature }),
      ...(data.maxTokens !== undefined && { maxTokens: data.maxTokens }),
      ...(data.systemPrompt !== undefined && { systemPrompt: data.systemPrompt }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.voiceId !== undefined && { voiceId: data.voiceId }),
      ...(avatarConfig !== undefined && { avatarConfig }),
    },
  });
}

export async function embeddedGetMotherAIForInheritance() {
  return getNexusCoreDb().motherAI.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
  });
}
