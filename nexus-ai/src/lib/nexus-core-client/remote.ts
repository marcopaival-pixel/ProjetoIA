import { getNexusCoreConfig } from "./config";
import { pickHealthyNode, probeCluster, type CoreNode } from "./cluster";
import type { GatewayRequestInput, GatewayResult } from "@/lib/security/nexus-gateway";
import { coreFetchWithTls } from "./tls";

type CoreRequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

async function fetchNode<T>(
  node: CoreNode,
  path: string,
  options: CoreRequestOptions,
  _serviceSecret: string
): Promise<{ data: T; status: number; node: CoreNode }> {
  const res = await coreFetchWithTls(`${node.url}${path}`, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers: options.headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw Object.assign(new Error(data.error ?? `Nexus Core error (${res.status})`), {
      status: res.status,
      nodeUrl: node.url,
    });
  }

  return { data, status: res.status, node };
}

export async function coreFetch<T>(
  path: string,
  options: CoreRequestOptions = {}
): Promise<{ data: T; status: number; node?: CoreNode }> {
  const { serviceSecret } = getNexusCoreConfig();
  const tried: string[] = [];
  const maxAttempts = Math.max(1, (await probeCluster()).length);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let node: CoreNode;
    try {
      node = await pickHealthyNode(tried);
    } catch (error) {
      throw error instanceof Error ? error : new Error("Falha ao selecionar nó Nexus Core.");
    }

    tried.push(node.url);

    try {
      const result = await fetchNode<T>(node, path, options, serviceSecret);
      return { data: result.data, status: result.status, node: result.node };
    } catch (error) {
      if (attempt === maxAttempts - 1) {
        throw error;
      }
    }
  }

  throw new Error("Falha no cluster Nexus Core após tentativas de failover.");
}

export async function probeClusterHealth(force = false) {
  const nodes = await probeCluster(force);
  const { getClusterSummary } = await import("./cluster");
  return { nodes, summary: getClusterSummary(nodes) };
}

export async function remoteHealthCheck() {
  return probeClusterHealth(true);
}

export async function remoteProcessGateway(input: GatewayRequestInput): Promise<GatewayResult> {
  const { data } = await coreFetch<GatewayResult>("/v1/gateway", { method: "POST", body: input });
  return data;
}

export async function remoteGetGatewayAudit(limit = 100) {
  const { data } = await coreFetch<{ logs: unknown[]; stats: unknown }>(`/v1/gateway/audit?limit=${limit}`);
  return data;
}

export async function remoteGetPendingRequests() {
  const { data } = await coreFetch<{ pending: unknown[]; stats: unknown }>("/v1/requests/pending");
  return data;
}

export async function remoteReviewRequest(params: {
  requestId: string;
  action: "approve" | "reject";
  reviewedById: string;
  reviewNotes?: string;
}) {
  try {
    const { data } = await coreFetch<{ success?: boolean; status?: string; execution?: unknown; error?: string }>(
      `/v1/requests/${params.requestId}`,
      { method: "PATCH", body: params }
    );
    return data;
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500;
    return { error: error instanceof Error ? error.message : "Erro", status };
  }
}

export async function remoteGetMotherAI() {
  const { data } = await coreFetch<Record<string, unknown>>("/v1/mother-ai");
  return data;
}

export async function remoteUpdateMotherAI(data: Record<string, unknown>) {
  const { data: updated } = await coreFetch<Record<string, unknown>>("/v1/mother-ai", { method: "PUT", body: data });
  return updated;
}

export async function remoteGetMotherAIForInheritance() {
  const { data } = await coreFetch<Record<string, unknown> | null>("/v1/mother-ai/inheritance");
  return data;
}
