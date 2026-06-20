export type DesktopModule = {
  id: string;
  label: string;
  path: string;
  aliases: string[];
  minRole?: "VIEWER" | "MEMBER" | "ADMIN" | "OWNER";
};

export const DESKTOP_MODULES: DesktopModule[] = [
  {
    id: "dashboard",
    label: "Painel",
    path: "/dashboard",
    aliases: ["painel", "dashboard", "inicio", "início", "home"],
  },
  {
    id: "chat",
    label: "Chat",
    path: "/dashboard/chat",
    aliases: ["chat", "conversa", "assistente"],
  },
  {
    id: "analytics",
    label: "Analytics",
    path: "/dashboard/analytics",
    aliases: ["analytics", "analitico", "analítico", "relatorios", "relatórios", "metricas", "métricas"],
    minRole: "MEMBER",
  },
  {
    id: "knowledge",
    label: "Conhecimento",
    path: "/dashboard/knowledge",
    aliases: ["conhecimento", "biblioteca", "documentos"],
    minRole: "MEMBER",
  },
  {
    id: "memory",
    label: "Memória",
    path: "/dashboard/memory",
    aliases: ["memoria", "memória"],
    minRole: "MEMBER",
  },
  {
    id: "automations",
    label: "Automações",
    path: "/dashboard/automations",
    aliases: ["automacoes", "automações", "automacao", "automação"],
    minRole: "ADMIN",
  },
  {
    id: "integrations",
    label: "Integrações",
    path: "/dashboard/integrations",
    aliases: ["integracoes", "integrações"],
    minRole: "ADMIN",
  },
  {
    id: "team",
    label: "Equipe",
    path: "/dashboard/team",
    aliases: ["equipe", "time", "usuarios", "usuários"],
    minRole: "ADMIN",
  },
  {
    id: "settings",
    label: "Configurações",
    path: "/dashboard/settings",
    aliases: ["configuracoes", "configurações", "settings", "ajustes"],
    minRole: "ADMIN",
  },
  {
    id: "children-ai",
    label: "IAs Filhas",
    path: "/dashboard/children-ai",
    aliases: ["ias filhas", "filhas", "child ai"],
    minRole: "MEMBER",
  },
  {
    id: "consumption",
    label: "Consumo",
    path: "/dashboard/consumption",
    aliases: ["consumo", "creditos", "créditos", "uso"],
    minRole: "MEMBER",
  },
];

const ROLE_RANK: Record<string, number> = {
  VIEWER: 0,
  MEMBER: 1,
  ADMIN: 2,
  OWNER: 3,
};

export function getModulesForRole(role: string): DesktopModule[] {
  const rank = ROLE_RANK[role] ?? 0;
  return DESKTOP_MODULES.filter((mod) => {
    if (!mod.minRole) return true;
    return rank >= (ROLE_RANK[mod.minRole] ?? 0);
  });
}

export function resolveModuleFromText(
  text: string,
  role: string,
  modules?: DesktopModule[]
): DesktopModule | null {
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  const openMatch = normalized.match(/(?:abra|abrir|acessar|ir para|mostre|mostrar)\s+(?:o\s+|a\s+)?(.+)/);
  const target = openMatch?.[1]?.trim() ?? normalized;

  const resolvedModules = modules ?? getModulesForRole(role);
  for (const mod of resolvedModules) {
    if (mod.aliases.some((alias) => target.includes(alias) || alias.includes(target))) {
      return mod;
    }
  }
  return null;
}

export function buildModuleUrl(baseUrl: string, orgSlug: string, modulePath: string): string {
  const base = baseUrl.replace(/\/$/, "");
  return `${base}${modulePath}`;
}
