import { Agent as HttpsAgent } from "node:https";
import { readFileSync } from "node:fs";
import { getNexusCoreConfig } from "./config";

let mtlsAgent: HttpsAgent | undefined;

function readOptionalFile(path: string | undefined): Buffer | undefined {
  if (!path) return undefined;
  try {
    return readFileSync(path);
  } catch {
    return undefined;
  }
}

export function isMtlsEnabled(): boolean {
  return process.env.NEXUS_CORE_MTLS_ENABLED === "true";
}

export function getCoreMtlsAgent(): HttpsAgent | undefined {
  if (!isMtlsEnabled()) return undefined;

  if (mtlsAgent) return mtlsAgent;

  const ca = readOptionalFile(process.env.NEXUS_CORE_TLS_CA);
  const cert = readOptionalFile(process.env.NEXUS_CORE_TLS_CERT);
  const key = readOptionalFile(process.env.NEXUS_CORE_TLS_KEY);

  if (!ca || !cert || !key) {
    throw new Error("NEXUS_CORE_MTLS_ENABLED exige NEXUS_CORE_TLS_CA, CERT e KEY.");
  }

  mtlsAgent = new HttpsAgent({
    ca,
    cert,
    key,
    rejectUnauthorized: true,
  });

  return mtlsAgent;
}

export async function coreFetchWithTls(
  url: string,
  init: RequestInit & { headers?: Record<string, string> }
): Promise<Response> {
  const agent = getCoreMtlsAgent();
  const { serviceSecret } = getNexusCoreConfig();

  const headers = {
    "Content-Type": "application/json",
    "X-Nexus-Core-Secret": serviceSecret,
    ...init.headers,
  };

  if (agent) {
    const nodeFetch = await import("node-fetch").then((m) => m.default || m);
    return nodeFetch(url as any, {
      ...init,
      headers,
      agent,
    } as any) as unknown as Response;
  }

  return fetch(url, {
    ...init,
    headers,
  });
}
