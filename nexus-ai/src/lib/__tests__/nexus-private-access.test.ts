import { describe, it, expect } from "vitest";
import { isIpAllowed, getPrivateNetworkConfig } from "@/lib/security/nexus-private-access";

describe("Nexus private network access", () => {
  it("permite tudo quando whitelist desabilitada", () => {
    const config = { enabled: false, allowedIps: [], allowedCidrs: [] };
    expect(isIpAllowed("8.8.8.8", config)).toBe(true);
  });

  it("permite IP exato na whitelist", () => {
    const config = { enabled: true, allowedIps: ["203.0.113.10"], allowedCidrs: [] };
    expect(isIpAllowed("203.0.113.10", config)).toBe(true);
    expect(isIpAllowed("203.0.113.11", config)).toBe(false);
  });

  it("permite CIDR privado", () => {
    const config = { enabled: true, allowedIps: [], allowedCidrs: ["10.0.0.0/8"] };
    expect(isIpAllowed("10.1.2.3", config)).toBe(true);
    expect(isIpAllowed("192.168.1.1", config)).toBe(false);
  });

  it("parseia env NEXUS_ADMIN_ALLOWED_IPS", () => {
    process.env.NEXUS_ADMIN_ALLOWED_IPS = "127.0.0.1,10.0.0.0/8";
    const config = getPrivateNetworkConfig();
    expect(config.enabled).toBe(true);
    expect(config.allowedIps).toContain("127.0.0.1");
    expect(config.allowedCidrs).toContain("10.0.0.0/8");
    delete process.env.NEXUS_ADMIN_ALLOWED_IPS;
  });
});
