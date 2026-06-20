export type AutomationTrigger =
  | "NEW_ENROLLMENT"
  | "INVOICE_DUE"
  | "ABSENCE_7_DAYS"
  | "NEW_CONVERSATION"
  | "CUSTOM";

export type Automation = {
  id: string;
  name: string;
  trigger: AutomationTrigger;
  triggerLabel: string;
  action: string;
  message: string;
  isActive: boolean;
  channel: string;
  createdAt: string;
};

export type AutomationMeta = {
  executionCount: number;
  lastExecutedAt: string | null;
  lastStatus?: "success" | "failed" | "skipped";
  lastError?: string | null;
};

export type AutomationContext = {
  channel?: "WEB" | "WHATSAPP" | "TELEGRAM" | "DESKTOP";
  phone?: string;
  conversationId?: string;
  phoneNumberId?: string;
  accessToken?: string;
};

export const TRIGGER_LABELS: Record<AutomationTrigger, string> = {
  NEW_ENROLLMENT: "Matrícula nova",
  INVOICE_DUE: "Boleto a vencer",
  ABSENCE_7_DAYS: "Aluno faltou 7 dias",
  NEW_CONVERSATION: "Nova conversa iniciada",
  CUSTOM: "Personalizado",
};

export const DEFAULT_AUTOMATIONS: Automation[] = [
  {
    id: "welcome-enrollment",
    name: "Boas-vindas — Matrícula",
    trigger: "NEW_ENROLLMENT",
    triggerLabel: TRIGGER_LABELS.NEW_ENROLLMENT,
    action: "Enviar mensagem de boas-vindas",
    message: "Olá! Bem-vindo(a) à nossa academia! Estou aqui para ajudar com treinos, planos e dúvidas. Como posso ajudar?",
    isActive: false,
    channel: "WhatsApp",
    createdAt: new Date().toISOString(),
  },
  {
    id: "invoice-reminder",
    name: "Lembrete de boleto",
    trigger: "INVOICE_DUE",
    triggerLabel: TRIGGER_LABELS.INVOICE_DUE,
    action: "Enviar lembrete de pagamento",
    message: "Olá! Seu boleto vence em breve. Posso ajudar com informações sobre pagamento ou renovação do plano.",
    isActive: false,
    channel: "WhatsApp",
    createdAt: new Date().toISOString(),
  },
  {
    id: "motivation-absence",
    name: "Mensagem motivacional",
    trigger: "ABSENCE_7_DAYS",
    triggerLabel: TRIGGER_LABELS.ABSENCE_7_DAYS,
    action: "Enviar mensagem motivacional",
    message: "Sentimos sua falta! Já faz uma semana que você não aparece. Que tal retomar os treinos? Estou aqui para montar um plano de volta.",
    isActive: false,
    channel: "WhatsApp",
    createdAt: new Date().toISOString(),
  },
  {
    id: "welcome-conversation",
    name: "Boas-vindas — Nova conversa",
    trigger: "NEW_CONVERSATION",
    triggerLabel: TRIGGER_LABELS.NEW_CONVERSATION,
    action: "Enviar mensagem de boas-vindas",
    message: "Olá! Sou sua assistente virtual. Como posso ajudar você hoje?",
    isActive: false,
    channel: "Web",
    createdAt: new Date().toISOString(),
  },
];

export function getAutomations(config: Record<string, unknown> | null): Automation[] {
  const stored = config?.automations as Automation[] | undefined;
  if (stored && stored.length > 0) return stored;
  return DEFAULT_AUTOMATIONS;
}

export function getAutomationMeta(
  config: Record<string, unknown> | null
): Record<string, AutomationMeta> {
  return (config?.automationMeta as Record<string, AutomationMeta>) ?? {};
}

export function withAutomationMeta(
  config: Record<string, unknown>,
  automationId: string,
  patch: Partial<AutomationMeta>
): Record<string, unknown> {
  const meta = getAutomationMeta(config);
  const current = meta[automationId] ?? {
    executionCount: 0,
    lastExecutedAt: null,
  };

  return {
    ...config,
    automationMeta: {
      ...meta,
      [automationId]: {
        ...current,
        ...patch,
        executionCount: patch.executionCount ?? current.executionCount,
      },
    },
  };
}
