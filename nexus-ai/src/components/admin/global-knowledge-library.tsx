"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  FileText,
  FolderOpen,
  Loader2,
  Search,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { KnowledgeLayerBadge } from "@/components/knowledge/layer-badge";

type DocRow = {
  id: string;
  name: string;
  type: string;
  size: number | null;
  status: string;
  category: string;
  project: string;
  chunks: number;
  createdAt: string;
  isProtected?: boolean;
  metadata?: unknown;
};

type CategoryItem = {
  id: string;
  name: string;
  count: number;
};

function formatSize(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatRelativeDate(dateStr: string) {
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "Há poucos minutos";
  if (diffHours < 24) return `Há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Ontem";
  if (diffDays < 7) return `Há ${diffDays} dias`;
  return date.toLocaleDateString("pt-BR");
}

const statusColors: Record<string, string> = {
  INDEXED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  PENDING: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  PROCESSING: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  REJECTED: "bg-red-500/10 text-red-400 border-red-500/20",
};

export function GlobalKnowledgeLibrary() {
  const [documents, setDocuments] = useState<DocRow[]>([]);
  const [orgKbId, setOrgKbId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/knowledge");
      if (!res.ok) throw new Error("Erro ao carregar biblioteca.");
      const data = await res.json();
      setDocuments(data.documents ?? []);
      setOrgKbId(data.orgKnowledgeBaseId ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo<CategoryItem[]>(() => {
    const counts = new Map<string, number>();
    for (const doc of documents) {
      const key = doc.category || "Geral";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ id: name.toLowerCase(), name, count }))
      .sort((a, b) => b.count - a.count);
  }, [documents]);

  const filtered = useMemo(() => {
    return documents.filter((doc) => {
      const matchesCategory =
        !activeCategory || doc.category.toLowerCase() === activeCategory.toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        doc.project.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [documents, activeCategory, searchQuery]);

  const uploadFile = async (file: File) => {
    if (!orgKbId) {
      toast.error("Base de conhecimento da organização não configurada.");
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("knowledgeBaseId", orgKbId);
      form.append("autoApprove", "false");

      const res = await fetch("/api/knowledge/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro no upload.");

      toast.success("Documento enviado. Revise em Ensinar IA Mãe se estiver pendente.");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro no upload.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] bg-[#030712]">
      <div className="p-8 pb-4 border-b border-slate-800/60 bg-slate-950/50">
        <div className="mb-4">
          <Link href="/admin/nexus">
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-slate-200 hover:bg-slate-800 -ml-3"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para Dashboard
            </Button>
          </Link>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-100 flex items-center gap-3">
              <FolderOpen className="h-8 w-8 text-indigo-500" />
              Banco Global de Conhecimento
            </h2>
            <p className="text-slate-400 mt-1">
              Documentos indexados da organização — base da IA Mãe e herança para IAs Filhas.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/nexus/mother-ai/teach">
              <Button variant="outline" className="border-slate-700 text-slate-200">
                Ensinar IA Mãe
              </Button>
            </Link>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              disabled={uploading || !orgKbId}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Upload className="h-4 w-4 mr-2" />
              )}
              Upload Manual
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.docx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadFile(file);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        <div className="relative max-w-2xl">
          <Search className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nome, categoria ou projeto..."
            className="pl-11 h-12 bg-slate-900 border-slate-700 text-slate-200 focus-visible:ring-indigo-500 shadow-inner rounded-xl"
          />
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-64 border-r border-slate-800 bg-slate-950/30 overflow-y-auto p-4 hidden md:block shrink-0">
          <h3 className="text-xs uppercase tracking-widest font-bold text-slate-500 mb-4 px-2">
            Categorias
          </h3>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveCategory(null)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                activeCategory === null
                  ? "bg-indigo-500/10 text-indigo-400 font-medium"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
              )}
            >
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4" />
                Todos
              </div>
              <Badge variant="outline" className="text-[10px] bg-slate-950 border-slate-800 text-slate-500">
                {documents.length}
              </Badge>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.name)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors group",
                  activeCategory === cat.name
                    ? "bg-slate-800 text-slate-200 font-medium"
                    : "text-slate-400 hover:bg-slate-900/80 hover:text-slate-200"
                )}
              >
                <span className="truncate">{cat.name}</span>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-slate-950 border-slate-800 text-slate-500 group-hover:border-slate-700"
                >
                  {cat.count}
                </Badge>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-950/20">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
            </div>
          ) : (
            <Card className="bg-slate-900/50 border-slate-800 shadow-xl">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-950/80">
                    <TableRow className="border-slate-800 hover:bg-transparent">
                      <TableHead className="text-slate-400 font-medium">Documento</TableHead>
                      <TableHead className="text-slate-400 font-medium">Camada</TableHead>
                      <TableHead className="text-slate-400 font-medium">Categoria</TableHead>
                      <TableHead className="text-slate-400 font-medium">Status</TableHead>
                      <TableHead className="text-slate-400 font-medium">Tamanho</TableHead>
                      <TableHead className="text-slate-400 font-medium">Atualizado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((doc) => (
                      <TableRow
                        key={doc.id}
                        className="border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                      >
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded bg-slate-950 border border-slate-800">
                              <FileText className="h-4 w-4 text-indigo-400" />
                            </div>
                            <div>
                              <span className="text-slate-200 text-sm block">{doc.name}</span>
                              <span className="text-xs text-slate-500 mt-0.5">
                                {doc.project} · {doc.chunks} chunks
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <KnowledgeLayerBadge
                            isProtected={doc.isProtected}
                            metadata={doc.metadata}
                            category={doc.category}
                          />
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-slate-950 border-slate-700 text-slate-300 font-normal">
                            {doc.category}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("font-normal", statusColors[doc.status] ?? statusColors.PENDING)}
                          >
                            {doc.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-400 text-sm">{formatSize(doc.size)}</TableCell>
                        <TableCell>
                          <span className="text-slate-300 text-sm flex items-center gap-1">
                            <Clock className="h-3 w-3 text-slate-500" />
                            {formatRelativeDate(doc.createdAt)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}

                    {filtered.length === 0 && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-48 text-center">
                          <div className="flex flex-col items-center justify-center text-slate-500">
                            <Search className="h-10 w-10 mb-3 opacity-20" />
                            <p>Nenhum documento encontrado.</p>
                            <Link href="/admin/nexus/mother-ai/teach" className="text-indigo-400 text-sm mt-2 hover:underline">
                              Enviar primeiro documento
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
