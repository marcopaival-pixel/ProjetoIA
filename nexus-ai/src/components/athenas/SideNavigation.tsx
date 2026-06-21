"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  LayoutGrid, Users, BarChart2, Zap, Database, Shield, GraduationCap, Settings,
  Bot, Crosshair, Target, MessageSquare, Lightbulb, Beaker, FileText, BookOpen, TrendingUp, LogOut, Sparkles, ShoppingBag, Waypoints, Activity, LayoutTemplate
} from "lucide-react";

export function SideNavigation() {
  const pathname = usePathname();

  const MENU_ITEMS = [
    { id: "overview", label: "VISÃO GERAL", href: "/admin/nexus", icon: LayoutGrid },
    { id: "operations_center", label: "CENTRO DE OPERAÇÕES", href: "/admin/nexus/operations-center", icon: Activity },
    { id: "mother_ai", label: "IA MÃE", href: "/admin/nexus/mother-ai", icon: Sparkles },
    { id: "mother_screens", label: "BIBLIOTECA DE TELAS", href: "/admin/nexus/mother-ai/screens", icon: LayoutTemplate },
    { id: "child_ais", label: "IA FILHAS", href: "/admin/nexus/child-ais", icon: Users },
    { id: "agents", label: "AGENTES", href: "/admin/nexus/agents", icon: Bot },
    { id: "audit", label: "AUDITORIA", href: "/admin/nexus/audit", icon: Shield },
    { id: "gateway", label: "GATEWAY NEXUS", href: "/admin/nexus/gateway", icon: Waypoints },
    { id: "automations", label: "AUTOMAÇÕES", href: "/admin/nexus/automations", icon: Zap },
    { id: "consulting", label: "CONSULTORIA", href: "/admin/nexus/consulting", icon: FileText },
    { id: "evolution", label: "EVOLUÇÃO", href: "/admin/nexus/evolution", icon: TrendingUp },
    { id: "innovation", label: "INOVAÇÃO", href: "/admin/nexus/innovation", icon: Lightbulb },
    { id: "global_memory", label: "GLOBAL MEMORY", href: "/admin/nexus/global-memory", icon: Database },
    { id: "specializations", label: "ESPECIALIZAÇÕES", href: "/admin/nexus/specializations", icon: Beaker },
    { id: "marketplace", label: "MARKETPLACE", href: "/admin/nexus/marketplace", icon: ShoppingBag },
    { id: "knowledge", label: "BIBLIOTECA GLOBAL", href: "/admin/nexus/knowledge", icon: BookOpen },
    { id: "lab", label: "INOVAÇÃO LAB", href: "/admin/nexus/lab", icon: Lightbulb },
    { id: "command_room", label: "SALA DE COMANDO", href: "/admin/nexus/command-room", icon: MessageSquare },
    { id: "training", label: "UNIVERSIDADE GLOBAL", href: "/admin/nexus/training", icon: GraduationCap },
    { id: "war_room", label: "SALA DE GUERRA", href: "/admin/nexus/war-room", icon: Crosshair },
    { id: "settings", label: "CONFIGURAÇÕES", href: "/admin/nexus/settings", icon: Settings },
  ];

  return (
    <div className="w-64 h-full flex flex-col glass-panel border-r-0 rounded-r-2xl overflow-hidden py-4 relative z-20">
      <div className="px-5 mb-2">
        <h2 className="text-[9px] font-bold text-[#00f0ff]/50 tracking-widest mb-1">PAINEL ATHENAS</h2>
      </div>

      <nav className="flex-1 space-y-[1px] overflow-y-auto custom-scrollbar">
        {MENU_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href === "/admin/nexus/mother-ai" && pathname.startsWith("/admin/nexus/mother-ai") && !pathname.startsWith("/admin/nexus/mother-ai/screens")) ||
            (item.href === "/admin/nexus/mother-ai/screens" && pathname.startsWith("/admin/nexus/mother-ai/screens"));
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "w-full flex items-center gap-2.5 px-5 py-1.5 text-[10px] tracking-wider transition-all border-l-2",
                isActive 
                  ? "border-[#00f0ff] bg-[#00f0ff]/10 text-white font-bold shadow-[inset_4px_0_10px_rgba(0,240,255,0.1)]" 
                  : "border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5 font-medium"
              )}
            >
              <item.icon className={cn("w-3 h-3", isActive ? "text-[#00f0ff]" : "text-gray-500")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Capacity Indicator - Compact Version */}
      <div className="px-5 mt-2">
        <h2 className="text-[8px] font-bold text-[#00f0ff]/40 tracking-widest mb-2 uppercase text-center border-t border-white/5 pt-3">Athenas Status</h2>
        
        <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
          {/* Circular Progress */}
          <svg className="absolute w-full h-full transform -rotate-90">
            <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(0, 240, 255, 0.1)" strokeWidth="2.5" />
            <circle 
              cx="32" cy="32" r="28" 
              fill="none" 
              stroke="#00f0ff" 
              strokeWidth="2.5" 
              strokeDasharray="175" 
              strokeDashoffset="0" 
              className="drop-shadow-[0_0_4px_rgba(0,240,255,0.8)]"
            />
          </svg>
          <div className="text-center">
            <div className="text-xs font-bold text-white">100%</div>
          </div>
        </div>
        
        <div className="text-center mt-1">
          <div className="text-[8px] text-[#00f0ff] font-medium tracking-widest">DESEMPENHO MÁXIMO</div>
        </div>
      </div>

      {/* Return to Superadmin Dashboard */}
      <div className="px-5 mt-3 mb-1">
        <Link 
          href="/dashboard"
          className="flex items-center justify-center gap-1.5 w-full py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors border border-white/5 text-[9px] font-bold tracking-widest uppercase"
        >
          <LogOut className="w-3 h-3" />
          Sair da Athenas
        </Link>
      </div>
    </div>
  );
}
