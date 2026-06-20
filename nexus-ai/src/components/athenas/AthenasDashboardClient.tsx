"use client";

import React, { useState } from "react";
import { SideNavigation } from "./SideNavigation";
import { TopStatusHeader } from "./TopStatusHeader";
import { OrbitalCore, AthenasState } from "./OrbitalCore";
import { SystemActivityPanel } from "./SystemActivityPanel";
import { BottomCommandBar } from "./BottomCommandBar";
import { Mic, Activity, BrainCircuit, Users, BarChart3, Database } from "lucide-react";

import { ChildAIsPanel } from "./ChildAIsPanel";

export function AthenasDashboardLayout({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AthenasState>("listening");

  return (
    <div className="min-h-screen bg-[#050b14] overflow-hidden flex flex-col relative font-sans text-white">
      {/* Background Cyber grid/glow */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(0,240,255,0.05)_0,rgba(5,11,20,1)_50%)] pointer-events-none"></div>
      <div className="absolute inset-0 z-0 bg-transparent opacity-20 mix-blend-overlay pointer-events-none"></div>

      {/* DESKTOP & TABLET LAYOUT */}
      <div className="hidden md:flex flex-col h-screen relative z-10">
        <TopStatusHeader state={state} />

        <div className="flex-1 flex overflow-hidden">
          <SideNavigation />
          
          <div className="flex-1 relative flex overflow-hidden">
            {/* Central Area: Renders the current route page */}
            {children}
          </div>

          <SystemActivityPanel />
        </div>

        <BottomCommandBar state={state} onStateChange={setState} />
      </div>

      {/* MOBILE LAYOUT (KPIs, Chat, Notificações - Sem Orbital) */}
      <div className="md:hidden flex flex-col min-h-screen relative z-10 p-4">
        
        {/* Mobile Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold tracking-widest text-white flex items-center gap-2">
              ATHENAS <span className="text-[#00f0ff]">IA</span>
            </h1>
            <span className="text-[10px] text-[#00f0ff]">SISTEMA {state === "offline" ? "OFFLINE" : "ESTÁVEL"}</span>
          </div>
          <div className="w-10 h-10 rounded-full border border-[#00f0ff]/30 flex items-center justify-center bg-[#00f0ff]/10">
            <Activity className="w-5 h-5 text-[#00f0ff]" />
          </div>
        </div>

        {/* Mobile KPIs */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="glass-panel p-4 rounded-xl flex flex-col items-center justify-center">
            <Users className="w-5 h-5 text-[#00f0ff] mb-2" />
            <div className="text-2xl font-bold">12</div>
            <div className="text-[10px] text-gray-400 tracking-wider">IAs FILHAS</div>
          </div>
          <div className="glass-panel p-4 rounded-xl flex flex-col items-center justify-center">
            <Database className="w-5 h-5 text-[#00f0ff] mb-2" />
            <div className="text-2xl font-bold">78%</div>
            <div className="text-[10px] text-gray-400 tracking-wider">MEMÓRIA</div>
          </div>
          <div className="glass-panel p-4 rounded-xl flex flex-col items-center justify-center">
            <BarChart3 className="w-5 h-5 text-[#00f0ff] mb-2" />
            <div className="text-2xl font-bold">128</div>
            <div className="text-[10px] text-gray-400 tracking-wider">AUTOMAÇÕES</div>
          </div>
          <div className="glass-panel p-4 rounded-xl flex flex-col items-center justify-center">
            <BrainCircuit className="w-5 h-5 text-[#00f0ff] mb-2" />
            <div className="text-2xl font-bold text-[#00f0ff]">ATIVO</div>
            <div className="text-[10px] text-gray-400 tracking-wider">APRENDIZADO</div>
          </div>
        </div>

        {/* Mobile Feed */}
        <div className="flex-1 glass-panel rounded-xl p-4 flex flex-col mb-4 overflow-hidden">
          <h3 className="text-xs tracking-wider font-medium text-white mb-4">ATIVIDADE RECENTE</h3>
          <div className="flex-1 overflow-y-auto space-y-4">
            <div className="text-xs text-gray-300">
              <span className="text-[#00f0ff] mr-2">17:25</span> Comando de voz recebido. Analisando desempenho...
            </div>
            <div className="text-xs text-gray-300">
              <span className="text-gray-500 mr-2">17:24</span> 12 IA Filhas sincronizadas.
            </div>
            <div className="text-xs text-gray-300">
              <span className="text-gray-500 mr-2">17:23</span> Relatório gerado.
            </div>
          </div>
        </div>

        {/* Mobile Input */}
        <div className="glass-panel rounded-full flex items-center px-4 py-2 mt-auto">
          <input 
            type="text" 
            placeholder="Diga um comando..." 
            className="flex-1 bg-transparent border-none outline-none text-white text-sm"
          />
          <button className="w-10 h-10 rounded-full bg-[#00f0ff] flex items-center justify-center text-[#050b14] shadow-[0_0_15px_#00f0ff]">
            <Mic className="w-5 h-5" />
          </button>
        </div>

      </div>
    </div>
  );
}
