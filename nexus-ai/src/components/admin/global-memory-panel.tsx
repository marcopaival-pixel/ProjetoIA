"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Archive,
  BrainCircuit,
  CheckCircle2,
  Database,
  FolderTree,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Send,
  Shield,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type PackageRow = {
  id: string;
  name: string;
  segment: string | null;
  accessLevel: string;
  categories: { id: string; name: string; slug: string }[];
  versions: {
    id: string;
    versionTag: string;
    status: string;
    isPublished: boolean;
    _count: { globalMemories: number; backups: number };
  }[];
};

type MemoryRow = {
  id: string;
  title: string | null;
  content: string;
  status: string;
  categoryId: string | null;
  category: { id: string; name: string } | null;
};

type VersionDetail = {
  id: string;
  versionTag: string;
  status: string;
  isPublished: boolean;
  releaseNotes: string | null;
  motherVerdict: { recommendation?: string; motherAnalysis?: string; summary?: string } | null;
  package: {
    id: string;
    name: string;
    segment: string | null;
    categories: { id: string; name: string; slug: string }[];
  };
  globalMemories: MemoryRow[];
  backups: { id: string; label: string; createdAt: string }[];
};

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-500/10 text-slate-300 border-slate-600",
  PENDING_REVIEW: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  APPROVED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  PUBLISHED: "bg-indigo-500/10 text-indigo-300 border-indigo-500/30",
  ARCHIVED: "bg-gray-500/10 text-gray-400 border-gray-600",
};

export function GlobalMemoryPanel() {
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [versionDetail, setVersionDetail] = useState<VersionDetail | null>(null);
  const [audit, setAudit] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [memoryForm, setMemoryForm] = useState({
    title: "",
    content: "",
    categoryId: "",
  });

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId) ?? null,
    [packages, selectedPackageId]
  );

  const loadTree = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/global-knowledge");
      if (!res.ok) throw new Error("Falha ao carregar Global Memory.");
      const data = await res.json();
      const list = data.packages ?? [];
      setPackages(list);
      if (!selectedPackageId && list[0]) setSelectedPackageId(list[0].id);
      if (!selectedVersionId && list[0]?.versions?.[0]) setSelectedVersionId(list[0].versions[0].id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar.");
    } finally {
      setLoading(false);
    }
  }, [selectedPackageId, selectedVersionId]);

  const loadVersion = useCallback(async (versionId: string) => {
    const [versionRes, auditRes] = await Promise.all([
      fetch(`/api/admin/global-knowledge/versions/${versionId}`),
      fetch(`/api/admin/global-knowledge/versions/${versionId}?audit=1`),
    ]);
    if (versionRes.ok) {
      const data = await versionRes.json();
      setVersionDetail(data.version);
    }
    if (auditRes.ok) {
      const data = await auditRes.json();
      setAudit(data.audit ?? []);
    }
  }, []);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  useEffect(() => {
    if (selectedVersionId) loadVersion(selectedVersionId);
  }, [selectedVersionId, loadVersion]);

  useEffect(() => {
    if (selectedPackage?.versions?.[0] && !selectedVersionId) {
      setSelectedVersionId(selectedPackage.versions[0].id);
    }
  }, [selectedPackage, selectedVersionId]);

  const seedDefaults = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/global-knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao inicializar.");
      toast.success(`${data.total} pacote(s) criado(s).`);
      await loadTree();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro.");
    } finally {
      setSaving(false);
    }
  };

  const runVersionAction = async (action: string, extra?: Record<string, unknown>) => {
    if (!selectedVersionId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/global-knowledge/versions/${selectedVersionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Operação falhou.");
      toast.success("Operação concluída.");
      await Promise.all([loadTree(), loadVersion(selectedVersionId)]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro.");
    } finally {
      setSaving(false);
    }
  };

  const addMemory = async () => {
    if (!selectedVersionId || !memoryForm.title || !memoryForm.content) {
      toast.error("Preencha título e conteúdo.");
      return;
    }
    await runVersionAction("memory", {
      title: memoryForm.title,
      content: memoryForm.content,
      categoryId: memoryForm.categoryId || null,
    });
    setMemoryForm({ title: "", content: "", categoryId: "" });
  };

  const deleteMemory = async (id: string) => {
    if (!confirm("Excluir esta memória global?")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/global-knowledge/memories/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro ao excluir.");
      toast.success("Memória removida.");
      if (selectedVersionId) await loadVersion(selectedVersionId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro.");
    } finally {
      setSaving(false);
    }
  };

  const createDraftVersion = async () => {
    if (!selectedPackageId) return;
    const tag = prompt("Tag da nova versão (ex: v1.1.0):", "v1.1.0");
    if (!tag) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/global-knowledge/packages/${selectedPackageId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          versionTag: tag,
          cloneFromVersionId: selectedVersionId,
          releaseNotes: "Nova versão em rascunho.",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao criar versão.");
      toast.success(`Versão ${tag} criada.`);
      setSelectedVersionId(data.version.id);
      await loadTree();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && packages.length === 0) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-10 w-10 text-indigo-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-[#030712]">
      <div className="border-b border-slate-800 px-6 py-4 flex flex-wrap items-center gap-3">
        <Link href="/admin/nexus">
          <Button variant="ghost" size="sm" className="text-slate-400">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Nexus
          </Button>
        </Link>
        <Database className="h-6 w-6 text-indigo-400" />
        <div>
          <h1 className="text-xl font-bold text-white">Global Memory — ATHENAS IA Mãe</h1>
          <p className="text-xs text-slate-500">Biblioteca central para gerar IAs Filhas por segmento</p>
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" onClick={loadTree} disabled={loading} className="border-slate-700">
            <RefreshCw className="h-4 w-4 mr-1" /> Atualizar
          </Button>
          <Button size="sm" onClick={seedDefaults} disabled={saving} className="bg-indigo-600">
            <Plus className="h-4 w-4 mr-1" /> Inicializar segmentos
          </Button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Packages */}
        <aside className="w-72 border-r border-slate-800 overflow-y-auto p-4 shrink-0">
          <h2 className="text-xs uppercase tracking-widest text-slate-500 mb-3 flex items-center gap-2">
            <FolderTree className="h-3 w-3" /> Pacotes
          </h2>
          <div className="space-y-2">
            {packages.map((pkg) => (
              <button
                key={pkg.id}
                type="button"
                onClick={() => {
                  setSelectedPackageId(pkg.id);
                  setSelectedVersionId(pkg.versions[0]?.id ?? null);
                }}
                className={cn(
                  "w-full text-left p-3 rounded-lg border transition",
                  selectedPackageId === pkg.id
                    ? "border-indigo-500/50 bg-indigo-500/10"
                    : "border-slate-800 hover:border-slate-700"
                )}
              >
                <div className="text-sm font-medium text-white">{pkg.segment ?? pkg.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{pkg.name}</div>
                <div className="flex gap-1 mt-2 flex-wrap">
                  <Badge variant="outline" className="text-[10px] border-slate-700">
                    {pkg.accessLevel}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] border-slate-700">
                    {pkg.categories.length} cat.
                  </Badge>
                </div>
              </button>
            ))}
            {packages.length === 0 && (
              <p className="text-sm text-slate-500">Clique em Inicializar segmentos.</p>
            )}
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {selectedPackage && (
            <>
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-sm text-slate-400">Versões:</span>
                {selectedPackage.versions.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVersionId(v.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs border",
                      selectedVersionId === v.id
                        ? "border-indigo-500 bg-indigo-500/10 text-indigo-200"
                        : "border-slate-800 text-slate-400"
                    )}
                  >
                    {v.versionTag}
                    {v.isPublished && " ★"}
                  </button>
                ))}
                <Button size="sm" variant="outline" onClick={createDraftVersion} className="border-slate-700 text-xs">
                  + Nova versão
                </Button>
              </div>

              {versionDetail && (
                <>
                  <div className="flex flex-wrap gap-2 items-center">
                    <Badge variant="outline" className={statusColors[versionDetail.status] ?? ""}>
                      {versionDetail.status}
                    </Badge>
                    {versionDetail.motherVerdict?.recommendation && (
                      <Badge variant="outline" className="border-purple-500/30 text-purple-300">
                        IA Mãe: {versionDetail.motherVerdict.recommendation}
                      </Badge>
                    )}
                    <div className="ml-auto flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" disabled={saving || versionDetail.status !== "DRAFT"} onClick={() => runVersionAction("submit")}>
                        <Send className="h-3 w-3 mr-1" /> Submeter
                      </Button>
                      <Button size="sm" variant="outline" disabled={saving || versionDetail.status !== "PENDING_REVIEW"} onClick={() => runVersionAction("approve")}>
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Aprovar
                      </Button>
                      <Button size="sm" disabled={saving || !["APPROVED", "PUBLISHED"].includes(versionDetail.status)} onClick={() => runVersionAction("publish")} className="bg-indigo-600">
                        <Upload className="h-3 w-3 mr-1" /> Publicar
                      </Button>
                      <Button size="sm" variant="outline" disabled={saving} onClick={() => runVersionAction("backup", { label: `Backup ${versionDetail.versionTag}` })}>
                        <Archive className="h-3 w-3 mr-1" /> Backup
                      </Button>
                    </div>
                  </div>

                  {versionDetail.motherVerdict?.motherAnalysis && (
                    <Card className="bg-slate-900/50 border-purple-500/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2 text-purple-300">
                          <BrainCircuit className="h-4 w-4" /> Parecer IA Mãe
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm text-slate-400">
                        {versionDetail.motherVerdict.motherAnalysis}
                      </CardContent>
                    </Card>
                  )}

                  <div className="grid lg:grid-cols-2 gap-6">
                    <Card className="bg-slate-900/50 border-slate-800">
                      <CardHeader>
                        <CardTitle className="text-sm text-slate-200">Nova memória global</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Input
                          placeholder="Título"
                          value={memoryForm.title}
                          onChange={(e) => setMemoryForm({ ...memoryForm, title: e.target.value })}
                          className="bg-slate-950 border-slate-800"
                        />
                        <select
                          value={memoryForm.categoryId}
                          onChange={(e) => setMemoryForm({ ...memoryForm, categoryId: e.target.value })}
                          className="w-full rounded-md bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                        >
                          <option value="">Categoria...</option>
                          {versionDetail.package.categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <textarea
                          placeholder="Conteúdo da memória (conhecimento base do segmento)..."
                          value={memoryForm.content}
                          onChange={(e) => setMemoryForm({ ...memoryForm, content: e.target.value })}
                          rows={6}
                          className="w-full rounded-md bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                        />
                        <Button onClick={addMemory} disabled={saving || versionDetail.status !== "DRAFT"} className="bg-indigo-600">
                          <Save className="h-4 w-4 mr-1" /> Salvar memória
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="bg-slate-900/50 border-slate-800">
                      <CardHeader>
                        <CardTitle className="text-sm text-slate-200 flex items-center gap-2">
                          <Shield className="h-4 w-4 text-emerald-400" />
                          Histórico ({audit.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="max-h-64 overflow-y-auto space-y-2">
                        {audit.map((log) => (
                          <div key={log.id} className="text-xs border-b border-slate-800 pb-2">
                            <div className="text-slate-300">{log.summary}</div>
                            <div className="text-slate-600 mt-0.5">
                              {log.action} · {new Date(log.createdAt).toLocaleString("pt-BR")}
                            </div>
                          </div>
                        ))}
                        {audit.length === 0 && <p className="text-slate-500 text-sm">Nenhum evento ainda.</p>}
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-300">
                      Memórias ({versionDetail.globalMemories.length})
                    </h3>
                    {versionDetail.globalMemories.map((mem) => (
                      <div key={mem.id} className="p-4 rounded-lg border border-slate-800 bg-slate-950/50">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-white font-medium">{mem.title ?? "Sem título"}</div>
                            <div className="text-xs text-slate-500 mt-1">
                              {mem.category?.name ?? "Geral"} · {mem.status}
                            </div>
                            <p className="text-sm text-slate-400 mt-2 line-clamp-4">{mem.content}</p>
                          </div>
                          {versionDetail.status === "DRAFT" && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-slate-500 hover:text-red-400"
                              onClick={() => deleteMemory(mem.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
