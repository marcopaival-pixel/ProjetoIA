import type { IncomingMessage } from "http";
import { getPrivateNetworkConfig, isIpAllowed } from "../../src/lib/security/nexus-private-access";

export function getClientIpFromRequest(req: IncomingMessage): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return (req.headers["x-real-ip"] as string) ?? req.socket.remoteAddress ?? "unknown";
}

export function assertCoreNetworkAccess(req: IncomingMessage): { allowed: boolean; ip: string; reason?: string } {
  const ip = getClientIpFromRequest(req).replace("::ffff:", "");
  const config = getPrivateNetworkConfig();

  if (!config.enabled) {
    return { allowed: true, ip };
  }

  if (isIpAllowed(ip, config)) {
    return { allowed: true, ip };
  }

  return {
    allowed: false,
    ip,
    reason: "Acesso negado — IP fora da rede privada autorizada.",
  };
}

export function getCoreBindHost(): string {
  return process.env.NEXUS_CORE_BIND_HOST ?? "127.0.0.1";
}
