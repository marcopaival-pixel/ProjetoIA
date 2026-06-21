import type { GatewaySource, NexusRequestType, Prisma } from "@prisma/client";
import { getNexusCoreDb } from "@/lib/db/nexus-core-db";
import { db } from "@/lib/db";
import { nexusCore } from "@/lib/db/nexus-core";
import { KnowledgeSyncService } from "@/lib/governance/KnowledgeSyncService";
import {
  CRITICAL_NEXUS_REQUEST_TYPES,
  getOperationDef,
  isGatewayOperation,
} from "./operations";
import { analyzePayloadShield, analyzePromptShield } from "./shield";
import type {
  GatewayRequestInput,
  GatewayResult,
  SubmitRequestPayload,
  SyncKnowledgePayload,
} from "./types";

async function markAuditBlocked(auditLogId: string, reason: string) {
  await getNexusCoreDb().gatewayAuditLog.update({
    where: { id: auditLogId },
    data: { status: "BLOCKED", blockedReason: reason },
  });
}

async function writeAuditLog(params: {
  organizationId?: string;
  childAIId?: string;
  operation: string;
  status: "ALLOWED" | "BLOCKED" | "PENDING_APPROVAL";
  source: GatewaySource;
  actorId?: string;
  ipAddress?: string;
  payload?: Record<string, unknown>;
  blockedReason?: string;
}) {
  return nexusCore.gateway.log({
    organizationId: params.organizationId,
    childAIId: params.childAIId,
    operation: params.operation,
    status: params.status,
    source: params.source,
    actorId: params.actorId,
    ipAddress: params.ipAddress,
    payload: (params.payload ?? undefined) as Prisma.InputJsonValue | undefined,
    blockedReason: params.blockedReason,
  });
}

function blocked(
  auditLogId: string,
  reason: string,
  updateLog = false
): GatewayResult {
  if (updateLog) {
    void markAuditBlocked(auditLogId, reason);
  }
  return { allowed: false, status: "blocked", auditLogId, reason };
}

async function validateChildAI(organizationId: string, childAIId: string) {
  return db.childAI.findFirst({
    where: { id: childAIId, organizationId, deletedAt: null },
    select: { id: true, name: true },
  });
}

async function handleSubmitRequest(
  input: GatewayRequestInput,
  auditLogId: string
): Promise<GatewayResult> {
  const payload = input.payload as SubmitRequestPayload | undefined;
  if (!payload?.type || !payload.description?.trim()) {
    return blocked(auditLogId, "type e description são obrigatórios.", true);
  }

  const validTypes: NexusRequestType[] = [
    "AGENT_CREATION",
    "AUTOMATION",
    "OPTIMIZATION",
    "SUGGESTION",
    "ANALYSIS",
  ];
  if (!validTypes.includes(payload.type)) {
    return blocked(auditLogId, "Tipo de solicitação inválido.", true);
  }

  if (payload.childAIId) {
    const child = await validateChildAI(input.organizationId, payload.childAIId);
    if (!child) return blocked(auditLogId, "IA Filha não encontrada nesta organização.", true);
  }

  const request = await nexusCore.requests.create({
    organization: { connect: { id: input.organizationId } },
    childAIId: payload.childAIId ?? input.childAIId,
    requesterId: input.actorId,
    type: payload.type,
    status: "PENDING",
    payload: {
      description: payload.description.trim(),
      metadata: payload.metadata ?? {},
      submittedVia: "gateway",
    } as Prisma.InputJsonValue,
    gatewayLog: { connect: { id: auditLogId } },
  });

  return {
    allowed: true,
    status: "pending_approval",
    auditLogId,
    nexusRequestId: request.id,
    data: { requestId: request.id, requiresApproval: true },
  };
}

async function handleSyncKnowledge(
  input: GatewayRequestInput,
  auditLogId: string
): Promise<GatewayResult> {
  const payload = input.payload as SyncKnowledgePayload | undefined;
  if (!payload?.childAIId || !payload.knowledgeVersionId) {
    return blocked(auditLogId, "childAIId e knowledgeVersionId são obrigatórios.", true);
  }

  const child = await validateChildAI(input.organizationId, payload.childAIId);
  if (!child) return blocked(auditLogId, "IA Filha não encontrada nesta organização.", true);

  const request = await nexusCore.requests.create({
    organization: { connect: { id: input.organizationId } },
    childAIId: payload.childAIId,
    requesterId: input.actorId,
    type: "KNOWLEDGE_SYNC",
    status: "PENDING",
    payload: {
      knowledgeVersionId: payload.knowledgeVersionId,
      reason: payload.reason ?? "",
      childAIName: child.name,
      submittedVia: "gateway",
    } as Prisma.InputJsonValue,
    gatewayLog: { connect: { id: auditLogId } },
  });

  return {
    allowed: true,
    status: "pending_approval",
    auditLogId,
    nexusRequestId: request.id,
    data: { requestId: request.id, requiresApproval: true },
  };
}

async function handleQueryStatus(input: GatewayRequestInput): Promise<GatewayResult> {
  const auditLog = await writeAuditLog({
    organizationId: input.organizationId,
    childAIId: input.childAIId,
    operation: input.operation,
    status: "ALLOWED",
    source: input.source ?? "CHILD_AI",
    actorId: input.actorId,
    ipAddress: input.ipAddress,
    payload: input.payload,
  });

  const requests = await nexusCore.requests.findByOrg(input.organizationId);
  return {
    allowed: true,
    status: "completed",
    auditLogId: auditLog.id,
    data: requests,
  };
}

export async function processGatewayRequest(input: GatewayRequestInput): Promise<GatewayResult> {
  if (!isGatewayOperation(input.operation)) {
    const auditLog = await writeAuditLog({
      organizationId: input.organizationId,
      operation: input.operation,
      status: "BLOCKED",
      source: input.source ?? "CHILD_AI",
      actorId: input.actorId,
      ipAddress: input.ipAddress,
      blockedReason: "Operação não permitida.",
    });
    return blocked(auditLog.id, "Operação não permitida pelo Gateway Nexus.");
  }

  const def = getOperationDef(input.operation);
  const source = input.source ?? "CHILD_AI";

  if (!def.allowedSources.includes(source)) {
    const auditLog = await writeAuditLog({
      organizationId: input.organizationId,
      childAIId: input.childAIId,
      operation: input.operation,
      status: "BLOCKED",
      source,
      actorId: input.actorId,
      ipAddress: input.ipAddress,
      payload: input.payload,
      blockedReason: "Origem não autorizada para esta operação.",
    });
    return blocked(auditLog.id, "Origem não autorizada para esta operação.");
  }

  const { analyzePayloadShieldAsync } = await import("./shield");
  const shieldResult = await analyzePayloadShieldAsync(input.payload);
  if (!shieldResult.allowed) {
    const auditLog = await writeAuditLog({
      organizationId: input.organizationId,
      childAIId: input.childAIId,
      operation: input.operation,
      status: "BLOCKED",
      source,
      actorId: input.actorId,
      ipAddress: input.ipAddress,
      payload: input.payload,
      blockedReason: shieldResult.reason,
    });
    return blocked(auditLog.id, shieldResult.reason ?? "Conteúdo bloqueado pelo Nexus Shield.");
  }

  if (input.operation === "QUERY_STATUS") {
    return handleQueryStatus(input);
  }

  const auditLog = await writeAuditLog({
    organizationId: input.organizationId,
    childAIId: input.childAIId,
    operation: input.operation,
    status: "PENDING_APPROVAL",
    source,
    actorId: input.actorId,
    ipAddress: input.ipAddress,
    payload: input.payload,
  });

  if (input.operation === "SUBMIT_REQUEST") {
    return handleSubmitRequest(input, auditLog.id);
  }

  if (input.operation === "SYNC_KNOWLEDGE") {
    return handleSyncKnowledge(input, auditLog.id);
  }

  return blocked(auditLog.id, "Operação não implementada.");
}

export async function executeApprovedRequest(requestId: string): Promise<{ success: boolean; message: string }> {
  const request = await nexusCore.requests.findById(requestId);
  if (!request) return { success: false, message: "Solicitação não encontrada." };
  if (request.status !== "APPROVED") {
    return { success: false, message: "Solicitação precisa estar aprovada para execução." };
  }

  if (request.type === "KNOWLEDGE_SYNC") {
    const payload = request.payload as { knowledgeVersionId?: string };
    if (!request.childAIId || !payload.knowledgeVersionId) {
      return { success: false, message: "Payload de sincronização incompleto." };
    }

    const syncService = new KnowledgeSyncService();
    const ok = await syncService.syncPackageToChildAI(request.childAIId, payload.knowledgeVersionId);
    await nexusCore.requests.complete(requestId, {
      executedAt: new Date().toISOString(),
      syncSuccess: ok,
    });
    return { success: ok, message: ok ? "Conhecimento sincronizado." : "Falha na sincronização." };
  }

  if (CRITICAL_NEXUS_REQUEST_TYPES.has(request.type)) {
    await nexusCore.requests.complete(requestId, {
      executedAt: new Date().toISOString(),
      note: "Solicitação registrada para processamento manual pela IA Mãe.",
      type: request.type,
    });
    return { success: true, message: "Solicitação encaminhada para processamento." };
  }

  await nexusCore.requests.complete(requestId, {
    executedAt: new Date().toISOString(),
    note: "Solicitação processada.",
  });
  return { success: true, message: "Solicitação concluída." };
}

export function shieldUserMessage(message: string) {
  return analyzePromptShield(message);
}

export { analyzePromptShield, analyzePayloadShield };
