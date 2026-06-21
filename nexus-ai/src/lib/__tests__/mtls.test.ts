import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { coreFetchWithTls } from "../nexus-core-client/tls";

// Mock do node:fs
vi.mock("node:fs", () => {
  return {
    readFileSync: (path: string) => {
      if (path.startsWith("/path")) {
        return Buffer.from("mock-cert-data");
      }
      throw new Error("File not found");
    },
  };
});

// Mock do node-fetch
const mockNodeFetch = vi.fn();
vi.mock("node-fetch", () => {
  return {
    default: (...args: any[]) => mockNodeFetch(...args),
  };
});

describe("mTLS Internal Communication Client", () => {
  const originalEnv = process.env;
  const mockGlobalFetch = vi.fn();

  beforeEach(() => {
    process.env = { ...originalEnv };
    mockGlobalFetch.mockReset();
    mockNodeFetch.mockReset();
    global.fetch = mockGlobalFetch as any;
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("should use normal global fetch when mTLS is disabled", async () => {
    process.env.NEXUS_CORE_MTLS_ENABLED = "false";
    process.env.NEXUS_CORE_SERVICE_SECRET = "test-secret";

    mockGlobalFetch.mockResolvedValueOnce({ ok: true });

    await coreFetchWithTls("http://nexus-core:8100/v1/health", { method: "GET" });

    expect(mockGlobalFetch).toHaveBeenCalledWith("http://nexus-core:8100/v1/health", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Nexus-Core-Secret": "test-secret",
      },
    });
    expect(mockNodeFetch).not.toHaveBeenCalled();
  });

  it("should use dynamic node-fetch with HttpsAgent when mTLS is enabled", async () => {
    process.env.NEXUS_CORE_MTLS_ENABLED = "true";
    process.env.NEXUS_CORE_SERVICE_SECRET = "test-secret";

    process.env.NEXUS_CORE_TLS_CA = "/path/ca";
    process.env.NEXUS_CORE_TLS_CERT = "/path/cert";
    process.env.NEXUS_CORE_TLS_KEY = "/path/key";

    mockNodeFetch.mockResolvedValueOnce({ ok: true });

    await coreFetchWithTls("https://nexus-core:8100/v1/health", { method: "GET" });

    expect(mockNodeFetch).toHaveBeenCalled();
    const callArgs = mockNodeFetch.mock.calls[0];
    expect(callArgs[0]).toBe("https://nexus-core:8100/v1/health");
    expect(callArgs[1].headers["X-Nexus-Core-Secret"]).toBe("test-secret");
    expect(callArgs[1].agent).toBeDefined(); // Deve possuir o HttpsAgent instanciado
    expect(mockGlobalFetch).not.toHaveBeenCalled();
  });
});
