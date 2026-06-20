import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getCoreClusterNodes,
  getClusterSummary,
  isClusterMode,
} from "@/lib/nexus-core-client/cluster";

describe("Nexus Core cluster", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("modo single quando só NEXUS_CORE_URL", () => {
    delete process.env.NEXUS_CORE_URLS;
    process.env.NEXUS_CORE_URL = "http://localhost:8100";
    expect(isClusterMode()).toBe(false);
    expect(getCoreClusterNodes()).toHaveLength(1);
  });

  it("modo cluster com NEXUS_CORE_URLS", () => {
    process.env.NEXUS_CORE_URLS = "http://core-1:8101,http://core-2:8102,http://core-3:8103";
    expect(isClusterMode()).toBe(true);
    expect(getCoreClusterNodes()).toHaveLength(3);
  });

  it("calcula quorum corretamente", () => {
    const allHealthy = getClusterSummary([
      { id: "a", url: "http://a", healthy: true },
      { id: "b", url: "http://b", healthy: true },
      { id: "c", url: "http://c", healthy: true },
    ]);
    expect(allHealthy.quorum).toBe(true);
    expect(allHealthy.redundancy).toBe(true);

    const degraded = getClusterSummary([
      { id: "a", url: "http://a", healthy: true },
      { id: "b", url: "http://b", healthy: false },
      { id: "c", url: "http://c", healthy: false },
    ]);
    expect(degraded.quorum).toBe(false);
    expect(degraded.healthy).toBe(1);
  });
});
