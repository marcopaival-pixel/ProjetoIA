import { describe, expect, it } from "vitest";
import {
  createAccessToken,
  createRefreshToken,
  getRefreshTokenExpiry,
  hashRefreshToken,
  verifyAccessToken,
} from "@/lib/desktop/tokens";
import { resolveModuleFromText, getModulesForRole } from "@/lib/desktop/modules";

describe("desktop tokens", () => {
  it("creates and verifies access token", () => {
    process.env.NEXTAUTH_SECRET = "test-secret";
    const token = createAccessToken({
      sub: "user-1",
      orgId: "org-1",
      role: "OWNER",
      deviceId: "device-1",
      childAIId: null,
      channel: "CHILD",
    });
    const payload = verifyAccessToken(token);
    expect(payload?.sub).toBe("user-1");
    expect(payload?.orgId).toBe("org-1");
    expect(payload?.deviceId).toBe("device-1");
    expect(payload?.channel).toBe("CHILD");
  });

  it("creates mother channel token", () => {
    process.env.NEXTAUTH_SECRET = "test-secret";
    const token = createAccessToken({
      sub: "admin-1",
      orgId: "platform-org",
      role: "SUPER_ADMIN",
      deviceId: "device-mother",
      childAIId: null,
      channel: "MOTHER",
      isSuperAdmin: true,
    });
    const payload = verifyAccessToken(token);
    expect(payload?.channel).toBe("MOTHER");
    expect(payload?.isSuperAdmin).toBe(true);
  });

  it("hashes refresh tokens consistently", () => {
    process.env.NEXTAUTH_SECRET = "test-secret";
    const refresh = createRefreshToken();
    expect(hashRefreshToken(refresh)).toBe(hashRefreshToken(refresh));
    expect(getRefreshTokenExpiry().getTime()).toBeGreaterThan(Date.now());
  });
});

describe("desktop modules", () => {
  it("resolves open financeiro command for member", () => {
    const mod = resolveModuleFromText("Abra o analytics", "MEMBER");
    expect(mod?.id).toBe("analytics");
  });

  it("restricts automations to admin", () => {
    const memberModules = getModulesForRole("MEMBER");
    expect(memberModules.some((m) => m.id === "automations")).toBe(false);
    const adminModules = getModulesForRole("ADMIN");
    expect(adminModules.some((m) => m.id === "automations")).toBe(true);
  });
});
