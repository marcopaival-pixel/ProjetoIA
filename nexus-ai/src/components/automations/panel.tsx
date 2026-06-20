"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Workflow,
  Zap,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Plus,
  Trash2,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { TRIGGER_LABELS, type Automation, type AutomationTrigger } from "@/lib/automations/templates";

type AutomationWithStats = Automation & {
  executionCount?: number;
  lastExecutedAt?: string | null;
};

export function AutomationsPanel() {
  const { activeChildAI, can } = useChildrenAi();
  const [automations, setAutomations] = useState<AutomationWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    trigger: "CUSTOM" as AutomationTrigger,
    message: "",
    channel: "WhatsApp",
  });

  const load = useCallback(async () => {
    if (!activeChildAI) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/automations?childAIId=${activeChildAI.id}`);
      if (res.ok) {
        const data = await res.json();
        setAutomations(data.automations ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeChildAI?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (id: string, isActive: boolean) => {
    if (!activeChildAI || !can("automations:write")) return;
    setToggling(id);
    try {
      const res = await fetch("/api/automations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childAIId: activeChildAI.id, automationId: id, updates: { isActive } }),
      });
      if (!res.ok) throw new Error();
      toast.success(isActive ? "Automação ativada!" : "Automação desativada.");
      load();
    } catch {
      toast.error("Erro ao atualizar automação.");
    } finally {
      setToggling(null);
    }
  };

  const create = async () => {
    if (!activeChildAI || !form.name || !form.message) return;
    try {
      const res = await fetch("/api/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childAIId: activeChildAI.id,
          automation: {
            ...form,
            triggerLabel: TRIGGER_LABELS[form.trigger],
            action: "Enviar mensagem automática",
            isActive: true,
          },
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Automação criada!");
      setShowForm(false);
      setForm({ name: "", trigger: "CUSTOM", message: "", channel: "WhatsApp" });
      load();
    } catch {
      toast.error("Erro ao criar automação.");
    }
  };

  const remove = async (id: string) => {
    if (!activeChildAI || !confirm("Remover esta automação?")) return;
    try {
      const res = await fetch(
        `/api/automations?childAIId=${activeChildAI.id}&automationId=${id}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error();
      toast.success("Automação removida.");
      load();
    } catch {
      toast.error("Erro ao remover.");
    }
  };

  const runNow = async (automation: AutomationWithStats) => {
    if (!activeChildAI || !can("automations:write")) return;
    setRunning(automation.id);
    try {
      const res = await fetch("/api/automations/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childAIId: activeChildAI.id,
          trigger: automation.trigger,
          context: {
            channel: automation.channel.toLowerCase() === "whatsapp" ? "WHATSAPP" : "WEB",
          },
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      toast.success(`${data.executed} automação(ões) executada(s).`);
      load();
    } catch {
      toast.error("Erro ao executar automação.");
    } finally {
      setRunning(null);
    }
  };

  if (!activeChildAI) {
    return (
      <div className="text-center py-16">
        <Workflow className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">Selecione uma IA Filha para configurar automações.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  const activeCount = automations.filter((a) => a.isActive).length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Automações</h2>
          <p className="text-gray-400 mt-1">
            {activeCount} ativa{activeCount !== 1 ? "s" : ""} de {automations.length}
          </p>
        </div>
        {can("automations:write") && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 nexus-gradient text-white text-sm px-4 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Nova automação
          </button>
        )}
      </div>

      {showForm && can("automations:write") && (
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 space-y-4">
          <h3 className="text-white font-semibold">Nova automação</h3>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nome da automação"
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
          />
          <select
            value={form.trigger}
            onChange={(e) => setForm({ ...form, trigger: e.target.value as AutomationTrigger })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
          >
            {Object.entries(TRIGGER_LABELS).map(([k, v]) => (
              <option key={k} value={k} className="bg-[#1a1a2e]">{v}</option>
            ))}
          </select>
          <textarea
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="Mensagem automática..."
            rows={3}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm resize-none"
          />
          <button onClick={create} className="nexus-gradient text-white text-sm px-4 py-2 rounded-lg">
            Criar
          </button>
        </div>
      )}

      <div className="space-y-3">
        {automations.map((auto) => (
          <div
            key={auto.id}
            className={cn(
              "bg-[#0d0d14] border rounded-xl p-5 transition",
              auto.isActive ? "border-green-500/30" : "border-white/5"
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                  auto.isActive ? "bg-green-500/20 text-green-400" : "bg-white/5 text-gray-500"
                )}>
                  <Zap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-white font-semibold">{auto.name}</h3>
                    {auto.isActive && (
                      <span className="text-xs bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full">Ativa</span>
                    )}
                  </div>
                  <p className="text-purple-400 text-xs mt-0.5">
                    Quando: {auto.triggerLabel} → {auto.action}
                  </p>
                  <div className="flex items-start gap-2 mt-2 p-3 bg-white/3 rounded-lg">
                    <MessageSquare className="w-3.5 h-3.5 text-gray-500 mt-0.5 flex-shrink-0" />
                    <p className="text-gray-400 text-sm leading-relaxed">{auto.message}</p>
                  </div>
                  <p className="text-gray-600 text-xs mt-2">
                    Canal: {auto.channel} · {auto.executionCount ?? 0} exec.
                  </p>
                </div>
              </div>
              {can("automations:write") && (
                <div className="flex items-center gap-2 flex-shrink-0">
                  {auto.isActive && (
                    <button
                      onClick={() => runNow(auto)}
                      disabled={running === auto.id}
                      className="text-xs text-indigo-400 hover:text-indigo-300 px-2 py-1 rounded border border-indigo-500/30"
                    >
                      {running === auto.id ? "..." : "Testar"}
                    </button>
                  )}
                  <button
                    onClick={() => toggle(auto.id, !auto.isActive)}
                    disabled={toggling === auto.id}
                    className="text-gray-400 hover:text-white transition"
                  >
                    {toggling === auto.id ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : auto.isActive ? (
                      <ToggleRight className="w-8 h-8 text-green-400" />
                    ) : (
                      <ToggleLeft className="w-8 h-8" />
                    )}
                  </button>
                  <button
                    onClick={() => remove(auto.id)}
                    className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
