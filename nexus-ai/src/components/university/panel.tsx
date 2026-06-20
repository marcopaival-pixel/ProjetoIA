"use client";

import { useState, useEffect, useCallback } from "react";
import {
  GraduationCap,
  CheckCircle,
  Circle,
  Loader2,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";

type Module = {
  id: string;
  name: string;
  description: string;
  order: number;
};

type TrackData = {
  track: { id: string; name: string; segment: string; modules: Module[] };
  progress: { modules: { moduleId: string; completed: boolean; completedAt?: string }[] };
  percentComplete: number;
};

export function UniversityPanel() {
  const { activeChildAI, can, isLoading: ctxLoading } = useChildrenAi();
  const [data, setData] = useState<TrackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!activeChildAI) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/university?childAIId=${activeChildAI.id}`);
      if (res.ok) setData(await res.json());
    } catch {
      toast.error("Erro ao carregar treinamentos.");
    } finally {
      setLoading(false);
    }
  }, [activeChildAI?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleModule = async (moduleId: string, completed: boolean) => {
    if (!activeChildAI || !can("university:write")) return;
    setUpdating(moduleId);
    try {
      const res = await fetch("/api/university", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childAIId: activeChildAI.id, moduleId, completed }),
      });
      if (!res.ok) throw new Error("Erro ao atualizar");
      const updated = await res.json();
      setData((prev) =>
        prev
          ? { ...prev, progress: updated.progress, percentComplete: updated.percentComplete }
          : null
      );
      toast.success(completed ? "Módulo concluído!" : "Módulo reaberto.");
    } catch {
      toast.error("Erro ao atualizar progresso.");
    } finally {
      setUpdating(null);
    }
  };

  if (ctxLoading || loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (!activeChildAI) {
    return (
      <div className="text-center py-16">
        <GraduationCap className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">Selecione uma IA Filha para ver os treinamentos.</p>
      </div>
    );
  }

  if (!data) return null;

  const completedIds = new Set(
    data.progress.modules.filter((m) => m.completed).map((m) => m.moduleId)
  );

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white">{data.track.name}</h2>
            <p className="text-gray-400 text-sm mt-1">
              Treinamentos para {activeChildAI.name} · Segmento: {data.track.segment}
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-purple-400">{data.percentComplete}%</div>
            <div className="text-gray-500 text-xs">concluído</div>
          </div>
        </div>

        <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-6">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${data.percentComplete}%`,
              background: activeChildAI.primaryColor,
            }}
          />
        </div>

        <div className="space-y-3">
          {data.track.modules
            .sort((a, b) => a.order - b.order)
            .map((module) => {
              const done = completedIds.has(module.id);
              return (
                <div
                  key={module.id}
                  className={cn(
                    "flex items-center gap-4 p-4 rounded-xl border transition",
                    done
                      ? "bg-green-500/5 border-green-500/20"
                      : "bg-white/3 border-white/5 hover:border-white/10"
                  )}
                >
                  <button
                    onClick={() => can("university:write") && toggleModule(module.id, !done)}
                    disabled={!can("university:write") || updating === module.id}
                    className="flex-shrink-0"
                  >
                    {updating === module.id ? (
                      <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
                    ) : done ? (
                      <CheckCircle className="w-6 h-6 text-green-400" />
                    ) : (
                      <Circle className="w-6 h-6 text-gray-600 hover:text-purple-400 transition" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={cn("font-medium", done ? "text-green-300" : "text-white")}>
                      {module.name}
                    </p>
                    <p className="text-gray-500 text-sm">{module.description}</p>
                  </div>
                  <BookOpen className="w-4 h-4 text-gray-600 flex-shrink-0" />
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
