import type { GatewaySource, NexusRequestType } from "@prisma/client";

export type GatewayOperationId =
  | "SUBMIT_REQUEST"
  | "SYNC_KNOWLEDGE"
  | "QUERY_STATUS";

export type GatewayRequestInput = {
  operation: GatewayOperationId;
  organizationId: string;
  actorId: string;
  childAIId?: string;
  ipAddress?: string;
  source?: GatewaySource;
  payload?: Record<string, unknown>;
};

export type GatewaySuccessResult = {
  allowed: true;
  status: "completed" | "pending_approval";
  auditLogId: string;
  nexusRequestId?: string;
  data?: unknown;
};

export type GatewayBlockedResult = {
  allowed: false;
  status: "blocked";
  auditLogId: string;
  reason: string;
};

export type GatewayResult = GatewaySuccessResult | GatewayBlockedResult;

export type SubmitRequestPayload = {
  type: NexusRequestType;
  description: string;
  childAIId?: string;
  metadata?: Record<string, unknown>;
};

export type SyncKnowledgePayload = {
  childAIId: string;
  knowledgeVersionId: string;
  reason?: string;
};
