import type { AdminAccessMode } from "@prisma/client";
import type { OrgContext } from "@/lib/org";

export type SensitiveAdminAction =
  | "BILLING"
  | "ORG_DELETE"
  | "PASSWORD_RESET"
  | "API_KEY_CREATE"
  | "SUBSCRIPTION_CHANGE";

export const SENSITIVE_ACTION_LABELS: Record<SensitiveAdminAction, string> = {
  BILLING: "Cobrança e planos não podem ser alterados via Acesso Administrativo.",
  ORG_DELETE: "Exclusão de organização não permitida via Acesso Administrativo.",
  PASSWORD_RESET: "Alteração de senha não permitida via Acesso Administrativo.",
  API_KEY_CREATE: "Criação ou rotação de chaves de API não permitida via Acesso Administrativo.",
  SUBSCRIPTION_CHANGE: "Alteração de assinatura não permitida via Acesso Administrativo.",
};

export class AdminAccessSensitiveActionError extends Error {
  action: SensitiveAdminAction;

  constructor(action: SensitiveAdminAction) {
    super(SENSITIVE_ACTION_LABELS[action]);
    this.name = "AdminAccessSensitiveActionError";
    this.action = action;
  }
}

export function assertNotSensitiveAdminAction(
  ctx: Pick<OrgContext, "adminAccess">,
  action: SensitiveAdminAction
): void {
  if (!ctx.adminAccess) return;
  throw new AdminAccessSensitiveActionError(action);
}

export function validateMaintenanceReason(
  mode: AdminAccessMode,
  reason?: string | null
): { valid: true } | { valid: false; error: string } {
  if (mode !== "MAINTENANCE") return { valid: true };
  if (!reason || reason.trim().length < 10) {
    return {
      valid: false,
      error: "Informe o motivo da manutenção (mínimo 10 caracteres)",
    };
  }
  return { valid: true };
}

export function isIntegrationApiKeyPanel(panelId: string): boolean {
  return ["rest_api", "crm", "widget", "webhook"].includes(panelId);
}

export function createsApiCredentials(panelId: string, config?: Record<string, unknown>): boolean {
  if (isIntegrationApiKeyPanel(panelId)) return true;
  return !!(config?.apiKey || config?.widgetKey);
}
