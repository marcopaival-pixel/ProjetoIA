"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpCircle, CheckCircle, Clock, Loader, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { KnowledgeLayerBadge } from "@/components/knowledge/layer-badge";

type PromotionRow = {
  documentId: string;
  documentName: string;
  status: string;
  category: string;
  childAIName: string;
  chunks: number;
  promotedFromMemoryId: string;
  promotedAt: string;
  promotedByName: string | null;
  validation: {
    recommendation?: string;
    summary?: string;
    score?: number;
  } | null;
};

const statusConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  INDEXED: {
    label: "Indexado",
    icon: <CheckCircle className="w-3.5 h-3.5" />,
    color: "text-green-400 bg-green-500/10",
  },
  PENDING: {
    label: "Pendente",
    icon: <Clock className="w-3.5 h-3.5" />,
    color: "text-yellow-400 bg-yellow-500/10",
  },
  REJECTED: {
    label: "Rejeitado",
    icon: <AlertCircle className="w-3.5 h-3.5" />,
    color: "text-red-400 bg-red-500/10",
  },
};

type PromotionsPanelProps = {
  childAIId: string;
};

export function PromotionsPanel({ childAIId }: PromotionsPanelProps) {
  const [promotions, setPromotions] = useState<PromotionRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/knowledge/promotions?childAIId=${childAIId}`);
      if (res.ok) {
        const data = await res.json();
        setPromotions(data.promotions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [childAIId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader className="w-6 h-6 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (promotions.length === 0) {
    return (
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-8 text-center">
        <ArrowUpCircle className="w-10 h-10 text-gray-600 mx-auto mb-3" />
        <p className="text-gray-400 text-sm">
          Nenhuma memória operacional foi promovida para a Camada Empresa ainda.
        </p>
        <p className="text-gray-600 text-xs mt-2">
          Use o botão ↑ no painel de Memória Operacional para promover fatos importantes.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-white/5">
        <h3 className="text-white font-semibold">Histórico de Promoções</h3>
        <p className="text-gray-500 text-sm mt-1">
          Memórias operacionais elevadas à Camada Empresa (Camada 3 → 2)
        </p>
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-white/5">
            <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Documento</th>
            <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Camada</th>
            <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Promovido em</th>
            <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Por</th>
            <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">IA Mãe</th>
            <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {promotions.map((row) => {
            const status = statusConfig[row.status] ?? statusConfig.PENDING;
            const recommendation = row.validation?.recommendation;
            return (
              <tr key={row.documentId} className="hover:bg-white/2 transition">
                <td className="px-5 py-3">
                  <div className="text-white text-sm font-medium">{row.documentName}</div>
                  <div className="text-gray-600 text-xs mt-0.5">
                    {row.category} · {row.chunks} chunks · memória {row.promotedFromMemoryId.slice(0, 8)}…
                  </div>
                </td>
                <td className="px-5 py-3">
                  <KnowledgeLayerBadge metadata={{ knowledgeLayer: "empresa" }} category={row.category} />
                </td>
                <td className="px-5 py-3 text-gray-400 text-sm">
                  {new Date(row.promotedAt).toLocaleString("pt-BR")}
                </td>
                <td className="px-5 py-3 text-gray-400 text-sm">{row.promotedByName ?? "—"}</td>
                <td className="px-5 py-3">
                  {recommendation ? (
                    <span
                      className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        recommendation === "APPROVE" && "bg-green-500/10 text-green-400",
                        recommendation === "REVIEW" && "bg-yellow-500/10 text-yellow-400",
                        recommendation === "REJECT" && "bg-red-500/10 text-red-400"
                      )}
                    >
                      {recommendation}
                    </span>
                  ) : (
                    <span className="text-gray-600 text-xs">—</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <span
                    className={cn(
                      "flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full w-fit",
                      status.color
                    )}
                  >
                    {status.icon}
                    {status.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
