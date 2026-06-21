"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Sparkles,
  LayoutDashboard,
  BookOpen,
  MessageSquare,
  Plug,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
  Database,
  GraduationCap,
  Lightbulb,
  Workflow,
  Shield,
  LogOut,
  Library,
  ShoppingBag,
} from "lucide-react";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { useChildrenAi } from "@/contexts/children-ai-context";
import type { Permission } from "@/lib/permissions";

type NavItem = {
  label: string;
  href: string;
  icon: React.FC<{ className?: string }>;
  permission?: Permission;
  ownerOnly?: boolean;
};

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard:read" },
  { label: "Biblioteca de IAs", href: "/dashboard/child-ai-library", icon: Library, permission: "ai:create" },
  { label: "Conectores", href: "/dashboard/connectors", icon: Database, permission: "dashboard:read" },
  { label: "Marketplace", href: "/dashboard/marketplace", icon: ShoppingBag, permission: "ai:create" },
  { label: "Chat", href: "/dashboard/chat", icon: MessageSquare, permission: "chat:use" },
  { label: "Conhecimento", href: "/dashboard/knowledge", icon: BookOpen, permission: "knowledge:read" },
  { label: "Universidade", href: "/dashboard/university", icon: GraduationCap, permission: "university:read" },
  { label: "Memória", href: "/dashboard/memory", icon: Database, permission: "memory:read" },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3, permission: "analytics:read" },
  { label: "Sugestões", href: "/dashboard/suggestions", icon: Lightbulb, permission: "suggestions:read" },
  { label: "Automações", href: "/dashboard/automations", icon: Workflow, permission: "automations:read" },
  { label: "Integrações", href: "/dashboard/integrations", icon: Plug, permission: "integrations:read" },
  { label: "Equipe", href: "/dashboard/team", icon: Users, permission: "team:read" },
  { label: "Segurança", href: "/dashboard/security", icon: Shield, permission: "security:read" },
  { label: "Configurações", href: "/dashboard/settings", icon: Settings, permission: "settings:read" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { activeChildAI, can, orgContext } = useChildrenAi();

  const visibleItems = navItems.filter((item) => {
    if (!item.permission) return true;
    return can(item.permission);
  });

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen bg-[#0d0d14] border-r border-white/5 transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className={cn(
        "flex items-center gap-3 p-4 border-b border-white/5",
        collapsed && "justify-center"
      )}>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: activeChildAI?.primaryColor ?? "linear-gradient(135deg, #6366f1, #8b5cf6)" }}
        >
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <span className="text-white font-bold text-sm block truncate">
              {activeChildAI?.name ?? "Minha IA"}
            </span>
            <span className="text-gray-500 text-xs">Painel do Cliente</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <div key={item.href}>
              <div className="flex items-center group relative">
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all flex-1",
                    isActive
                      ? "bg-purple-500/20 text-purple-300"
                      : "text-gray-400 hover:text-white hover:bg-white/5",
                    collapsed && "justify-center"
                  )}
                >
                  <item.icon
                    className={cn(
                      "w-5 h-5 flex-shrink-0 transition-colors",
                      isActive ? "text-purple-400" : "group-hover:text-white"
                    )}
                  />
                  {!collapsed && (
                    <span className="text-sm font-medium truncate flex-1">{item.label}</span>
                  )}
                  {isActive && (
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-purple-500 rounded-l-full" />
                  )}
                </Link>
                {collapsed && (
                  <div className="absolute left-full ml-2 px-2 py-1 bg-[#1a1a2e] text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 border border-white/10">
                    {item.label}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Role badge */}
      {!collapsed && orgContext && (
        <div className="mx-3 mb-2 px-3 py-2 bg-white/5 rounded-lg">
          <p className="text-gray-500 text-xs">Seu papel</p>
          <p className="text-white text-sm font-medium">{orgContext.roleLabel}</p>
        </div>
      )}

      {/* Upgrade banner */}
      {!collapsed && can("billing:read") && (
        <div className="m-3 p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-yellow-400" />
            <span className="text-white text-xs font-semibold">Plano Starter</span>
          </div>
          <p className="text-gray-500 text-xs mb-2">Faça upgrade para mais IAs e tokens.</p>
          <Link
            href="/dashboard/settings/billing"
            className="block w-full text-center text-xs bg-purple-600 hover:bg-purple-500 text-white py-1.5 rounded-lg transition font-medium"
          >
            Fazer Upgrade
          </Link>
        </div>
      )}

      {/* Logout Button */}
      <div className="p-3 border-t border-white/5">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className={cn(
            "flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Sair</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-[#1a1a2e] border border-white/10 rounded-full flex items-center justify-center text-gray-400 hover:text-white transition z-10"
      >
        {collapsed ? (
          <ChevronRight className="w-3 h-3" />
        ) : (
          <ChevronLeft className="w-3 h-3" />
        )}
      </button>
    </aside>
  );
}
