import { describe, expect, it, beforeEach, afterEach } from "vitest";
import {
  getHostPortal,
  isPathAllowedForPortal,
  getLoginPath,
} from "@/lib/security/host-portal";
import { encryptSecret, decryptSecret } from "@/lib/secrets/crypto";
import { generateTotpSecret, verifyTotpCode } from "@/lib/security/mfa";

describe("host-portal", () => {
  const env = process.env;

  beforeEach(() => {
    process.env = { ...env };
    process.env.NEXUS_APP_HOST = "app.nexus.com.br";
    process.env.NEXUS_ADMIN_HOST = "admin.nexus.com.br";
    process.env.NEXUS_ATHENAS_HOST = "athenas.nexus.com.br";
  });

  afterEach(() => {
    process.env = env;
  });

  it("detecta portal por host", () => {
    expect(getHostPortal("app.nexus.com.br")).toBe("app");
    expect(getHostPortal("admin.nexus.com.br")).toBe("admin");
    expect(getHostPortal("athenas.nexus.com.br")).toBe("athenas");
  });

  it("bloqueia /admin no portal app", () => {
    expect(isPathAllowedForPortal("app", "/admin")).toBe(false);
    expect(isPathAllowedForPortal("app", "/dashboard")).toBe(true);
  });

  it("bloqueia /admin/nexus no portal admin", () => {
    expect(isPathAllowedForPortal("admin", "/admin/nexus")).toBe(false);
    expect(isPathAllowedForPortal("admin", "/admin/organizations")).toBe(true);
  });

  it("login paths por portal", () => {
    expect(getLoginPath("admin")).toBe("/admin/login");
    expect(getLoginPath("athenas")).toBe("/athenas/login");
  });
});

describe("secrets crypto", () => {
  it("encrypt/decrypt roundtrip", () => {
    process.env.NEXUS_SECRETS_MASTER_KEY = "test-master-key";
    const plain = "sk-test-api-key-12345";
    const enc = encryptSecret(plain);
    expect(enc.startsWith("enc:v1:")).toBe(true);
    expect(decryptSecret(enc)).toBe(plain);
  });
});

describe("mfa totp", () => {
  it("gera secret e valida código", () => {
    const secret = generateTotpSecret();
    const { generateSync } = require("otplib");
    const token = generateSync({ secret });
    expect(verifyTotpCode(secret, token)).toBe(true);
  });
});
