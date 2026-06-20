import { getNexusCoreConfig } from "./config";

export type CoreNode = {
  id: string;
  url: string;
  healthy: boolean;
  latencyMs?: number;
  lastCheck?: string;
  phase?: number;
  dbIsolated?: boolean;
};

let roundRobinCounter = 0;
let probeCache: { at: number; nodes: CoreNode[] } | null = null;

const PROBE_CACHE_MS = 15_000;
const PROBE_TIMEOUT_MS = 5_000;

export function getCoreClusterNodes(): CoreNode[] {
  const urlsRaw = process.env.NEXUS_CORE_URLS ?? "";
  const urls = urlsRaw
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);

  if (urls.length > 0) {
    return urls.map((url, index) => ({
      id: `node-${index + 1}`,
      url,
      healthy: true,
    }));
  }

  const { baseUrl } = getNexusCoreConfig();
  return [
    {
      id: process.env.NEXUS_CORE_NODE_ID ?? "primary",
      url: baseUrl,
      healthy: true,
    },
  ];
}

export function isClusterMode(): boolean {
  return getCoreClusterNodes().length > 1;
}

export async function probeNode(node: CoreNode): Promise<CoreNode> {
  const started = Date.now();
  try {
    const res = await fetch(`${node.url}/v1/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => ({}))) as {
      nodeId?: string;
      phase?: number;
      dbIsolated?: boolean;
    };

    return {
      id: data.nodeId ?? node.id,
      url: node.url,
      healthy: res.ok,
      latencyMs: Date.now() - started,
      lastCheck: new Date().toISOString(),
      phase: data.phase,
      dbIsolated: data.dbIsolated,
    };
  } catch {
    return {
      ...node,
      healthy: false,
      latencyMs: Date.now() - started,
      lastCheck: new Date().toISOString(),
    };
  }
}

export async function probeCluster(force = false): Promise<CoreNode[]> {
  const now = Date.now();
  if (!force && probeCache && now - probeCache.at < PROBE_CACHE_MS) {
    return probeCache.nodes;
  }

  const nodes = getCoreClusterNodes();
  const probed = await Promise.all(nodes.map(probeNode));
  probeCache = { at: now, nodes: probed };
  return probed;
}

export function getClusterSummary(nodes: CoreNode[]) {
  const healthy = nodes.filter((n) => n.healthy);
  return {
    total: nodes.length,
    healthy: healthy.length,
    unhealthy: nodes.length - healthy.length,
    redundancy: nodes.length > 1,
    quorum: healthy.length >= Math.ceil(nodes.length / 2),
    mode: nodes.length > 1 ? ("cluster" as const) : ("single" as const),
  };
}

export async function pickHealthyNode(excludeUrls: string[] = []): Promise<CoreNode> {
  const nodes = await probeCluster();
  const available = nodes.filter((n) => n.healthy && !excludeUrls.includes(n.url));

  if (available.length === 0) {
    throw new Error("Nenhum nó Nexus Core saudável disponível.");
  }

  const node = available[roundRobinCounter % available.length];
  roundRobinCounter += 1;
  return node;
}

export function invalidateProbeCache() {
  probeCache = null;
}
