import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import {
  buildModuleUrl,
  getModulesForRole,
  resolveModuleFromText,
  type DesktopModule,
} from "@/lib/desktop/modules";
import { resolveMotherScreenFromText, parseWeatherWidgetData } from "@/lib/mother-screens/commands";
import { resolveAvatarCommandFromText, type AvatarMode } from "@/lib/avatar";

export type DesktopActionResult =
  | { type: "message"; text: string }
  | { type: "open_url"; url: string; label: string }
  | { type: "open_module"; path: string; label: string; url: string }
  | { type: "open_nexus"; url: string }
  | { type: "confirm"; text: string; pendingAction: Record<string, unknown> }
  | { type: "change_environment"; environmentId: string; reply: string; prompt?: string }
  | { type: "toggle_dashboard"; visible: boolean; reply: string }
  | { type: "show_widget"; widgetId: string; data?: Record<string, unknown>; reply: string }
  | { type: "switch_avatar"; mode: AvatarMode; reply: string };

export type ExecuteCommandInput = {
  message: string;
  organizationId: string;
  userId: string;
  role: string;
  deviceId?: string;
  orgSlug: string;
  baseUrl: string;
  confirmed?: boolean;
  modules?: DesktopModule[];
  nexusPath?: string;
  avatarMode?: AvatarMode;
};

export async function parseDesktopCommand(input: ExecuteCommandInput): Promise<DesktopActionResult> {
  const text = input.message.trim();
  const lower = text.toLowerCase();
  const nexusPath = input.nexusPath ?? "/dashboard";

  const avatarCmd = resolveAvatarCommandFromText(text, input.avatarMode ?? "orbital");
  if (avatarCmd.matched) {
    return {
      type: "switch_avatar",
      mode: avatarCmd.mode,
      reply: avatarCmd.reply,
    };
  }

  if (/abrir dashboard|mostrar dashboard|abrir painel|mostrar painel/i.test(lower)) {
    return {
      type: "toggle_dashboard",
      visible: true,
      reply: "Abrindo o painel do dashboard no lado direito.",
    };
  }
  if (/fechar dashboard|ocultar dashboard|fechar painel|ocultar painel/i.test(lower)) {
    return {
      type: "toggle_dashboard",
      visible: false,
      reply: "Fechando o painel do dashboard.",
    };
  }

  // Comandos de Ambiente Dinâmico
  if (/crie um ambiente|quero um ambiente|criar um ambiente|ambiente inspirado/i.test(lower)) {
    const prompt = text.replace(/athenas,\s*/i, "").replace(/crie um ambiente/i, "").replace(/quero um ambiente/i, "").replace(/criar um ambiente/i, "").trim();
    return {
      type: "change_environment",
      environmentId: "creative",
      prompt: prompt || "Ilha tecnológica",
      reply: "Entendido. Iniciando a geração do seu ambiente personalizado via Inteligência Artificial...",
    };
  }
  if (/praia|pôr do sol|mar/i.test(lower)) {
    return {
      type: "change_environment",
      environmentId: "praia",
      reply: "Alterando o ambiente para a Praia. Ajustando a iluminação e aplicando o fundo relaxante.",
    };
  }
  if (/escritório futurista|escritorio futurista|holograma/i.test(lower)) {
    return {
      type: "change_environment",
      environmentId: "escritorio",
      reply: "Configurando o Escritório Futurista. Ativando os hologramas e a interface corporativa avançada.",
    };
  }
  if (/academia|treino/i.test(lower)) {
    return {
      type: "change_environment",
      environmentId: "academia",
      reply: "Modo Academia ativado! Energizando a interface com gráficos de alta performance.",
    };
  }
  if (/centro de comando/i.test(lower)) {
    return {
      type: "change_environment",
      environmentId: "centro_comando",
      reply: "Acessando Centro de Comando. Conectando toda a infraestrutura do Nexus.",
    };
  }
  if (/sala de controle/i.test(lower)) {
    return {
      type: "change_environment",
      environmentId: "sala_controle",
      reply: "Estabilizando Sala de Controle Futurista. Carregando telemetria dos sistemas.",
    };
  }
  if (/nascer do sol|amanhecer/i.test(lower)) {
    return {
      type: "change_environment",
      environmentId: "nascer_sol",
      reply: "Bom dia! Aplicando o fundo do Nascer do Sol e suavizando o brilho.",
    };
  }
  if (/chuva|chovendo|chuvoso/i.test(lower)) {
    return {
      type: "change_environment",
      environmentId: "chuvoso",
      reply: "Ativando o ambiente Chuvoso. Iluminação reduzida com som de chuva simulado.",
    };
  }

  const resolvedScreen = resolveMotherScreenFromText(text);
  if (resolvedScreen) {
    const data =
      resolvedScreen.screenId === "weather"
        ? parseWeatherWidgetData(text)
        : resolvedScreen.data;
    return {
      type: "show_widget",
      widgetId: resolvedScreen.screenId,
      data,
      reply: `Carregando o painel de ${resolvedScreen.screen.name} na tela...`,
    };
  }

  if (/painel completo|modo nexus|abrir nexus|sistema completo/.test(lower)) {
    const url = buildModuleUrl(input.baseUrl, input.orgSlug, nexusPath);
    return { type: "open_nexus", url };
  }

  const module = resolveModuleFromText(text, input.role, input.modules);
  if (module) {
    const url = buildModuleUrl(input.baseUrl, input.orgSlug, module.path);
    return {
      type: "open_module",
      path: module.path,
      label: module.label,
      url,
    };
  }

  return { type: "message", text: "" };
}

export async function logDesktopAction(params: {
  organizationId: string;
  userId: string;
  deviceId?: string;
  action: string;
  intent?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  await db.desktopActionLog.create({
    data: {
      organizationId: params.organizationId,
      userId: params.userId,
      deviceId: params.deviceId,
      action: params.action,
      intent: params.intent,
      metadata: (params.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      ipAddress: params.ipAddress,
    },
  });
}

export function listDesktopCommands(role: string): Array<Pick<DesktopModule, "id" | "label" | "path">> {
  return getModulesForRole(role).map(({ id, label, path }) => ({ id, label, path }));
}
