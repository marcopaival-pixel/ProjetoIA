import { describe, it, expect } from "vitest";
import {
  assertNotSensitiveAdminAction,
  validateMaintenanceReason,
  createsApiCredentials,
  isIntegrationApiKeyPanel,
  AdminAccessSensitiveActionError,
  SENSITIVE_ACTION_LABELS,
} from "@/lib/admin-access-policy";
import { assertCanWrite, AdminAccessReadOnlyError, type OrgContext } from "@/lib/org";

const adminCtx: OrgContext = {
  organizationId: "org-1",
  userId: "admin-1",
  role: "OWNER",
  childAIId: null,
  adminAccess: {
    sessionId: "session-1",
    mode: "MAINTENANCE",
    organizationName: "Academia Teste",
  },
};

const viewCtx: OrgContext = {
  ...adminCtx,
  role: "VIEWER",
  adminAccess: { ...adminCtx.adminAccess!, mode: "VIEW" },
};

const normalCtx: OrgContext = {
  organizationId: "org-1",
  userId: "user-1",
  role: "OWNER",
  childAIId: null,
};

describe("validateMaintenanceReason", () => {
  it("aceita VIEW sem motivo", () => {
    expect(validateMaintenanceReason("VIEW")).toEqual({ valid: true });
  });

  it("rejeita MAINTENANCE sem motivo", () => {
    const result = validateMaintenanceReason("MAINTENANCE");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("10 caracteres");
    }
  });

  it("rejeita motivo curto", () => {
    const result = validateMaintenanceReason("MAINTENANCE", "curto");
    expect(result.valid).toBe(false);
  });

  it("aceita motivo válido", () => {
    expect(
      validateMaintenanceReason(
        "MAINTENANCE",
        "Corrigir integração WhatsApp desconectada"
      )
    ).toEqual({ valid: true });
  });
});

describe("assertNotSensitiveAdminAction", () => {
  it("não bloqueia usuário normal", () => {
    expect(() => assertNotSensitiveAdminAction(normalCtx, "BILLING")).not.toThrow();
  });

  it("bloqueia billing em sessão administrativa", () => {
    expect(() => assertNotSensitiveAdminAction(adminCtx, "BILLING")).toThrow(
      AdminAccessSensitiveActionError
    );
  });

  it("bloqueia exclusão de org em sessão administrativa", () => {
    expect(() => assertNotSensitiveAdminAction(viewCtx, "ORG_DELETE")).toThrow(
      SENSITIVE_ACTION_LABELS.ORG_DELETE
    );
  });
});

describe("assertCanWrite", () => {
  it("permite escrita em MAINTENANCE", () => {
    expect(() => assertCanWrite(adminCtx)).not.toThrow();
  });

  it("bloqueia escrita em VIEW", () => {
    expect(() => assertCanWrite(viewCtx)).toThrow(AdminAccessReadOnlyError);
  });

  it("bloqueia escrita com inadimplência", () => {
    const delinquentCtx: OrgContext = {
      organizationId: "org-1",
      userId: "user-1",
      role: "OWNER",
      childAIId: null,
      subscriptionState: "PAST_DUE",
    };

    expect(() => assertCanWrite(delinquentCtx)).toThrow();
  });
});

describe("integration api key detection", () => {
  it("identifica painéis que geram credenciais", () => {
    expect(isIntegrationApiKeyPanel("rest_api")).toBe(true);
    expect(isIntegrationApiKeyPanel("whatsapp")).toBe(false);
  });

  it("detecta config com apiKey", () => {
    expect(createsApiCredentials("whatsapp", { apiKey: "secret" })).toBe(true);
  });
});
