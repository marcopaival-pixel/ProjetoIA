import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { getVaultSecret, getVaultProvider, clearRateLimitBuckets } from "../secrets/vault";

// Mock do SDK AWS
vi.mock("@aws-sdk/client-secrets-manager", () => {
  return {
    SecretsManagerClient: class {
      send(command: any) {
        if (command.params.SecretId === "NEXUS_TEST_KEY_AWS") {
          return Promise.resolve({ SecretString: "aws-resolved-value" });
        }
        return Promise.resolve({});
      }
    },
    GetSecretValueCommand: class {
      constructor(public params: any) {}
    },
  };
});

describe("Secrets Vault", () => {
  const originalEnv = process.env;
  const mockFetch = vi.fn();

  beforeEach(() => {
    process.env = { ...originalEnv };
    mockFetch.mockReset();
    global.fetch = mockFetch;
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("should resolve provider correctly", () => {
    process.env.NEXUS_VAULT_PROVIDER = "aws";
    expect(getVaultProvider()).toBe("aws");

    process.env.NEXUS_VAULT_PROVIDER = "vault";
    expect(getVaultProvider()).toBe("vault");

    process.env.NEXUS_VAULT_PROVIDER = "invalid";
    expect(getVaultProvider()).toBe("env");

    delete process.env.NEXUS_VAULT_PROVIDER;
    expect(getVaultProvider()).toBe("env");
  });

  it("should read from process.env when provider is env", async () => {
    process.env.NEXUS_VAULT_PROVIDER = "env";
    process.env.TEST_SECRET_KEY = "env-value";

    const val = await getVaultSecret("TEST_SECRET_KEY");
    expect(val).toBe("env-value");
  });

  it("should read from AWS Secrets Manager when provider is aws", async () => {
    process.env.NEXUS_VAULT_PROVIDER = "aws";
    process.env.NEXUS_VAULT_AWS_KEY = "NEXUS_TEST_KEY_AWS";

    const val = await getVaultSecret("AWS_KEY");
    expect(val).toBe("aws-resolved-value");
  });

  it("should read from HashiCorp Vault when provider is vault (KV v2)", async () => {
    process.env.NEXUS_VAULT_PROVIDER = "vault";
    process.env.NEXUS_VAULT_ADDR = "http://vault-server:8200";
    process.env.NEXUS_VAULT_TOKEN = "vault-token-xyz";

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            data: {
              VAULT_KEY: "vault-resolved-value-kv2",
            },
          },
        }),
    });

    const val = await getVaultSecret("VAULT_KEY");
    expect(val).toBe("vault-resolved-value-kv2");
    expect(mockFetch).toHaveBeenCalledWith("http://vault-server:8200/v1/secret/data/VAULT_KEY", {
      headers: {
        "X-Vault-Token": "vault-token-xyz",
      },
    });
  });

  it("should read from HashiCorp Vault when provider is vault (KV v1)", async () => {
    process.env.NEXUS_VAULT_PROVIDER = "vault";
    process.env.NEXUS_VAULT_ADDR = "http://vault-server:8200";
    process.env.NEXUS_VAULT_TOKEN = "vault-token-xyz";

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            VAULT_KEY_V1: "vault-resolved-value-kv1",
          },
        }),
    });

    const val = await getVaultSecret("VAULT_KEY_V1");
    expect(val).toBe("vault-resolved-value-kv1");
  });

  it("should fallback to process.env if vault fails", async () => {
    process.env.NEXUS_VAULT_PROVIDER = "vault";
    process.env.NEXUS_VAULT_ADDR = "http://vault-server:8200";
    process.env.NEXUS_VAULT_TOKEN = "vault-token-xyz";
    process.env.FALLBACK_KEY = "env-fallback-value";

    mockFetch.mockResolvedValueOnce({
      ok: false,
    });

    const val = await getVaultSecret("FALLBACK_KEY");
    expect(val).toBe("env-fallback-value");
  });
});
