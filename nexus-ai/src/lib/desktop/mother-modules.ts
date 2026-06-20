import type { DesktopModule } from "@/lib/desktop/modules";

export const MOTHER_DESKTOP_MODULES: DesktopModule[] = [
  {
    id: "admin",
    label: "Admin",
    path: "/admin",
    aliases: ["admin", "painel admin", "administracao", "administração"],
  },
  {
    id: "mother-ai",
    label: "IA Mãe",
    path: "/admin/nexus/mother-ai",
    aliases: ["ia mae", "ia mãe", "mother ai", "athenas mae", "athenas mãe"],
  },
  {
    id: "gateway",
    label: "Gateway",
    path: "/admin/nexus/gateway",
    aliases: ["gateway", "nexus gateway"],
  },
  {
    id: "war-room",
    label: "War Room",
    path: "/admin/nexus/war-room",
    aliases: ["war room", "sala de guerra"],
  },
  {
    id: "child-ais",
    label: "IAs Filhas",
    path: "/admin/nexus/child-ais",
    aliases: ["ias filhas", "filhas"],
  },
  {
    id: "organizations",
    label: "Organizações",
    path: "/admin/organizations",
    aliases: ["organizacoes", "organizações", "tenants", "clientes"],
  },
  {
    id: "settings",
    label: "Configurações",
    path: "/admin/settings",
    aliases: ["configuracoes", "configurações", "settings"],
  },
];

export function getMotherModulesForRole(_role: string): DesktopModule[] {
  return MOTHER_DESKTOP_MODULES;
}
