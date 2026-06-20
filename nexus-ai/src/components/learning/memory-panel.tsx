"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpCircle,
  Brain,
  Database,
  Edit2,
  GitMerge,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import {
  KnowledgeLayersLegend,
  OperationalMemoryBadge,
} from "@/components/knowledge/layer-badge";
import {
  expiresInDaysOptionFromDate,
  formatRemainingTtl,
} from "@/lib/memory/ttl";

type MemoryItem = {
  id: string;
  category: string;
  title: string;
  content: string;
  tags: string[];
  priority: string;
  source: string;
  accessCount: number;
  createdAt: string;
  expiresAt?: string | null;
  knowledgeLayer?: string;
};

type ExpiryNotification = {
  memoryId: string;
  title: string;
  content: string;
  category: string;
  expiresAt: string;
  hoursRemaining: number;
  childAIId: string | null;
  sentAt: string;
};

type DashboardData = {
  stats: {
    totalMemories: number;
    totalDocuments: number;
    indexedDocuments: number;
    totalCategories: number;
  };
  categories: { name: string; count: number }[];
  recentLearnings: { id: string; title: string; category: string; source: string; createdAt: string }[];
  topMemories: { id: string; title: string; category: string; accessCount: number }[];
  availableCategories: string[];
};

const priorityColors: Record<string, string> = {
  CRITICAL: "bg-red-500/20 text-red-400",
  HIGH: "bg-orange-500/20 text-orange-400",
  NORMAL: "bg-blue-500/20 text-blue-400",
  LOW: "bg-gray-500/20 text-gray-400",
};

const TTL_OPTIONS = [
  { label: "Sem expiração", value: "0" },
  { label: "7 dias", value: "7" },
  { label: "30 dias", value: "30" },
  { label: "90 dias", value: "90" },
];

function formatExpiry(expiresAt?: string | null) {
  const remaining = formatRemainingTtl(expiresAt);
  if (!remaining || remaining === "Expirada") return remaining;

  const date = expiresAt ? new Date(expiresAt) : null;
  if (!date || Number.isNaN(date.getTime())) return remaining;

  return `${remaining} · até ${date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })}`;
}

export function MemoryPanel() {
  const { activeChildAI } = useChildrenAi();
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlight");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<MemoryItem | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [isCleaning, setIsCleaning] = useState(false);
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<ExpiryNotification[]>([]);
  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "Geral",
    tags: "",
    priority: "NORMAL",
    expiresInDays: "0",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, memRes, notifRes] = await Promise.all([
        fetch("/api/memory/dashboard"),
        fetch(`/api/memory?${new URLSearchParams({
          ...(category !== "Todos" ? { category } : {}),
          ...(search ? { search } : {}),
        })}`),
        fetch("/api/memory/notifications"),
      ]);
      if (dashRes.ok) setDashboard(await dashRes.json());
      if (memRes.ok) {
        const data = await memRes.json();
        setMemories(data.memories ?? []);
      }
      if (notifRes.ok) {
        const data = await notifRes.json();
        setNotifications(data.notifications ?? []);
      }
    } catch {
      toast.error("Erro ao carregar memórias.");
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!highlightId || loading) return;
    const el = document.getElementById(`memory-${highlightId}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightId, loading, memories.length]);

  const resetForm = () => {
    setForm({
      title: "",
      content: "",
      category: "Geral",
      tags: "",
      priority: "NORMAL",
      expiresInDays: "0",
    });
    setEditing(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      toast.error("Título e conteúdo são obrigatórios.");
      return;
    }

    const expiresInDays = Number(form.expiresInDays);
    const payload = {
      title: form.title,
      content: form.content,
      category: form.category,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      priority: form.priority,
      source: editing ? undefined : "MANUAL",
      childAIId: activeChildAI?.id,
      expiresInDays,
    };

    const res = await fetch(editing ? `/api/memory/${editing.id}` : "/api/memory", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      toast.error("Erro ao salvar memória.");
      return;
    }

    toast.success(
      editing
        ? expiresInDays > 0
          ? `Memória atualizada · expira em ${expiresInDays} dias.`
          : "Memória atualizada · sem expiração."
        : expiresInDays > 0
          ? `Memória salva por ${expiresInDays} dias.`
          : "Memória operacional salva!"
    );
    resetForm();
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir esta memória?")) return;
    const res = await fetch(`/api/memory/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Memória excluída.");
      load();
    }
  };

  const handleCleanupExpired = async () => {
    setIsCleaning(true);
    try {
      const res = await fetch("/api/memory/cleanup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao limpar memórias expiradas.");
        return;
      }
      toast.success(data.message ?? "Limpeza concluída.");
      load();
    } catch {
      toast.error("Erro ao limpar memórias expiradas.");
    } finally {
      setIsCleaning(false);
    }
  };

  const handlePromote = async (memoryId: string) => {
    if (!confirm("Promover esta memória para a Camada 2 (Empresa)? A IA Mãe validará o conteúdo.")) {
      return;
    }

    setPromotingId(memoryId);
    try {
      const res = await fetch(`/api/memory/${memoryId}/promote`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao promover memória.");
        return;
      }
      toast.success(data.message ?? "Memória promovida para a Camada Empresa.");
      load();
    } catch {
      toast.error("Erro ao promover memória.");
    } finally {
      setPromotingId(null);
    }
  };

  const handleDismissNotification = async (memoryId: string) => {
    const res = await fetch("/api/memory/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memoryId }),
    });
    if (res.ok) {
      setNotifications((prev) => prev.filter((n) => n.memoryId !== memoryId));
    }
  };

  const handleMerge = async () => {
    if (selected.length < 2) {
      toast.error("Selecione ao menos 2 memórias para mesclar.");
      return;
    }
    const [targetId, ...sourceIds] = selected;
    const res = await fetch("/api/memory/merge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetId, sourceIds }),
    });
    if (res.ok) {
      toast.success("Memórias mescladas!");
      setSelected([]);
      load();
    } else {
      toast.error("Erro ao mesclar memórias.");
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  if (loading && !dashboard) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Brain className="w-6 h-6 text-purple-400" />
            Memória Operacional
          </h2>
          <p className="text-gray-400 mt-1">
            Camada 3 — fatos recentes do dia a dia usados pela IA Filha
            {activeChildAI ? ` (${activeChildAI.name})` : ""}
          </p>
          <div className="mt-3">
            <KnowledgeLayersLegend />
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCleanupExpired}
            disabled={isCleaning}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-4 py-2 rounded-xl text-sm disabled:opacity-50"
          >
            {isCleaning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            Limpar expiradas
          </button>
          {selected.length >= 2 && (
            <button
              onClick={handleMerge}
              className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-xl text-sm"
            >
              <GitMerge className="w-4 h-4" />
              Mesclar ({selected.length})
            </button>
          )}
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="flex items-center gap-2 nexus-gradient text-white px-4 py-2.5 rounded-xl text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Nova Memória
          </button>
        </div>
      </div>

      {notifications.length > 0 && (
        <div className="space-y-2">
          {notifications.map((notification) => (
            <div
              key={notification.memoryId}
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-amber-200 text-sm font-medium">
                    Expira em {notification.hoursRemaining}h — {notification.title}
                  </p>
                  <p className="text-amber-200/70 text-xs mt-1 line-clamp-2">
                    {notification.content}
                  </p>
                  <p className="text-amber-200/50 text-xs mt-1">
                    Promova para a Camada Empresa se o fato for permanente, ou ele será removido automaticamente.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePromote(notification.memoryId)}
                  disabled={promotingId === notification.memoryId}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs hover:bg-sky-500/30 disabled:opacity-50"
                >
                  {promotingId === notification.memoryId ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                  )}
                  Promover p/ Camada 2
                </button>
                <button
                  type="button"
                  onClick={() => handleDismissNotification(notification.memoryId)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 text-gray-300 text-xs hover:bg-white/10"
                >
                  Dispensar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {dashboard && (
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Memórias ativas", value: dashboard.stats.totalMemories, icon: Brain },
            { label: "Documentos", value: dashboard.stats.totalDocuments, icon: Database },
            { label: "Indexados", value: dashboard.stats.indexedDocuments, icon: Database },
            { label: "Categorias", value: dashboard.stats.totalCategories, icon: Brain },
          ].map((s) => (
            <div key={s.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4">
              <s.icon className="w-5 h-5 text-purple-400 mb-2" />
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-gray-500 text-xs mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="bg-[#0d0d14] border border-violet-500/30 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-white font-semibold">
                {editing ? "Editar Memória Operacional" : "Nova Memória Operacional"}
              </h3>
              <div className="mt-2">
                <OperationalMemoryBadge
                  expiresAt={
                    form.expiresInDays !== "0"
                      ? new Date(Date.now() + Number(form.expiresInDays) * 86400000).toISOString()
                      : null
                  }
                />
              </div>
            </div>
            <button onClick={resetForm} className="text-gray-500 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Título"
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            >
              {(dashboard?.availableCategories ?? ["Geral"]).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Ex: Equipamento X em manutenção até sexta; professor Y faltou ontem..."
            rows={4}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
          />
          <div className="grid grid-cols-3 gap-4">
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="Tags (separadas por vírgula)"
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            >
              {["LOW", "NORMAL", "HIGH", "CRITICAL"].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={form.expiresInDays}
              onChange={(e) => setForm({ ...form, expiresInDays: e.target.value })}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            >
              {TTL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {editing && opt.value !== "0"
                    ? `${opt.label} (renovar a partir de hoje)`
                    : opt.label}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-gray-500">
            {Number(form.expiresInDays) > 0
              ? "Memórias temporárias são removidas automaticamente após o prazo (job diário às 4h)."
              : "Sem expiração — permanece na camada operacional até exclusão manual."}
          </p>
          <button
            onClick={handleSave}
            className="nexus-gradient text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            Salvar na Camada Operacional
          </button>
        </div>
      )}

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar memórias..."
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white text-sm"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-[#0d0d14] border border-white/5 rounded-xl px-3 py-2 text-white text-sm"
        >
          <option value="Todos">Todas categorias</option>
          {(dashboard?.availableCategories ?? []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {memories.map((mem) => {
          const expiryLabel = formatExpiry(mem.expiresAt);
          return (
            <div
              key={mem.id}
              id={`memory-${mem.id}`}
              className={cn(
                "bg-[#0d0d14] border rounded-xl p-4 transition",
                selected.includes(mem.id) ? "border-purple-500/50" : "border-white/5",
                highlightId === mem.id && "border-yellow-500/50 ring-1 ring-yellow-500/30"
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <input
                    type="checkbox"
                    checked={selected.includes(mem.id)}
                    onChange={() => toggleSelect(mem.id)}
                    className="mt-1"
                  />
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-white font-medium">{mem.title}</span>
                      <OperationalMemoryBadge expiresAt={mem.expiresAt} />
                      <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full">
                        {mem.category}
                      </span>
                      <span
                        className={cn(
                          "text-xs px-2 py-0.5 rounded-full",
                          priorityColors[mem.priority] ?? priorityColors.NORMAL
                        )}
                      >
                        {mem.priority}
                      </span>
                      <span className="text-xs text-gray-600">{mem.source}</span>
                    </div>
                    <p className="text-gray-400 text-sm line-clamp-3">{mem.content}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {expiryLabel && expiryLabel !== "Expirada" && (
                        <span className="text-[10px] text-violet-300 bg-violet-500/10 px-2 py-0.5 rounded-full">
                          {expiryLabel}
                        </span>
                      )}
                      {mem.tags.map((t) => (
                        <span
                          key={t}
                          className="text-xs bg-purple-500/10 text-purple-300 px-2 py-0.5 rounded-full"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    title="Promover para Camada 2 (Empresa)"
                    onClick={() => handlePromote(mem.id)}
                    disabled={promotingId === mem.id}
                    className="p-2 text-gray-500 hover:text-sky-400 hover:bg-sky-500/5 rounded-lg disabled:opacity-50"
                  >
                    {promotingId === mem.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowUpCircle className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setEditing(mem);
                      setForm({
                        title: mem.title,
                        content: mem.content,
                        category: mem.category,
                        tags: mem.tags.join(", "),
                        priority: mem.priority,
                        expiresInDays: expiresInDaysOptionFromDate(mem.expiresAt),
                      });
                      setShowForm(true);
                    }}
                    className="p-2 text-gray-500 hover:text-white hover:bg-white/5 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(mem.id)}
                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/5 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {memories.length === 0 && !loading && (
          <p className="text-gray-500 text-center py-10">Nenhuma memória operacional ativa.</p>
        )}
      </div>
    </div>
  );
}
