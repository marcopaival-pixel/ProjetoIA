"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  Sparkles,
  Building2,
  CreditCard,
  BarChart3,
  Cpu,
  Shield,
  FileText,
  Settings,
  Package,
  Globe,
  AlertTriangle,
  Eye,
  History,
  Activity,
  DollarSign,
  Database,
  KeyRound,
} from "lucide-react";
import { signOut } from "next-auth/react";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const navSections: NavSection[] = [
  {
    title: "CENTRAL NEXUS",
    items: [
      { label: "Visão Geral", href: "/admin", icon: BarChart3 },
      { label: "IA Mãe Athenas", href: "/admin/nexus/mother-ai", icon: Sparkles },
      { label: "Monitoramento", href: "/admin/usage", icon: Activity },
    ],
  },
  {
    title: "CLIENTES",
    items: [
      { label: "Empresas", href: "/admin/organizations", icon: Building2 },
      { label: "Assinaturas", href: "/admin/subscriptions", icon: CreditCard },
      { label: "Planos", href: "/admin/plans", icon: Package },
    ],
  },
  {
    title: "ACESSO ADMINISTRATIVO",
    items: [
      { label: "Entrar como Cliente", href: "/admin/admin-access", icon: Eye },
      { label: "Histórico de Acessos", href: "/admin/admin-access/history", icon: History },
      { label: "Auditoria", href: "/admin/admin-access/audit", icon: Shield },
    ],
  },
  {
    title: "FINANCEIRO",
    items: [
      { label: "Receita", href: "/admin/financial?tab=receita", icon: DollarSign },
      { label: "Cobranças", href: "/admin/financial?tab=cobrancas", icon: BarChart3 },
    ],
  },
  {
    title: "SEGURANÇA",
    items: [
      { label: "MFA / 2FA", href: "/admin/security", icon: KeyRound },
      { label: "Logs", href: "/admin/logs", icon: FileText },
      { label: "Alertas", href: "/admin/alerts", icon: AlertTriangle },
    ],
  },
  {
    title: "CONFIGURAÇÕES GLOBAIS",
    items: [
      { label: "Sistema", href: "/admin/settings", icon: Settings },
      { label: "Integrações", href: "/admin/integrations", icon: Cpu },
    ],
  },
];

function navItemMatches(pathname: string, href: string): boolean {
  const [path] = href.split("?");
  if (pathname === path) return true;
  if (path === "/admin") return false;
  return pathname.startsWith(`${path}/`);
}

function resolveActiveHref(pathname: string, items: NavItem[]): string | null {
  const matches = items.filter((item) => navItemMatches(pathname, item.href));
  if (!matches.length) return null;
  return matches.reduce((best, item) => {
    const bestPath = best.href.split("?")[0];
    const itemPath = item.href.split("?")[0];
    return itemPath.length > bestPath.length ? item : best;
  }).href;
}

export function AdminSidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab");

  const allItems = useMemo(() => navSections.flatMap((section) => section.items), []);
  const activeHref = useMemo(
    () => resolveActiveHref(pathname, allItems),
    [pathname, allItems]
  );

  if (pathname.startsWith("/admin/nexus")) return null;

  return (
    <aside className="w-64 flex flex-col h-screen bg-[#0a0a10] border-r border-white/5">
      <div className="flex items-center gap-3 p-5 border-b border-white/5">
        <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-red-400" />
        </div>
        <div>
          <div className="text-white font-bold text-sm">Central Nexus</div>
          <div className="text-red-400 text-xs font-medium">Super Administrador</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-4">
        {navSections.map((section) => (
          <div key={section.title}>
            <div className="px-3 py-1 text-[10px] font-semibold tracking-wider text-gray-600">
              {section.title}
            </div>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const [itemPath, itemQuery] = item.href.split("?");
                let isActive = false;
                
                if (itemQuery) {
                  const params = new URLSearchParams(itemQuery);
                  const itemTab = params.get("tab");
                  isActive = pathname === itemPath && (currentTab === itemTab || (!currentTab && itemTab === "receita"));
                } else {
                  if (itemPath === "/admin/financial") {
                    isActive = pathname === itemPath && (!currentTab || currentTab === "receita");
                  } else {
                    isActive = item.href === activeHref;
                  }
                }
                return (
                  <Link
                    key={`${section.title}-${item.href}-${item.label}`}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg transition text-sm",
                      isActive
                        ? "bg-red-500/15 text-red-300"
                        : "text-gray-400 hover:text-white hover:bg-white/5"
                    )}
                  >
                    <item.icon
                      className={cn("w-4 h-4 flex-shrink-0", isActive && "text-red-400")}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/5 space-y-1">
        <p className="text-[10px] text-gray-600 px-2 leading-relaxed">
          O Super Administrador acessa ambientes de clientes somente via Acesso Administrativo.
        </p>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-2 text-xs text-red-500/70 hover:text-red-400 transition px-2 py-2 w-full text-left"
        >
          Sair do Sistema
        </button>
      </div>
    </aside>
  );
}
