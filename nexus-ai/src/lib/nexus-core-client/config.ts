import { getCoreServiceSecret } from "@/lib/secrets/vault";

export type NexusCoreMode = "embedded" | "remote";

export function getNexusCoreConfig() {
  const mode = (process.env.NEXUS_CORE_MODE ?? "embedded") as NexusCoreMode;
  const baseUrl = (process.env.NEXUS_CORE_URL ?? "http://localhost:8100").replace(/\/$/, "");
  const serviceSecret = getCoreServiceSecret();

  const clusterUrls = (process.env.NEXUS_CORE_URLS ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);

  return {
    mode: mode === "remote" ? "remote" : "embedded",
    baseUrl,
    clusterUrls,
    serviceSecret,
    port: Number(process.env.NEXUS_CORE_PORT ?? 8100),
    nodeId: process.env.NEXUS_CORE_NODE_ID ?? "core-1",
  } as const;
}

export function isRemoteNexusCore(): boolean {
  return getNexusCoreConfig().mode === "remote";
}
