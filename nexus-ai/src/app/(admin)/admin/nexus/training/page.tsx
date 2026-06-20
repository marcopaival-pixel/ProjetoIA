"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  FileText,
  FolderOpen,
  Link as LinkIcon,
  Loader2,
  Server,
  Trash2,
  UploadCloud,
  Video,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type DocStatus = "PENDING" | "PROCESSING" | "INDEXED" | "REJECTED" | "APPROVED";

type QueueItem = {
  id: string;
  name: string;
  type: string;
  status: DocStatus;
  progress: number;
};

function mapDocToQueue(doc: { id: string; name: string; type: string; status: DocStatus }): QueueItem {
  let progress = 0;
  if (doc.status === "PROCESSING") progress = 55;
  if (doc.status === "INDEXED" || doc.status === "APPROVED") progress = 100;
  if (doc.status === "PENDING") progress = 10;

  return {
    id: doc.id,
    name: doc.name,
    type: doc.type.toLowerCase(),
    status: doc.status,
    progress,
  };
}

function getStatusColor(status: DocStatus) {
  switch (status) {
    case "PENDING":
      return "text-slate-500 bg-slate-500/10 border-slate-500/20";
    case "PROCESSING":
      return "text-indigo-400 bg-indigo-400/10 border-indigo-400/20";
    case "INDEXED":
    case "APPROVED":
      return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
    case "REJECTED":
      return "text-red-400 bg-red-400/10 border-red-400/20";
    default:
      return "text-slate-400";
  }
}

function getStatusLabel(status: DocStatus) {
  switch (status) {
    case "PENDING":
      return "Aguardando aprovação";
    case "PROCESSING":
      return "Vetorizando";
    case "INDEXED":
      return "Indexado";
    case "APPROVED":
      return "Aprovado";
    case "REJECTED":
      return "Rejeitado";
    default:
      return status;
  }
}

function getTypeIcon(type: string) {
  if (type.includes("video") || type === "mp4") return <Video className="h-4 w-4 text-pink-400" />;
  if (type.includes("url")) return <LinkIcon className="h-4 w-4 text-blue-400" />;
  return <FileText className="h-4 w-4 text-amber-400" />;
}

export default function NexusTrainingCenter() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [orgKbId, setOrgKbId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadQueue = useCallback(async () => {
    const res = await fetch("/api/knowledge");
    if (!res.ok) return;
    const data = await res.json();
    setOrgKbId(data.orgKnowledgeBaseId ?? null);
    const active = (data.documents ?? [])
      .filter((d: { status: DocStatus }) =>
        ["PENDING", "PROCESSING", "INDEXED", "REJECTED"].includes(d.status)
      )
      .slice(0, 20)
      .map(mapDocToQueue);
    setQueue(active);
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    const hasProcessing = queue.some((q) => q.status === "PROCESSING" || q.status === "PENDING");
    if (!hasProcessing) return;
    const interval = setInterval(loadQueue, 4000);
    return () => clearInterval(interval);
  }, [queue, loadQueue]);

  const uploadFile = async (file: File, autoApprove = true) => {
    if (!orgKbId) {
      toast.error("Base de conhecimento não configurada.");
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("knowledgeBaseId", orgKbId);
      form.append("autoApprove", autoApprove ? "true" : "false");

      const res = await fetch("/api/knowledge/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro no upload.");

      toast.success(autoApprove ? "Arquivo em processamento." : "Enviado — aguardando aprovação.");
      await loadQueue();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro no upload.");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    files.forEach((file) => uploadFile(file, true));
  };

  const handleAddUrl = async () => {
    if (!urlInput.trim()) return;
    const blob = new Blob([urlInput.trim()], { type: "text/plain" });
    const file = new File([blob], `${urlInput.trim().slice(0, 60)}.url.txt`, { type: "text/plain" });
    await uploadFile(file, true);
    setUrlInput("");
  };

  const handleRemove = async (id: string) => {
    const res = await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
    if (res.ok) {
      setQueue((prev) => prev.filter((item) => item.id !== id));
      toast.success("Removido da fila.");
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Não foi possível remover.");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6 bg-slate-950/50 min-h-screen">
      <div className="mb-2">
        <Link href="/admin/nexus">
          <Button variant="ghost" size="sm" className="text-slate-400 hover:text-slate-200 hover:bg-slate-800 -ml-3">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para Dashboard
          </Button>
        </Link>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-100 flex items-center gap-3">
            <Zap className="h-8 w-8 text-indigo-500" />
            Central de Treinamento
          </h2>
          <p className="text-slate-400 mt-1">
            Upload real para a base da IA Mãe — extração, validação e embeddings automáticos.
          </p>
        </div>
        <Link href="/admin/nexus/knowledge">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
            <FolderOpen className="h-4 w-4" />
            Acessar Banco Global
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-lg text-slate-200">Ingestão de Dados</CardTitle>
            <CardDescription>PDF, DOCX, XLSX, CSV, TXT — pipeline RAG completo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center transition-all cursor-pointer",
                isDragging ? "border-indigo-500 bg-indigo-500/10" : "border-slate-700 hover:border-slate-600 hover:bg-slate-800/30",
                uploading && "opacity-60 pointer-events-none"
              )}
            >
              {uploading ? (
                <Loader2 className="h-10 w-10 text-indigo-400 animate-spin mb-4" />
              ) : (
                <UploadCloud className={cn("h-10 w-10 mb-4", isDragging ? "text-indigo-400" : "text-slate-400")} />
              )}
              <h3 className="text-lg font-medium text-slate-200">Arraste arquivos ou clique aqui</h3>
              <p className="text-sm text-slate-400 mt-2 max-w-xs">Indexação automática com autoApprove ativo.</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.docx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadFile(file, true);
                e.target.value = "";
              }}
            />

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-800" />
              <span className="flex-shrink-0 mx-4 text-slate-500 text-xs uppercase tracking-wider">URL / Wiki</span>
              <div className="flex-grow border-t border-slate-800" />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkIcon className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <Input
                  placeholder="https://sua-empresa.com/wiki"
                  className="pl-10 bg-slate-950 border-slate-800 text-slate-200 focus-visible:ring-indigo-500"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddUrl()}
                />
              </div>
              <Button
                onClick={handleAddUrl}
                disabled={!urlInput.trim() || uploading}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              >
                Adicionar URL
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 border-slate-800 flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg text-slate-200 flex items-center gap-2">
              <Server className="h-5 w-5 text-indigo-400" />
              Fila de Processamento
            </CardTitle>
            <CardDescription>Status real dos documentos na base (poll a cada 4s).</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto max-h-[500px] pr-2">
            <div className="space-y-4">
              {queue.length === 0 ? (
                <div className="text-center p-8 text-slate-500 flex flex-col items-center">
                  <Database className="h-10 w-10 mb-3 opacity-20" />
                  <p>A fila está vazia. Envie um arquivo para iniciar.</p>
                </div>
              ) : (
                queue.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-lg bg-slate-950 border border-slate-800/60 relative overflow-hidden group"
                  >
                    {item.status === "PROCESSING" && (
                      <div
                        className="absolute top-0 left-0 h-full bg-indigo-500/5 transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 overflow-hidden min-w-0">
                        <div className="p-2 rounded bg-slate-900 border border-slate-800 shrink-0">
                          {getTypeIcon(item.type)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-200 truncate" title={item.name}>
                            {item.name}
                          </p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0 border", getStatusColor(item.status))}>
                              {getStatusLabel(item.status)}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.status === "INDEXED" || item.status === "APPROVED" ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : item.status === "PROCESSING" ? (
                          <Loader2 className="h-5 w-5 text-indigo-400 animate-spin" />
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-500 opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-red-500/10"
                          onClick={() => handleRemove(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
