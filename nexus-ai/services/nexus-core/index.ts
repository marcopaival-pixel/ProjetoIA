import type { IncomingMessage, ServerResponse } from "http";
import { config as loadEnv } from "dotenv";
import { resolve } from "path";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

import { getNexusCoreConfig } from "../../src/lib/nexus-core-client/config";
import { isNexusCoreDbIsolated } from "../../src/lib/db/nexus-core-db";
import * as embedded from "../../src/lib/nexus-core-client/embedded";
import {
  getPathname,
  readJsonBody,
  requireAuth,
  sendJson,
} from "./http";
import { assertCoreNetworkAccess, getCoreBindHost } from "./network-guard";
import { handleGlobalKnowledgeRoutes } from "./global-knowledge-routes";
import { assertClientCertificate, createCoreServer, isCoreMtlsEnabled } from "./tls";

async function handleRequest(req: IncomingMessage, res: ServerResponse) {
  const pathname = getPathname(req.url);
  const method = req.method ?? "GET";

  if (pathname === "/v1/health" && method === "GET") {
    const { Logger } = await import("../../src/lib/observability/logger");
    const { nodeId } = getNexusCoreConfig();
    sendJson(res, 200, {
      status: "ok",
      service: "nexus-core",
      nodeId,
      phase: 4,
      dbIsolated: isNexusCoreDbIsolated(),
      metrics: Logger.getMetrics(),
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (pathname === "/v1/cluster" && method === "GET") {
    const { nodeId, clusterUrls } = getNexusCoreConfig();
    sendJson(res, 200, {
      self: { nodeId, phase: 4, dbIsolated: isNexusCoreDbIsolated() },
      clusterSize: clusterUrls.length || 1,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  const network = assertCoreNetworkAccess(req);
  if (!network.allowed) {
    sendJson(res, 403, { error: network.reason, ip: network.ip });
    return;
  }

  if (!requireAuth(req, res)) return;
  if (!assertClientCertificate(req, res)) return;

  try {
    const handledGk = await handleGlobalKnowledgeRoutes(req, res, pathname, method);
    if (handledGk) return;

    if (pathname === "/v1/gateway" && method === "POST") {
      const body = await readJsonBody(req);
      const result = await embedded.embeddedProcessGateway(body as Parameters<typeof embedded.embeddedProcessGateway>[0]);
      if (!result.allowed) {
        sendJson(res, 403, { error: result.reason, auditLogId: result.auditLogId });
        return;
      }
      sendJson(res, 200, {
        status: result.status,
        auditLogId: result.auditLogId,
        nexusRequestId: result.nexusRequestId,
        data: result.data,
      });
      return;
    }

    if (pathname === "/v1/gateway/audit" && method === "GET") {
      const url = new URL(req.url ?? "/", "http://localhost");
      const limit = Number(url.searchParams.get("limit") ?? 100);
      const data = await embedded.embeddedGetGatewayAudit(limit);
      sendJson(res, 200, data);
      return;
    }

    if (pathname === "/v1/requests/pending" && method === "GET") {
      const data = await embedded.embeddedGetPendingRequests();
      sendJson(res, 200, data);
      return;
    }

    const requestMatch = pathname.match(/^\/v1\/requests\/([^/]+)$/);
    if (requestMatch && method === "PATCH") {
      const body = await readJsonBody<{
        action: "approve" | "reject";
        reviewedById: string;
        reviewNotes?: string;
      }>(req);
      const result = await embedded.embeddedReviewRequest({
        requestId: requestMatch[1],
        action: body.action,
        reviewedById: body.reviewedById,
        reviewNotes: body.reviewNotes,
      });
      if ("error" in result && result.error) {
        sendJson(res, result.status ?? 400, { error: result.error });
        return;
      }
      sendJson(res, 200, result);
      return;
    }

    if (pathname === "/v1/mother-ai/inheritance" && method === "GET") {
      const mother = await embedded.embeddedGetMotherAIForInheritance();
      sendJson(res, 200, mother);
      return;
    }

    if (pathname === "/v1/mother-ai" && method === "GET") {
      const mother = await embedded.embeddedGetMotherAI();
      if (!mother) {
        sendJson(res, 404, { error: "Mother AI not found" });
        return;
      }
      sendJson(res, 200, mother);
      return;
    }

    if (pathname === "/v1/mother-ai" && method === "PUT") {
      const body = await readJsonBody<Parameters<typeof embedded.embeddedUpdateMotherAI>[0]>(req);
      const updated = await embedded.embeddedUpdateMotherAI(body);
      if (!updated) {
        sendJson(res, 404, { error: "Mother AI not found" });
        return;
      }
      sendJson(res, 200, updated);
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (error) {
    console.error("[NEXUS_CORE]", error);
    sendJson(res, 500, { error: "Internal Nexus Core error." });
  }
}

export function startNexusCoreServer() {
  const { port } = getNexusCoreConfig();
  const host = getCoreBindHost();
  const server = createCoreServer((req, res) => {
    void handleRequest(req, res);
  });

  server.listen(port, host, () => {
    const scheme = isCoreMtlsEnabled() ? "https" : "http";
    console.log(`[NEXUS_CORE] Phase 4 — listening on ${scheme}://${host}:${port}`);
    console.log(`[NEXUS_CORE] mTLS: ${isCoreMtlsEnabled() ? "enabled" : "disabled"}`);
    console.log(`[NEXUS_CORE] Node ID: ${getNexusCoreConfig().nodeId}`);
    console.log(`[NEXUS_CORE] DB isolated: ${isNexusCoreDbIsolated()}`);
    console.log(`[NEXUS_CORE] Health: GET /v1/health`);
  });

  return server;
}

if (require.main === module || process.argv[1]?.includes("services\\nexus-core") || process.argv[1]?.includes("services/nexus-core")) {
  startNexusCoreServer();
}
