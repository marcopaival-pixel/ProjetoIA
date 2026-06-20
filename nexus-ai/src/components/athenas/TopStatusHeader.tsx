"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Calendar, Clock, ShieldCheck, Activity } from "lucide-react";
import { format } from "date-fns";

interface TopStatusHeaderProps {
  state?: "listening" | "processing" | "speaking" | "calling_child" | "alert" | "offline";
}

export function TopStatusHeader({ state = "listening" }: TopStatusHeaderProps) {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getStatusText = () => {
    switch (state) {
      case "listening": return "ATIVO E ESCUTANDO";
      case "processing": return "PROCESSANDO DADOS...";
      case "speaking": return "SINTETIZANDO VOZ...";
      case "calling_child": return "DELEGANDO TAREFA...";
      case "alert": return "ALERTA DE SISTEMA";
      case "offline": return "SISTEMA OFFLINE";
      default: return "ATIVO E ESCUTANDO";
    }
  };

  return (
    <div className="w-full h-24 flex items-center justify-between px-8 relative z-20">
      
      {/* Title */}
      <div className="flex items-center gap-4">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold tracking-widest text-white flex items-center gap-2">
            ATHENAS
            <span className="text-[#00f0ff]">IA MÃE</span>
          </h1>
          <p className="text-[10px] text-gray-400 tracking-[0.2em] mt-1">O CÉREBRO DO SEU ECOSSISTEMA</p>
        </div>
      </div>

      {/* Central Waveform & Status */}
      <div className="flex-1 flex justify-center">
        <div className={cn(
          "glass-panel rounded-full px-8 py-2 flex items-center gap-6",
          state === "alert" && "border-red-500/50 bg-red-500/10",
          state === "offline" && "opacity-50"
        )}>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-gray-400 tracking-widest">ATHENAS ONLINE</span>
            <span className={cn(
              "text-xs font-bold tracking-wider",
              state === "alert" ? "text-red-400" : state === "offline" ? "text-gray-500" : "text-[#00f0ff]"
            )}>
              {getStatusText()}
            </span>
          </div>

          {/* Fake Waveform */}
          <div className="flex items-center gap-1 h-8">
            {Array.from({ length: 24 }).map((_, i) => (
              <div 
                key={i} 
                className={cn(
                  "w-1 rounded-full",
                  state === "alert" ? "bg-red-500" : state === "offline" ? "bg-gray-600" : "bg-[#00f0ff]"
                )}
                style={{
                  height: state === "offline" ? "4px" : `${Math.random() * 100}%`,
                  animation: state !== "offline" ? `waveform-particle ${0.5 + Math.random()}s infinite ease-in-out` : 'none',
                  animationDelay: `${Math.random()}s`
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right Stats */}
      <div className="flex items-center gap-8">
        <div className="flex flex-col gap-2 border-l border-white/10 pl-6">
          <div className="flex items-center gap-2 text-gray-400">
            <Calendar className="w-4 h-4" />
            <span className="text-xs tracking-wider">{format(time, "dd/MM/yyyy")}</span>
          </div>
          <div className="flex items-center gap-2 text-white">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-bold tracking-wider">{format(time, "HH:mm:ss")}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-l border-white/10 pl-6">
          <div className="flex items-center gap-2 text-gray-400">
            <Activity className="w-4 h-4" />
            <span className="text-xs tracking-wider uppercase">Sistema</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={cn(
              "text-sm font-bold tracking-wider",
              state === "alert" ? "text-red-500" : state === "offline" ? "text-gray-500" : "text-[#00f0ff]"
            )}>
              {state === "alert" ? "CRÍTICO" : state === "offline" ? "0%" : "100%"}
            </span>
            <div className="flex items-center gap-1">
              <div className={cn(
                "w-2 h-2 rounded-full",
                state === "alert" ? "bg-red-500 shadow-[0_0_5px_#ef4444]" : state === "offline" ? "bg-gray-600" : "bg-emerald-500 shadow-[0_0_5px_#10b981]"
              )}></div>
              <span className="text-[10px] text-emerald-500 uppercase">{state === "alert" ? "ALERTA" : state === "offline" ? "OFFLINE" : "ESTÁVEL"}</span>
            </div>
          </div>
        </div>

        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center border",
          state === "alert" ? "border-red-500/50 bg-red-500/10 text-red-500" : state === "offline" ? "border-gray-700 bg-gray-800 text-gray-500" : "border-[#00f0ff]/30 bg-[#00f0ff]/10 text-[#00f0ff]"
        )}>
          <ShieldCheck className="w-5 h-5" />
        </div>
      </div>

    </div>
  );
}
