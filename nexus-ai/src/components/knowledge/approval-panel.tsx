"use client";

import { useState } from "react";
import {
  CheckCircle,
  XCircle,
  Eye,
  Loader2,
  AlertCircle,
  FileText,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { KnowledgeLayerBadge } from "@/components/knowledge/layer-badge";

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
  status: string;
  createdAt: string;
  isProtected?: boolean;
  metadata?: unknown;
  validation?: DocValidation | null;
};

type ReviewData = {
  id: string;
  name: string;
  contentPreview: string;
  content: string | null;
  type: string;
  size: number | null;
  validation?: DocValidation | null;
};

const validationStyles: Record<string, string> = {
  APPROVE: "text-green-400 bg-green-500/10 border-green-500/20",
  REVIEW: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  REJECT: "text-red-400 bg-red-500/10 border-red-500/20",
};

export function ApprovalPanel({
  documents,
  onUpdate,
  canWrite,
}: {
  documents: DocRow[];
  onUpdate: () => void;
  canWrite: boolean;
}) {
  const [reviewing, setReviewing] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const pending = documents.filter((d) => d.status === "PENDING");

  const handleAction = async (documentId: string, action: "approve" | "reject" | "review") => {
    setLoading(documentId + action);
    try {
      const res = await fetch("/api/knowledge/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro na operação");

      if (action === "review") {
        setReviewing(data);
      } else if (action === "approve") {
        toast.success("Conhecimento aprovado! Indexação iniciada.");
        setReviewing(null);
        onUpdate();
      } else {
        toast.success("Documento rejeitado.");
        setReviewing(null);
        onUpdate();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro na operação");
    } finally {
      setLoading(null);
    }
  };

  if (pending.length === 0) {
    return (
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-8 text-center">
        <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
        <p className="text-white font-medium">Nenhum aprendizado pendente</p>
        <p className="text-gray-500 text-sm mt-1">Todos os documentos foram revisados.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-yellow-400" />
          <p className="text-yellow-300 text-sm font-medium">
            {pending.length} item(ns) aguardando sua aprovação
          </p>
        </div>
        <p className="text-gray-400 text-xs mt-1">
          A IA Mãe analisa cada documento antes de você aprovar. Conteúdo rejeitado não entra na base.
        </p>
      </div>

      <div className="space-y-3">
        {pending.map((doc) => (
          <div
            key={doc.id}
            className="bg-[#0d0d14] border border-white/5 rounded-xl p-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <FileText className="w-5 h-5 text-purple-400 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <p className="text-white font-medium truncate">{doc.name}</p>
                  <KnowledgeLayerBadge metadata={doc.metadata} />
                </div>
                <p className="text-gray-500 text-xs">
                  {doc.type} · {new Date(doc.createdAt).toLocaleDateString("pt-BR")}
                </p>
                {doc.validation && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border",
                        validationStyles[doc.validation.recommendation ?? "REVIEW"] ??
                          validationStyles.REVIEW
                      )}
                    >
                      <Sparkles className="w-3 h-3" />
                      IA Mãe: {doc.validation.recommendation ?? "REVIEW"}
                      {typeof doc.validation.score === "number" && ` · ${doc.validation.score}/100`}
                    </span>
                    {doc.validation.summary && (
                      <span className="text-gray-500 text-xs truncate">{doc.validation.summary}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
            {canWrite && (
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => handleAction(doc.id, "review")}
                  disabled={!!loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-gray-300 hover:text-white text-xs transition"
                >
                  {loading === doc.id + "review" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  Revisar
                </button>
                <button
                  onClick={() => handleAction(doc.id, "approve")}
                  disabled={!!loading || doc.validation?.recommendation === "REJECT"}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 text-xs transition disabled:opacity-40"
                >
                  {loading === doc.id + "approve" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle className="w-3.5 h-3.5" />
                  )}
                  Aprovar
                </button>
                <button
                  onClick={() => handleAction(doc.id, "reject")}
                  disabled={!!loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs transition"
                >
                  {loading === doc.id + "reject" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  Rejeitar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {reviewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-5 border-b border-white/10">
              <h3 className="text-white font-semibold">{reviewing.name}</h3>
              <p className="text-gray-500 text-sm mt-1">Revisão de conhecimento — Camada 2 (Empresa)</p>
            </div>

            {reviewing.validation && (
              <div className="px-5 pt-4">
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-indigo-300 text-sm font-medium">
                    <Sparkles className="w-4 h-4" />
                    Parecer da IA Mãe (Centro de Conhecimento)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full border",
                        validationStyles[reviewing.validation.recommendation ?? "REVIEW"]
                      )}
                    >
                      {reviewing.validation.recommendation ?? "REVIEW"}
                      {typeof reviewing.validation.score === "number" &&
                        ` · Score ${reviewing.validation.score}/100`}
                    </span>
                  </div>
                  {reviewing.validation.summary && (
                    <p className="text-gray-300 text-sm">{reviewing.validation.summary}</p>
                  )}
                  {reviewing.validation.motherAnalysis && (
                    <p className="text-gray-400 text-xs leading-relaxed">
                      {reviewing.validation.motherAnalysis}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5">
              <p className="text-gray-300 text-sm whitespace-pre-wrap leading-relaxed">
                {reviewing.content ?? reviewing.contentPreview}
              </p>
            </div>
            {canWrite && (
              <div className="p-5 border-t border-white/10 flex gap-3 justify-end">
                <button
                  onClick={() => setReviewing(null)}
                  className="px-4 py-2 rounded-lg text-gray-400 hover:text-white text-sm"
                >
                  Fechar
                </button>
                <button
                  onClick={() => handleAction(reviewing.id, "reject")}
                  className="px-4 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm hover:bg-red-500/20"
                >
                  Rejeitar
                </button>
                <button
                  onClick={() => handleAction(reviewing.id, "approve")}
                  disabled={reviewing.validation?.recommendation === "REJECT"}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-40",
                    "bg-green-600 hover:bg-green-500 text-white"
                  )}
                >
                  Aprovar e adicionar à base
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
