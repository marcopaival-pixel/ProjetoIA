"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Brain, Upload, FileText, Code2, MessageSquare,
  CheckCircle, Clock, AlertTriangle, Plus, X, Loader2,
  BookOpen, Sparkles, ChevronRight, Globe, RefreshCw,
  ThumbsUp, ThumbsDown, Eye, Zap, Database, Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type TabId = "pending" | "approved" | "upload" | "auto";

type DocItem = {
  id: string;
  name: string;
  type: string;
  project: string;
  size: number | null;
  status: "PENDING" | "APPROVED" | "PROCESSING" | "INDEXED" | "REJECTED";
  chunks: number;
  createdAt: string;
  knowledgeBaseId: string;
};

type MemoryFact = {
  id: string;
  title: string;
  category: string;
  source: string;
  createdAt: string;
};

type Stats = {
  totalMemories: number;
  indexedDocuments: number;
  totalDocuments: number;
};

const statusMap: Record<string, { label: string; icon: React.FC<{ className?: string }>; color: string; bg: string }> = {
  PENDING: { label: "Aguardando revisão", icon: Clock, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20" },
  APPROVED: { label: "Aprovado", icon: CheckCircle, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20" },
  PROCESSING: { label: "Indexando...", icon: RefreshCw, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
  INDEXED: { label: "Indexado", icon: CheckCircle, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20" },
  REJECTED: { label: "Rejeitado", icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
};

function fmt(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TeachMotherAI({ adminMode = false }: { adminMode?: boolean }) {
  const [tab, setTab] = useState<TabId>("pending");
  const [dragging, setDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const [textCategory, setTextCategory] = useState("Geral");
  const [uploading, setUploading] = useState(false);
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [facts, setFacts] = useState<MemoryFact[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [orgKbId, setOrgKbId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const [knowRes, dashRes] = await Promise.all([
        fetch("/api/knowledge"),
        fetch("/api/memory/dashboard"),
      ]);
      if (knowRes.ok) {
        const d = await knowRes.json();
        setDocs(d.documents ?? []);
        setOrgKbId(d.orgKnowledgeBaseId ?? null);
      }
      if (dashRes.ok) {
        const d = await dashRes.json();
        setStats(d.stats);
        setFacts(d.recentLearnings ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pending = docs.filter((d) => d.status === "PENDING");
  const approved = docs.filter((d) => d.status === "INDEXED" || d.status === "APPROVED" || d.status === "PROCESSING");
  const totalChunks = docs.reduce((a, d) => a + d.chunks, 0);

  const handleApprove = async (id: string) => {
    setDocs((prev) => prev.map((d) => d.id === id ? { ...d, status: "PROCESSING" as const } : d));
    const res = await fetch("/api/knowledge/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: id, action: "approve" }),
    });
    if (res.ok) {
      toast.success("Documento aprovado e indexando!");
      setTimeout(load, 3000);
    } else {
      toast.error("Erro ao aprovar.");
      load();
    }
  };

  const handleReject = async (id: string) => {
    const res = await fetch("/api/knowledge/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: id, action: "reject" }),
    });
    if (res.ok) {
      setDocs((prev) => prev.map((d) => d.id === id ? { ...d, status: "REJECTED" as const } : d));
      toast.info("Documento rejeitado.");
    }
  };

  const uploadFile = async (file: File) => {
    if (!orgKbId) return toast.error("Base de conhecimento não configurada.");
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    form.append("knowledgeBaseId", orgKbId);
    form.append("autoApprove", "false");
    const res = await fetch("/api/knowledge/upload", { method: "POST", body: form });
    setUploading(false);
    if (res.ok) {
      toast.success("Arquivo enviado para revisão!");
      setTab("pending");
      load();
    } else {
      toast.error("Erro no upload.");
    }
  };

  const handleUrlSubmit = async () => {
    if (!urlInput.trim()) return;
    if (!orgKbId) return toast.error("Base de conhecimento não configurada.");
    setUploading(true);
    try {
      const form = new FormData();
      const blob = new Blob([urlInput], { type: "text/plain" });
      const file = new File([blob], urlInput.slice(0, 80) + ".url.txt", { type: "text/plain" });
      form.append("file", file);
      form.append("knowledgeBaseId", orgKbId);
      form.append("autoApprove", "false");
      await fetch("/api/knowledge/upload", { method: "POST", body: form });
      toast.success("URL adicionada para revisão!");
      setUrlInput("");
      setTab("pending");
      load();
    } finally {
      setUploading(false);
    }
  };

  const handleTextSubmit = async () => {
    if (!textInput.trim() || !textTitle.trim()) return;
    setUploading(true);
    const res = await fetch("/api/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: textTitle,
        content: textInput,
        category: textCategory,
        source: "MANUAL",
        priority: "NORMAL",
      }),
    });
    setUploading(false);
    if (res.ok) {
      toast.success("Texto adicionado à base de conhecimento!");
      setTextTitle("");
      setTextInput("");
      load();
    } else {
      toast.error("Erro ao salvar.");
    }
  };

  const confirmFact = async (id: string) => {
    const fact = facts.find((f) => f.id === id);
    if (!fact) return;
    await fetch(`/api/memory/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priority: "HIGH" }),
    });
    toast.success("Fato confirmado e marcado como alta prioridade!");
    load();
  };

  const deleteFact = async (id: string) => {
    await fetch(`/api/memory/${id}`, { method: "DELETE" });
    setFacts((prev) => prev.filter((f) => f.id !== id));
    toast.info("Fato removido.");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Ensinar a IA Mãe</h2>
          <p className="text-gray-400 mt-1">
            Tudo que você adicionar aqui fica na memória permanente da IA
          </p>
        </div>
        <div className="flex gap-3">
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl px-4 py-2 text-center">
            <div className="text-xl font-bold text-white">{totalChunks.toLocaleString()}</div>
            <div className="text-gray-500 text-xs">fragmentos indexados</div>
          </div>
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl px-4 py-2 text-center">
            <div className="text-xl font-bold text-white">{approved.length}</div>
            <div className="text-gray-500 text-xs">docs aprovados</div>
          </div>
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl px-4 py-2 text-center">
            <div className="text-xl font-bold text-yellow-400">{pending.length}</div>
            <div className="text-gray-500 text-xs">aguardando</div>
          </div>
        </div>
      </div>

      {/* Memory snapshot */}
      <div className="bg-gradient-to-r from-purple-900/30 to-indigo-900/30 border border-purple-500/20 rounded-2xl p-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl nexus-gradient flex items-center justify-center sphere-animate flex-shrink-0">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-white font-semibold mb-2">O que a IA Mãe já sabe</h3>
            <div className="flex flex-wrap gap-2">
              {stats && (
                <>
                  <span className="flex items-center gap-1.5 text-xs bg-white/5 text-gray-300 px-2.5 py-1 rounded-full">
                    <Database className="w-3 h-3 text-purple-400" />
                    {stats.totalMemories} memórias permanentes
                  </span>
                  <span className="flex items-center gap-1.5 text-xs bg-white/5 text-gray-300 px-2.5 py-1 rounded-full">
                    <FileText className="w-3 h-3 text-blue-400" />
                    {stats.indexedDocuments} documentos indexados
                  </span>
                </>
              )}
              {facts.slice(0, 2).map((f) => (
                <span key={f.id} className="flex items-center gap-1.5 text-xs bg-white/5 text-gray-300 px-2.5 py-1 rounded-full">
                  <Database className="w-3 h-3 text-purple-400" />
                  {f.title.slice(0, 50)}{f.title.length > 50 ? "…" : ""}
                </span>
              ))}
              <button
                onClick={() => setTab("auto")}
                className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300 px-2 py-1"
              >
                ver mais <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
          <button
            onClick={() => {
              window.location.href = adminMode ? "/admin/nexus/command-room" : "/dashboard/chat";
            }}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition flex-shrink-0"
          >
            <MessageSquare className="w-4 h-4" />
            Testar conhecimento
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/3 p-1 rounded-xl w-fit">
        {[
          { id: "pending", label: `Revisar (${pending.length})`, icon: Clock },
          { id: "approved", label: "Indexados", icon: CheckCircle },
          { id: "upload", label: "Adicionar", icon: Plus },
          { id: "auto", label: "Auto-aprendizado", icon: Sparkles },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as TabId)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition",
              tab === t.id ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"
            )}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: pending */}
      {tab === "pending" && (
        <div className="space-y-3">
          {pending.length === 0 ? (
            <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-10 text-center">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
              <p className="text-white font-medium">Tudo revisado!</p>
              <p className="text-gray-500 text-sm mt-1">Nenhum documento aguardando aprovação</p>
            </div>
          ) : (
            pending.map((item) => (
              <div key={item.id} className="bg-[#0d0d14] border border-yellow-500/20 rounded-xl p-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-medium truncate">{item.name}</span>
                      <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full flex-shrink-0">{item.type}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span>{item.project}</span>
                      <span>·</span>
                      <span>{fmt(item.size)}</span>
                      <span>·</span>
                      <span>{new Date(item.createdAt).toLocaleDateString("pt-BR")}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleApprove(item.id)}
                      className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 text-white text-xs font-medium px-3 py-2 rounded-lg transition"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      Aprovar e indexar
                    </button>
                    <button
                      onClick={() => handleReject(item.id)}
                      className="flex items-center gap-1.5 bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400 text-xs font-medium px-3 py-2 rounded-lg transition"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                      Rejeitar
                    </button>
                    <button
                      onClick={() => setPreviewId(previewId === item.id ? null : item.id)}
                      className="p-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5 transition"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {previewId === item.id && (
                  <div className="mt-3 p-3 bg-white/3 rounded-lg text-sm text-gray-400 max-h-40 overflow-y-auto">
                    {item.name}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: approved */}
      {tab === "approved" && (
        <div className="space-y-3">
          {approved.length === 0 ? (
            <p className="text-gray-500 text-center py-10">Nenhum documento indexado ainda.</p>
          ) : (
            approved.map((item) => {
              const st = statusMap[item.status] ?? statusMap.INDEXED;
              const Icon = st.icon;
              return (
                <div key={item.id} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4 hover:border-white/10 transition">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-medium truncate">{item.name}</span>
                        <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full">{item.type}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span>{item.project}</span>
                        <span>·</span>
                        <span>{item.chunks > 0 ? `${item.chunks} fragmentos` : "processando..."}</span>
                        <span>·</span>
                        <span>{new Date(item.createdAt).toLocaleDateString("pt-BR")}</span>
                      </div>
                    </div>
                    <div className={cn("flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border", st.bg, st.color)}>
                      <Icon className={cn("w-3 h-3", item.status === "PROCESSING" && "animate-spin")} />
                      {st.label}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab: upload */}
      {tab === "upload" && (
        <div className="grid grid-cols-2 gap-6">
          {/* File drag-drop */}
          <div>
            <h3 className="text-white font-medium mb-3 flex items-center gap-2">
              <Upload className="w-4 h-4 text-purple-400" /> Upload de arquivos
            </h3>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) uploadFile(file);
              }}
              onClick={() => fileRef.current?.click()}
              className={cn(
                "border-2 border-dashed rounded-xl p-8 text-center transition cursor-pointer",
                dragging ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-white/20"
              )}
            >
              {uploading ? (
                <Loader2 className="w-10 h-10 mx-auto mb-3 text-purple-400 animate-spin" />
              ) : (
                <Upload className={cn("w-10 h-10 mx-auto mb-3", dragging ? "text-purple-400" : "text-gray-500")} />
              )}
              <p className="text-white text-sm font-medium mb-1">Arraste ou clique para selecionar</p>
              <p className="text-gray-500 text-xs mb-4">PDF, Word, Excel, TXT, CSV, Imagens — máx 50 MB</p>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept=".pdf,.docx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadFile(file);
                }}
              />
              <span className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium px-4 py-2 rounded-lg">
                Selecionar arquivos
              </span>
            </div>
          </div>

          {/* Text manual */}
          <div className="space-y-4">
            <div>
              <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-400" /> Importar de URL
              </h3>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://docs.seuprojeto.com"
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                />
                <button
                  onClick={handleUrlSubmit}
                  disabled={!urlInput || uploading}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Importar
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-green-400" /> Texto / contexto manual
              </h3>
              <div className="space-y-2">
                <input
                  type="text"
                  value={textTitle}
                  onChange={(e) => setTextTitle(e.target.value)}
                  placeholder="Título (ex: Regras de negócio do financeiro)"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                />
                <select
                  value={textCategory}
                  onChange={(e) => setTextCategory(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm"
                >
                  {["Geral","Projeto","Regra de Negócio","Cliente","Processo","Roadmap","Financeiro","Decisão","Meta","Produto","Documentação"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  rows={4}
                  placeholder="Cole qualquer texto aqui: documentação, regras, especificações, changelogs, FAQ, código comentado..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm"
                />
                <button
                  onClick={handleTextSubmit}
                  disabled={!textInput || !textTitle || uploading}
                  className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium py-2.5 rounded-xl transition disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
                  Adicionar ao conhecimento
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: auto-learn */}
      {tab === "auto" && (
        <div className="space-y-4">
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <h3 className="text-white font-semibold mb-1 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Auto-aprendizado por conversa
            </h3>
            <p className="text-gray-400 text-sm mb-4">
              A IA Mãe aprende automaticamente com suas conversas.
              Toda informação nova confirmada por você é adicionada à base de conhecimento.
            </p>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full w-3/4 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" />
              </div>
              <span className="text-white text-sm font-medium">Ativado</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { title: "Aprender de conversas", desc: "Extrai fatos confirmados das suas conversas", active: true, icon: MessageSquare },
              { title: "Aprender de tarefas concluídas", desc: "Atualiza contexto quando tarefas são marcadas", active: true, icon: CheckCircle },
              { title: "Sincronizar com GitHub", desc: "Lê commits e PRs para entender evoluções", active: false, icon: Code2 },
              { title: "Monitorar Notion / Confluence", desc: "Sincroniza documentação externa", active: false, icon: BookOpen },
            ].map((opt) => (
              <div key={opt.title} className={cn(
                "p-4 rounded-xl border flex items-start gap-3",
                opt.active ? "border-purple-500/30 bg-purple-500/5" : "border-white/5"
              )}>
                <opt.icon className={cn("w-5 h-5 mt-0.5 flex-shrink-0", opt.active ? "text-purple-400" : "text-gray-500")} />
                <div>
                  <div className="text-white text-sm font-medium mb-0.5">{opt.title}</div>
                  <div className="text-gray-500 text-xs">{opt.desc}</div>
                  <button className={cn(
                    "mt-2 text-xs font-medium px-3 py-1 rounded-full transition",
                    opt.active
                      ? "bg-purple-500/20 text-purple-400 hover:bg-purple-500/30"
                      : "bg-white/5 text-gray-500 hover:bg-white/10 hover:text-white"
                  )}>
                    {opt.active ? "Configurar" : "Ativar (em breve)"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <h3 className="text-white font-medium mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-400" />
              Fatos aprendidos recentemente
              <button onClick={load} className="ml-auto p-1 text-gray-500 hover:text-white">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </h3>
            {facts.length === 0 ? (
              <p className="text-gray-500 text-sm">Nenhum fato aprendido ainda. Converse com a IA Mãe para começar.</p>
            ) : (
              <div className="space-y-2">
                {facts.map((f) => (
                  <div key={f.id} className="flex items-start gap-3 p-3 rounded-lg bg-white/3">
                    <div className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0 bg-green-400" />
                    <div className="flex-1">
                      <p className="text-gray-300 text-sm">{f.title}</p>
                      <p className="text-gray-600 text-xs mt-0.5">
                        {f.category} · via {f.source.toLowerCase()} · {new Date(f.createdAt).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => confirmFact(f.id)}
                        title="Marcar como alta prioridade"
                        className="p-1.5 text-green-400 hover:bg-green-500/10 rounded-lg transition"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteFact(f.id)}
                        title="Remover fato"
                        className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
