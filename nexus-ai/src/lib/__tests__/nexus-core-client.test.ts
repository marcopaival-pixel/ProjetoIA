import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getNexusCoreConfig, isRemoteNexusCore } from "@/lib/nexus-core-client/config";

describe("Nexus Core client config", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("defaults to embedded mode", () => {
    delete process.env.NEXUS_CORE_MODE;
    expect(getNexusCoreConfig().mode).toBe("embedded");
    expect(isRemoteNexusCore()).toBe(false);
  });

  it("activates remote mode when configured", () => {
    process.env.NEXUS_CORE_MODE = "remote";
    process.env.NEXUS_CORE_URL = "http://core:8100";
    expect(getNexusCoreConfig().mode).toBe("remote");
    expect(isRemoteNexusCore()).toBe(true);
    expect(getNexusCoreConfig().baseUrl).toBe("http://core:8100");
  });

  it("parseia NEXUS_CORE_URLS para cluster", () => {
    process.env.NEXUS_CORE_URLS = "http://a:8101,http://b:8102";
    expect(getNexusCoreConfig().clusterUrls).toEqual(["http://a:8101", "http://b:8102"]);
  });
});
