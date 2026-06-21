"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { Mic, Search, Send } from "lucide-react";

interface BottomCommandBarProps {
  state?: "listening" | "processing" | "speaking" | "calling_child" | "alert" | "offline";
  onStateChange?: (state: "listening" | "processing" | "speaking" | "calling_child" | "alert" | "offline") => void;
  onCommand?: (text: string) => boolean;
}

export function BottomCommandBar({ state = "listening", onStateChange, onCommand }: BottomCommandBarProps) {
  const [command, setCommand] = useState("");
  const isAlert = state === "alert";

  const metrics = [
    { label: "IA FILHAS", value: "12", subtext: "CONECTADAS" },
    { label: "USUÁRIOS", value: "3.254", subtext: "ATIVOS" },
    { label: "AUTOMAÇÕES", value: "128", subtext: "EXECUTANDO" },
    { label: "ANÁLISES", value: "7.842", subtext: "HOJE" },
    { label: "MEMÓRIA", value: "78%", subtext: "UTILIZADA" },
    { label: "APRENDIZADO", value: "ATIVO", subtext: "EVOLUINDO" },
  ];

  return (
    <div className="w-full flex flex-col items-center gap-6 pb-8 relative z-20">
      
      {/* Metrics Row */}
      <div className="flex items-center gap-12 px-8 py-4">
        {metrics.map((metric, i) => (
          <div key={i} className="flex flex-col items-center">
            <span className="text-[10px] text-gray-400 tracking-widest">{metric.label}</span>
            <span className={cn(
              "text-2xl font-bold tracking-wider my-1",
              isAlert ? "text-red-400" : "text-[#00f0ff]"
            )}>{metric.value}</span>
            <span className="text-[10px] text-[#00f0ff]/60 tracking-widest">{metric.subtext}</span>
          </div>
        ))}
      </div>

      {/* Voice Command Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (command.trim()) {
            const trimmed = command.trim();
            if (!onCommand?.(trimmed)) {
              window.dispatchEvent(new CustomEvent("nexus-ai-open-command", { detail: trimmed }));
            }
            setCommand("");
          } else {
            window.dispatchEvent(new CustomEvent("nexus-ai-open-command", { detail: " " }));
          }
        }}
        className={cn(
          "relative w-[800px] max-w-full glass-panel rounded-full flex items-center px-6 py-4 transition-all duration-300",
          state === "listening" && "shadow-[0_0_20px_rgba(0,240,255,0.2)] border-[#00f0ff]/50",
          isAlert && "shadow-[0_0_20px_rgba(255,0,0,0.2)] border-red-500/50"
        )}
      >
        
        <input 
          type="text" 
          placeholder="Diga um comando, peça uma análise ou chame uma IA filha..." 
          className="flex-1 bg-transparent border-none outline-none text-white text-sm tracking-wider placeholder:text-gray-500"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          disabled={state === "offline"}
        />

        {/* Demo State Toggles (Invisible/Debug) */}
        {process.env.NODE_ENV === "development" && onStateChange && (
          <div className="absolute -top-10 left-0 right-0 flex justify-center gap-2 opacity-20 hover:opacity-100 transition-opacity">
            <button type="button" onClick={() => onStateChange("listening")} className="text-[8px] bg-blue-500 px-2 py-1 rounded">Listen</button>
            <button type="button" onClick={() => onStateChange("processing")} className="text-[8px] bg-purple-500 px-2 py-1 rounded">Process</button>
            <button type="button" onClick={() => onStateChange("speaking")} className="text-[8px] bg-green-500 px-2 py-1 rounded">Speak</button>
            <button type="button" onClick={() => onStateChange("calling_child")} className="text-[8px] bg-orange-500 px-2 py-1 rounded">Delegate</button>
            <button type="button" onClick={() => onStateChange("alert")} className="text-[8px] bg-red-500 px-2 py-1 rounded">Alert</button>
          </div>
        )}

        <button
          type="submit"
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center transition-all",
            command.trim() ? "bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]" :
            state === "listening" ? "bg-[#00f0ff] text-[#050b14] shadow-[0_0_15px_#00f0ff] scale-110" : 
            isAlert ? "bg-red-500 text-white shadow-[0_0_15px_#ef4444]" :
            state === "offline" ? "bg-gray-700 text-gray-500" :
            "bg-[#00f0ff]/20 text-[#00f0ff] hover:bg-[#00f0ff]/40"
          )}
        >
          {command.trim() ? (
            <Send className="w-4 h-4" />
          ) : state === "listening" ? (
            <div className="relative">
              <Mic className="w-5 h-5 relative z-10" />
              <div className="absolute inset-0 bg-[#00f0ff] rounded-full animate-ping opacity-50"></div>
            </div>
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </button>
      </form>

    </div>
  );
}
