/**
 * Controle de acesso à rede privada (Fase 3).
 * Restringe admin Nexus e Nexus Core a IPs autorizados (VPN / VPC).
 */

export type PrivateNetworkConfig = {
  enabled: boolean;
  allowedIps: string[];
  allowedCidrs: string[];
};

export function getPrivateNetworkConfig(): PrivateNetworkConfig {
  const raw =
    process.env.NEXUS_ADMIN_ALLOWED_IPS ??
    process.env.NEXUS_CORE_ALLOWED_IPS ??
    "";

  const entries = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const allowedCidrs = entries.filter((e) => e.includes("/"));
  const allowedIps = entries.filter((e) => !e.includes("/"));

  return {
    enabled: entries.length > 0,
    allowedIps,
    allowedCidrs,
  };
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    value = (value << 8) + n;
  }
  return value >>> 0;
}

function ipInCidr(ip: string, cidr: string): boolean {
  const [network, bitsStr] = cidr.split("/");
  const bits = Number(bitsStr);
  if (!Number.isInteger(bits) || bits < 0 || bits > 32) return false;

  const ipInt = ipv4ToInt(ip);
  const netInt = ipv4ToInt(network);
  if (ipInt === null || netInt === null) return false;

  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (netInt & mask);
}

export function isIpAllowed(ip: string, config = getPrivateNetworkConfig()): boolean {
  if (!config.enabled) return true;
  if (ip === "unknown") return false;

  const normalized = ip.replace("::ffff:", "");
  if (config.allowedIps.includes(normalized) || config.allowedIps.includes("*")) {
    return true;
  }

  return config.allowedCidrs.some((cidr) => ipInCidr(normalized, cidr));
}

export function assertPrivateNetworkAccess(ip: string): void {
  if (!isIpAllowed(ip)) {
    throw new Error("PRIVATE_NETWORK_DENIED");
  }
}

export function getRequestClientIp(req: { headers: Headers | { get(name: string): string | null } }): string {
  const headers = req.headers;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headers.get("x-real-ip") ?? "unknown";
}
