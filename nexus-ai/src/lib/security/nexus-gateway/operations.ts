import type { GatewaySource, NexusRequestType } from "@prisma/client";
import type { GatewayOperationId } from "./types";

export type GatewayOperationDef = {
  id: GatewayOperationId;
  label: string;
  allowedSources: GatewaySource[];
  requiresApproval: boolean;
  requestType?: NexusRequestType;
};

export const GATEWAY_OPERATIONS: Record<GatewayOperationId, GatewayOperationDef> = {
  SUBMIT_REQUEST: {
    id: "SUBMIT_REQUEST",
    label: "Enviar solicitação à IA Mãe",
    allowedSources: ["CHILD_AI"],
    requiresApproval: true,
  },
  SYNC_KNOWLEDGE: {
    id: "SYNC_KNOWLEDGE",
    label: "Sincronizar pacote de conhecimento",
    allowedSources: ["CHILD_AI", "SYSTEM"],
    requiresApproval: true,
    requestType: "KNOWLEDGE_SYNC",
  },
  QUERY_STATUS: {
    id: "QUERY_STATUS",
    label: "Consultar status de solicitações",
    allowedSources: ["CHILD_AI", "SUPERADMIN"],
    requiresApproval: false,
  },
};

export const CRITICAL_NEXUS_REQUEST_TYPES = new Set<NexusRequestType>([
  "AGENT_CREATION",
  "AUTOMATION",
  "KNOWLEDGE_SYNC",
]);

export function isGatewayOperation(value: string): value is GatewayOperationId {
  return value in GATEWAY_OPERATIONS;
}

export function getOperationDef(operation: GatewayOperationId): GatewayOperationDef {
  return GATEWAY_OPERATIONS[operation];
}
