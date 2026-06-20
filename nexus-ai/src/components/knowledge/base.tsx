"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Upload,
  FileText,
  Search,
  Plus,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader,
  MoreVertical,
  Trash2,
  Eye,
  Download,
  Globe,
  Database,
  MessageSquare,
  FileSpreadsheet,
  FolderOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { ApprovalPanel } from "@/components/knowledge/approval-panel";
import { PromotionsPanel } from "@/components/knowledge/promotions-panel";
import { KnowledgeLayerBadge, KnowledgeLayersLegend, OperationalMemoryBadge } from "@/components/knowledge/layer-badge";

type DocStatus = "INDEXED" | "PENDING" | "PROCESSING" | "REJECTED" | "APPROVED";

type DocValidation = {
  recommendation?: string;
  summary?: string;
  score?: number;
  motherAnalysis?: string;
};

type DocRow = {
  id: string;
  name: string;
  type: string;
  size: number | null;
  status: DocStatus;
  category: string;
  project: string;
  knowledgeBaseId: string;
  chunks: number;
  createdAt: string;
  isProtected?: boolean;
  knowledgeLayer?: string;
  knowledgeLayerLabel?: string;
  metadata?: unknown;
  validation?: DocValidation | null;
};

const docTypeIcons: Record<string, React.ReactNode> = {
  PDF: <FileText className="w-4 h-4 text-red-400" />,
  WORD: <FileText className="w-4 h-4 text-blue-400" />,
  EXCEL: <FileSpreadsheet className="w-4 h-4 text-green-400" />,
  TXT: <FileText className="w-4 h-4 text-gray-400" />,
  URL: <Globe className="w-4 h-4 text-purple-400" />,
  QA: <MessageSquare className="w-4 h-4 text-yellow-400" />,
};

const statusConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  INDEXED: { label: "Indexado", icon: <CheckCircle className="w-3.5 h-3.5" />, color: "text-green-400 bg-green-500/10" },
  APPROVED: { label: "Aprovado", icon: <CheckCircle className="w-3.5 h-3.5" />, color: "text-green-400 bg-green-500/10" },
  PENDING: { label: "Pendente", icon: <Clock className="w-3.5 h-3.5" />, color: "text-yellow-400 bg-yellow-500/10" },
  PROCESSING: { label: "Processando", icon: <Loader className="w-3.5 h-3.5 animate-spin" />, color: "text-blue-400 bg-blue-500/10" },
  REJECTED: { label: "Rejeitado", icon: <AlertCircle className="w-3.5 h-3.5" />, color: "text-red-400 bg-red-500/10" },
};

function formatSize(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function KnowledgeBase() {
  const { activeChildAI, can } = useChildrenAi();
  const [documents, setDocuments] = useState<DocRow[]>([]);
  const [childKbId, setChildKbId] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>(["Todos"]);
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [activeTab, setActiveTab] = useState<"documents" | "manual" | "dashboard" | "approvals" | "promotions">("dashboard");
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [manualForm, setManualForm] = useState({ title: "", content: "", category: "Geral", tags: "", priority: "NORMAL" });

  const load = useCallback(async () => {
    if (!activeChildAI) {
      setDocuments([]);
      setChildKbId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [knowRes, dashRes] = await Promise.all([
        fetch(`/api/knowledge?childAIId=${activeChildAI.id}`),
        fetch("/api/memory/dashboard"),
      ]);
      if (knowRes.ok) {
        const data = await knowRes.json();
        setDocuments(data.documents ?? []);
        setChildKbId(data.childKnowledgeBaseId);
        const cats = [...new Set((data.documents ?? []).map((d: DocRow) => d.category))] as string[];
        setCategories(["Todos", ...cats]);
      }
      if (dashRes.ok) setDashboard(await dashRes.json());
    } catch {
      toast.error("Erro ao carregar base de conhecimento.");
    } finally {
      setLoading(false);
    }
  }, [activeChildAI?.id]);

  useEffect(() => { load(); }, [load]);

  const deleteDocument = async (doc: DocRow) => {
    if (doc.isProtected) {
      toast.error("Documentos da base protegida Athenas não podem ser excluídos.");
      return;
    }
    if (!can("knowledge:write")) return toast.error("Sem permissão.");
    if (!confirm(`Excluir "${doc.name}"?`)) return;

    const res = await fetch(`/api/knowledge/${doc.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      toast.success("Documento excluído.");
      load();
    } else {
      toast.error(data.error ?? "Erro ao excluir documento.");
    }
  };

  const uploadFile = async (file: File) => {
    if (!childKbId || !activeChildAI) return toast.error("Base de conhecimento não configurada.");
    if (!can("knowledge:write")) return toast.error("Sem permissão para upload.");
    const form = new FormData();
    form.append("file", file);
    form.append("knowledgeBaseId", childKbId);
    form.append("childAIId", activeChildAI.id);
    form.append("autoApprove", "false");
    const res = await fetch("/api/knowledge/upload", { method: "POST", body: form });
    if (res.ok) {
      toast.success("Documento enviado! Aguardando sua aprovação.");
      load();
    } else {
      const err = await res.json();
      toast.error(err.error ?? "Erro no upload.");
    }
  };

  const saveManual = async () => {
    if (!manualForm.title || !manualForm.content) return toast.error("Preencha título e conteúdo.");
    const res = await fetch("/api/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...manualForm,
          tags: manualForm.tags.split(",").map((t) => t.trim()).filter(Boolean),
          source: "MANUAL",
          childAIId: activeChildAI?.id,
        }),
    });
    if (res.ok) {
      toast.success("Memória operacional salva!");
      setManualForm({ title: "", content: "", category: "Geral", tags: "", priority: "NORMAL" });
      load();
    }
  };

  const filtered = documents.filter(
    (doc) =>
      (category === "Todos" || doc.category === category) &&
      doc.name.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: documents.length,
    indexed: documents.filter((d) => d.status === "INDEXED").length,
    pending: documents.filter((d) => d.status === "PENDING").length,
    totalChunks: documents.reduce((a, d) => a + d.chunks, 0),
  };

  if (!activeChildAI) {
    return (
      <div className="text-center py-16">
        <Database className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">Selecione uma IA Filha para gerenciar o conhecimento.</p>
      </div>
    );
  }

  if (loading && documents.length === 0) {
    return (
      <div className="flex justify-center py-20">
        <Loader className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Central de Conhecimento</h2>
          <p className="text-gray-400 mt-1">
            Ensine a {activeChildAI.name} — upload, análise e aprovação de conhecimento
          </p>
          <div className="mt-3">
            <KnowledgeLayersLegend />
          </div>
        </div>
      </div>

      <div className="flex gap-1 bg-white/3 p-1 rounded-xl w-fit">
        {[
          { id: "dashboard", label: "Dashboard" },
          { id: "approvals", label: `Aprovações${stats.pending > 0 ? ` (${stats.pending})` : ""}` },
          { id: "promotions", label: "Promoções" },
          { id: "documents", label: "Documentos" },
          { id: "manual", label: "Cadastro Manual" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-lg transition",
              activeTab === tab.id ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "dashboard" && dashboard && (
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Memórias", value: dashboard.stats.totalMemories },
            { label: "Documentos", value: dashboard.stats.totalDocuments },
            { label: "Indexados", value: dashboard.stats.indexedDocuments },
            { label: "Categorias", value: dashboard.stats.totalCategories },
          ].map((s) => (
            <div key={s.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4">
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-gray-500 text-xs mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "approvals" && (
        <ApprovalPanel
          documents={documents}
          onUpdate={load}
          canWrite={can("knowledge:write")}
        />
      )}

      {activeTab === "promotions" && activeChildAI && (
        <PromotionsPanel childAIId={activeChildAI.id} />
      )}

      {activeTab === "manual" && (
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-white font-semibold">Cadastrar Memória Operacional</h3>
              <p className="text-gray-500 text-sm mt-1">
                Camada 3 — fatos recentes do dia a dia (equipamento em manutenção, faltas, reclamações).
              </p>
            </div>
            <OperationalMemoryBadge />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <input value={manualForm.title} onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })} placeholder="Título" className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
            <select value={manualForm.category} onChange={(e) => setManualForm({ ...manualForm, category: e.target.value })} className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm">
              {(dashboard?.availableCategories ?? ["Geral"]).map((c: string) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <textarea value={manualForm.content} onChange={(e) => setManualForm({ ...manualForm, content: e.target.value })} placeholder="Conteúdo..." rows={5} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
          <button onClick={saveManual} className="nexus-gradient text-white px-4 py-2 rounded-lg text-sm font-medium">
            Salvar na Camada Operacional
          </button>
        </div>
      )}

      {activeTab === "documents" && (
        <>
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total de Fontes", value: stats.total, icon: FolderOpen, color: "text-purple-400 bg-purple-500/10" },
          { label: "Indexados", value: stats.indexed, icon: CheckCircle, color: "text-green-400 bg-green-500/10" },
          { label: "Pendentes", value: stats.pending, icon: Clock, color: "text-yellow-400 bg-yellow-500/10" },
          { label: "Chunks Vetorizados", value: stats.totalChunks, icon: Database, color: "text-blue-400 bg-blue-500/10" },
        ].map((stat) => (
          <div key={stat.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4">
            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mb-3", stat.color.split(" ")[1])}>
              <stat.icon className={cn("w-4 h-4", stat.color.split(" ")[0])} />
            </div>
            <div className="text-2xl font-bold text-white">{stat.value.toLocaleString()}</div>
            <div className="text-gray-500 text-xs mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      <div
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center transition",
          isDragging ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-purple-500/50"
        )}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) uploadFile(file);
        }}
      >
        <Upload className="w-10 h-10 text-gray-500 mx-auto mb-3" />
        <p className="text-white font-medium mb-1">Arraste e solte arquivos aqui</p>
        <p className="text-gray-500 text-sm mb-4">PDF, Word, Excel, TXT, CSV, Imagens — até 50MB</p>
        <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,.docx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadFile(f); }} />
        <button onClick={() => fileInputRef.current?.click()} className="bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
          Escolher Arquivos
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar documentos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <div className="flex gap-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition",
                category === cat ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Documents table */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Documento</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Camada</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Categoria</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Tamanho</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Chunks</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Status</th>
              <th className="text-right text-xs text-gray-500 font-medium px-5 py-3">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((doc) => {
              const status = statusConfig[doc.status] ?? statusConfig.PENDING;
              return (
                <tr key={doc.id} className="hover:bg-white/2 transition group">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {docTypeIcons[doc.type] ?? docTypeIcons.TXT}
                      <div>
                        <div className="text-white text-sm font-medium">{doc.name}</div>
                        <div className="text-gray-600 text-xs">{doc.type} · {doc.project} · {new Date(doc.createdAt).toLocaleDateString("pt-BR")}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <KnowledgeLayerBadge
                      isProtected={doc.isProtected}
                      metadata={doc.metadata}
                      category={doc.category}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs bg-white/5 text-gray-300 px-2 py-0.5 rounded-full">
                      {doc.category}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-400 text-sm">{formatSize(doc.size)}</td>
                  <td className="px-5 py-3 text-gray-400 text-sm">{doc.chunks || "—"}</td>
                  <td className="px-5 py-3">
                    <span className={cn("flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full w-fit", status.color)}>
                      {status.icon}
                      {status.label}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button className="p-1.5 text-gray-500 hover:text-white hover:bg-white/5 rounded-lg transition">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1.5 text-gray-500 hover:text-white hover:bg-white/5 rounded-lg transition">
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteDocument(doc)}
                        disabled={doc.isProtected}
                        title={doc.isProtected ? "Base protegida — não pode excluir" : "Excluir documento"}
                        className={cn(
                          "p-1.5 rounded-lg transition",
                          doc.isProtected
                            ? "text-gray-700 cursor-not-allowed"
                            : "text-gray-500 hover:text-red-400 hover:bg-red-500/5"
                        )}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Approval queue shortcut */}
      {activeTab === "documents" && stats.pending > 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-400 font-medium text-sm">
              {stats.pending} documento{stats.pending !== 1 ? "s" : ""} aguardando aprovação
            </span>
          </div>
          <p className="text-gray-400 text-sm mb-3">
            A IA nunca aprende em definitivo sem sua aprovação.
          </p>
          <button
            onClick={() => setActiveTab("approvals")}
            className="bg-yellow-500 hover:bg-yellow-400 text-black text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            Revisar pendentes
          </button>
        </div>
      )}
        </>
      )}
    </div>
  );
}
