import { describe, it, expect, vi, beforeEach } from "vitest";
import type { OrgContext } from "@/lib/org";

const dbMock = vi.hoisted(() => ({
  organization: {
    findUnique: vi.fn(),
  },
  adminAccessSession: {
    updateMany: vi.fn(),
    create: vi.fn(),
  },
  adminAuditLog: {
    create: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({ db: dbMock }));

import { startAdminAccess } from "@/lib/admin-access";
import { assertCanWrite } from "@/lib/org";
import {
  assertNotSensitiveAdminAction,
  validateMaintenanceReason,
} from "@/lib/admin-access-policy";

describe("fluxo Acesso Administrativo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMock.organization.findUnique.mockResolvedValue({
      id: "org-1",
      name: "Academia Corpo Forte",
      isActive: true,
    });
    dbMock.adminAccessSession.updateMany.mockResolvedValue({ count: 0 });
    dbMock.adminAccessSession.create.mockResolvedValue({
      id: "sess-1",
      organizationId: "org-1",
      mode: "MAINTENANCE",
      startedAt: new Date(),
      organization: { name: "Academia Corpo Forte" },
    });
    dbMock.adminAuditLog.create.mockResolvedValue({ id: "log-1" });
  });

  it("inicia sessão MAINTENANCE com motivo válido", async () => {
    const session = await startAdminAccess({
      adminUserId: "admin-1",
      organizationId: "org-1",
      mode: "MAINTENANCE",
      reason: "Corrigir integração WhatsApp desconectada",
      ipAddress: "192.168.1.1",
    });

    expect(session.id).toBe("sess-1");
    expect(dbMock.adminAuditLog.create).toHaveBeenCalled();
  });

  it("rejeita MAINTENANCE sem motivo suficiente", async () => {
    await expect(
      startAdminAccess({
        adminUserId: "admin-1",
        organizationId: "org-1",
        mode: "MAINTENANCE",
        reason: "curto",
      })
    ).rejects.toThrow("REASON_REQUIRED");
  });

  it("VIEW bloqueia mutações; MAINTENANCE bloqueia billing", () => {
    const viewCtx: OrgContext = {
      organizationId: "org-1",
      userId: "admin-1",
      role: "VIEWER",
      childAIId: null,
      adminAccess: {
        sessionId: "sess-view",
        mode: "VIEW",
        organizationName: "Academia Corpo Forte",
      },
    };

    const maintenanceCtx: OrgContext = {
      ...viewCtx,
      role: "OWNER",
      adminAccess: { ...viewCtx.adminAccess!, mode: "MAINTENANCE" },
    };

    expect(() => assertCanWrite(viewCtx)).toThrow();
    expect(() => assertCanWrite(maintenanceCtx)).not.toThrow();
    expect(() => assertNotSensitiveAdminAction(maintenanceCtx, "BILLING")).toThrow();
    expect(validateMaintenanceReason("VIEW").valid).toBe(true);
  });
});
