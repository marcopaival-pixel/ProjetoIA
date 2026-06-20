"use client";

import { useState } from "react";
import { ChevronDown, Brain, Plus, Circle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useChildrenAi } from "@/contexts/children-ai-context";

export function ChildAISelector() {
  const { activeChildAI, availableAIs, setActiveChildAI, isLoading, can } = useChildrenAi();
  const [open, setOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="h-9 w-48 bg-white/5 rounded-lg animate-pulse" />
    );
  }

  if (!activeChildAI && availableAIs.length === 0) {
    return (
      <Link
        href="/dashboard/child-ai-library"
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 text-sm hover:bg-purple-600/30 transition"
      >
        <Plus className="w-4 h-4" />
        Criar IA Filha
      </Link>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition min-w-[200px]"
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
          style={{ background: activeChildAI?.primaryColor ?? "#6366f1" }}
        >
          <Brain className="w-4 h-4" />
        </div>
        <div className="flex-1 text-left min-w-0">
          <div className="text-white text-sm font-medium truncate">
            {activeChildAI?.name ?? "Selecionar IA"}
          </div>
          <div className="flex items-center gap-1.5">
            <Circle
              className={cn(
                "w-2 h-2 fill-current",
                activeChildAI?.isActive !== false ? "text-green-400" : "text-gray-500"
              )}
            />
            <span className="text-gray-500 text-xs">
              {activeChildAI?.isActive !== false ? "Online" : "Offline"}
            </span>
          </div>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-gray-500 transition", open && "rotate-180")} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-2 w-72 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-2">
            <div className="px-3 py-2 border-b border-white/5">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Suas IAs Filhas</p>
            </div>
            {availableAIs.map((ai) => (
              <button
                key={ai.id}
                onClick={() => {
                  setActiveChildAI(ai);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 transition text-left",
                  activeChildAI?.id === ai.id && "bg-purple-500/10"
                )}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: ai.primaryColor }}
                >
                  {ai.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-medium truncate">{ai.name}</div>
                  <div className="text-gray-500 text-xs truncate">{ai.segment}</div>
                </div>
                <Circle
                  className={cn(
                    "w-2 h-2 fill-current flex-shrink-0",
                    ai.isActive !== false ? "text-green-400" : "text-gray-500"
                  )}
                />
              </button>
            ))}
            {can("ai:create") && (
              <div className="border-t border-white/5 mt-1 pt-1 px-2">
                <Link
                  href="/dashboard/child-ai-library"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-purple-400 hover:bg-purple-500/10 text-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  Nova IA Filha
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
