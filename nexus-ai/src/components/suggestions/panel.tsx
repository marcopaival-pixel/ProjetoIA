"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Lightbulb,
  CheckCircle,
  XCircle,
  Loader2,
  BookOpen,
  Megaphone,
  GraduationCap,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";

type Suggestion = {
  id: string;
  type: string;
  title: string;
  message: string;
  actionLabel: string;
  priority: string;
  metadata?: Record<string, unknown>;
};

const typeConfig: Record<string, { icon: React.ReactNode; color: string }> = {
  faq: { icon: <BookOpen className="w-4 h-4" />, color: "text-blue-400 bg-blue-500/10" },
  campaign: { icon: <Megaphone className="w-4 h-4" />, color: "text-purple-400 bg-purple-500/10" },
  training: { icon: <GraduationCap className="w-4 h-4" />, color: "text-amber-400 bg-amber-500/10" },
  knowledge: { icon: <Lightbulb className="w-4 h-4" />, color: "text-green-400 bg-green-500/10" },
};

const priorityColors: Record<string, string> = {
  high: "border-red-500/30",
  medium: "border-yellow-500/20",
  low: "border-white/5",
};

export function SuggestionsPanel() {
  const { activeChildAI, can } = useChildrenAi();
  const router = useRouter();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [faqModal, setFaqModal] = useState<Suggestion | null>(null);
  const [faqForm, setFaqForm] = useState({ title: "", content: "", category: "Perguntas frequentes" });

  const load = useCallback(async () => {
    if (!activeChildAI) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/suggestions?childAIId=${activeChildAI.id}`);
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.suggestions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeChildAI?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (
    suggestion: Suggestion,
    action: "complete" | "dismiss",
    extra?: Record<string, unknown>
  ) => {
    if (!activeChildAI) return;
    setActing(suggestion.id);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childAIId: activeChildAI.id,
          suggestionId: suggestion.id,
          action,
          data: extra,
        }),
      });
      if (!res.ok) throw new Error("Erro na ação");
      toast.success(action === "complete" ? "Ação realizada!" : "Sugestão ignorada.");
      setFaqModal(null);
      load();
    } catch {
      toast.error("Erro ao processar sugestão.");
    } finally {
      setActing(null);
    }
  };

  const onPrimaryAction = (suggestion: Suggestion) => {
    if (suggestion.type === "faq" && suggestion.id.startsWith("faq-topic")) {
      setFaqModal(suggestion);
      setFaqForm({
        title: `FAQ: ${suggestion.metadata?.topic ?? "Dúvida frequente"}`,
        content: "",
        category: String(suggestion.metadata?.topic ?? "Perguntas frequentes"),
      });
      return;
    }
    if (suggestion.type === "campaign") {
      handleAction(suggestion, "complete", {
        type: "campaign",
        title: suggestion.title,
        message: `Campanha: ${suggestion.metadata?.theme ?? "promocional"}`,
      });
      return;
    }
    if (suggestion.id === "go-production") {
      router.push("/dashboard/chat");
      return;
    }
    if (suggestion.type === "knowledge" || suggestion.id.startsWith("faq-pending")) {
      router.push("/dashboard/knowledge");
      return;
    }
    if (suggestion.type === "training") {
      router.push("/dashboard/university");
      return;
    }
    handleAction(suggestion, "complete");
  };

  if (!activeChildAI) {
    return (
      <div className="text-center py-16">
        <Lightbulb className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">Selecione uma IA Filha para ver sugestões.</p>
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

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-white">Sugestões Inteligentes</h2>
        <p className="text-gray-400 mt-1">
          Ações recomendadas com base no comportamento de {activeChildAI.name}
        </p>
      </div>

      {suggestions.length === 0 ? (
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-8 text-center">
          <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
          <p className="text-white font-medium">Tudo em dia!</p>
          <p className="text-gray-500 text-sm mt-1">Nenhuma sugestão pendente no momento.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {suggestions.map((s) => {
            const cfg = typeConfig[s.type] ?? typeConfig.knowledge;
            return (
              <div
                key={s.id}
                className={cn(
                  "bg-[#0d0d14] border rounded-xl p-5",
                  priorityColors[s.priority] ?? priorityColors.low
                )}
              >
                <div className="flex items-start gap-4">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", cfg.color)}>
                    {cfg.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-semibold">{s.title}</h3>
                    <p className="text-gray-400 text-sm mt-1 leading-relaxed">{s.message}</p>
                    {can("suggestions:write") && (
                      <div className="flex items-center gap-2 mt-4">
                        <button
                          onClick={() => onPrimaryAction(s)}
                          disabled={acting === s.id}
                          className="flex items-center gap-1.5 nexus-gradient text-white text-xs font-medium px-4 py-2 rounded-lg disabled:opacity-50"
                        >
                          {acting === s.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ArrowRight className="w-3.5 h-3.5" />
                          )}
                          {s.actionLabel}
                        </button>
                        <button
                          onClick={() => handleAction(s, "dismiss")}
                          disabled={acting === s.id}
                          className="flex items-center gap-1.5 text-gray-400 hover:text-white text-xs px-3 py-2 rounded-lg bg-white/5 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Ignorar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {faqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-lg p-6 space-y-4">
            <h3 className="text-white font-semibold">Criar FAQ</h3>
            <input
              value={faqForm.title}
              onChange={(e) => setFaqForm({ ...faqForm, title: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
              placeholder="Título do FAQ"
            />
            <textarea
              value={faqForm.content}
              onChange={(e) => setFaqForm({ ...faqForm, content: e.target.value })}
              rows={4}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm resize-none"
              placeholder="Resposta para a dúvida frequente..."
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setFaqModal(null)} className="text-gray-400 text-sm px-4 py-2">
                Cancelar
              </button>
              <button
                onClick={() =>
                  handleAction(faqModal, "complete", { type: "faq", ...faqForm })
                }
                disabled={!faqForm.content.trim()}
                className="nexus-gradient text-white text-sm px-4 py-2 rounded-lg disabled:opacity-50"
              >
                Criar FAQ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
