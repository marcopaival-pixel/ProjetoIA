"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { BrainCircuit, Activity, ChevronRight, ActivitySquare, ShieldCheck, Database } from "lucide-react";

interface SystemActivityPanelProps {
  className?: string;
}

export function SystemActivityPanel({ className }: SystemActivityPanelProps) {
  const onlineAIs = [
    { id: 1, name: "ATHENA GYM AI", desc: "IA PARA ACADEMIAS", active: true },
    { id: 2, name: "MEDCORE AI", desc: "IA PARA CLÍNICAS", active: true },
    { id: 3, name: "HOTEL AI", desc: "IA PARA HOTÉIS", active: true },
    { id: 4, name: "FARM AI", desc: "IA PARA FAZENDAS", active: true },
    { id: 5, name: "JURIS AI", desc: "IA PARA ADVOCACIA", active: true },
  ];

  const activities = [
    { id: 1, time: "17:25", title: "Comando de voz recebido", desc: "Analisar desempenho das academias", icon: BrainCircuit, active: true },
    { id: 2, time: "17:24", title: "Dados sincronizados", desc: "12 IA Filhas atualizadas", icon: Database, active: false },
    { id: 3, time: "17:23", title: "Relatório gerado", desc: "Financeiro geral do sistema", icon: ActivitySquare, active: false },
  ];

  return (
    <div className={cn("w-80 h-full flex flex-col gap-6 relative z-20 py-6 pr-6", className)}>
      
      {/* IA Filhas Online */}
      <div className="glass-panel rounded-2xl p-4 flex-1 flex flex-col min-h-0">
        <h3 className="text-sm tracking-wider font-medium text-white mb-4">IA FILHAS ONLINE</h3>
        
        <div className="flex-1 overflow-y-auto pr-2 space-y-3">
          {onlineAIs.map(ai => (
            <div key={ai.id} className="flex items-center gap-3 p-3 rounded-lg border border-white/5 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer group">
              <div className="w-10 h-10 rounded-md bg-[#00f0ff]/10 border border-[#00f0ff]/30 flex items-center justify-center text-[#00f0ff]">
                <Activity className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold text-white tracking-wider">{ai.name}</div>
                <div className="text-[10px] text-gray-400">{ai.desc}</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_5px_#10b981]"></div>
                <span className="text-[10px] text-emerald-500">ONLINE</span>
              </div>
            </div>
          ))}
        </div>
        
        <button className="mt-4 text-[10px] tracking-widest text-[#00f0ff] hover:text-white transition-colors flex items-center gap-1 w-full justify-between">
          <span>VER TODAS</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Atividade Athenas */}
      <div className="glass-panel rounded-2xl p-4 h-[40%] flex flex-col">
        <h3 className="text-sm tracking-wider font-medium text-white mb-4">ATIVIDADE ATHENAS</h3>
        
        <div className="flex-1 overflow-y-auto pr-2 space-y-4">
          {activities.map((act, index) => (
            <div key={act.id} className="relative pl-4 border-l-2 border-[#00f0ff]/20">
              {/* Timeline dot */}
              <div className={cn(
                "absolute -left-[5px] top-1 w-2 h-2 rounded-full",
                act.active ? "bg-[#00f0ff] shadow-[0_0_5px_#00f0ff]" : "bg-gray-600"
              )}></div>
              
              <div className={cn("text-[10px] font-bold mb-1", act.active ? "text-[#00f0ff]" : "text-gray-500")}>{act.time}</div>
              <div className="flex gap-2 items-start">
                {act.active && (
                  <div className="mt-1">
                    <act.icon className="w-4 h-4 text-[#00f0ff]" />
                  </div>
                )}
                <div>
                  <div className={cn("text-xs font-medium", act.active ? "text-white" : "text-gray-300")}>{act.title}</div>
                  <div className="text-[10px] text-gray-400 mt-1">{act.desc}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
