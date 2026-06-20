"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

type Overview = {
  summary: {
    totalListed: number;
    fromLab: number;
    totalInstalls: number;
    activeOrganizations: number;
    liveDeployments: number;
  };
  topTemplates: {
    id: string;
    name: string;
    segment: string;
    installs: number;
    rating: number;
    source: string;
  }[];
  recentInstalls: {
    id: string;
    description: string;
    createdAt: string;
    templateId?: string;
  }[];
};

export default function AdminMarketplacePage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/marketplace");
      if (!res.ok) throw new Error("Falha ao carregar.");
      setData(await res.json());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex-1 space-y-6 p-8 pt-6 bg-[#030712] min-h-screen">
      <Link href="/admin/nexus">
        <Button variant="ghost" size="sm" className="text-slate-400 -ml-3">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
      </Link>

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-100 flex items-center gap-3">
            <ShoppingBag className="h-8 w-8 text-indigo-500" />
            Marketplace — Visão Global
          </h2>
          <p className="text-slate-400 mt-1">Monetização em escala: templates, instalações e deployments.</p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading} className="border-slate-700">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
          Atualizar
        </Button>
      </div>

      {data && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: "Templates listados", value: data.summary.totalListed },
            { label: "Do Laboratório", value: data.summary.fromLab },
            { label: "Instalações (DB)", value: data.summary.totalInstalls },
            { label: "Deployments ativos", value: data.summary.liveDeployments },
            { label: "Orgs ativas", value: data.summary.activeOrganizations },
          ].map((kpi) => (
            <div key={kpi.label} className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-500">{kpi.label}</div>
              <div className="text-xl font-bold text-slate-100">{kpi.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-200 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              Top Templates
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading && !data ? (
              <Loader2 className="h-8 w-8 animate-spin text-indigo-400 mx-auto" />
            ) : data?.topTemplates.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhum template publicado ainda.</p>
            ) : (
              <div className="space-y-3">
                {data?.topTemplates.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-200">{t.name}</span>
                        {t.source === "lab" && (
                          <Badge className="bg-violet-500/10 text-violet-300 border-violet-500/30 text-[10px]">
                            <Sparkles className="h-2.5 w-2.5 mr-1" />
                            Lab
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{t.segment}</p>
                    </div>
                    <div className="text-right text-xs">
                      <div className="flex items-center gap-1 text-yellow-400 justify-end">
                        <Star className="h-3 w-3 fill-current" />
                        {t.rating.toFixed(1)}
                      </div>
                      <div className="text-slate-500 flex items-center gap-1 justify-end mt-1">
                        <Download className="h-3 w-3" />
                        {t.installs}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-200">Instalações Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {data?.recentInstalls.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhuma instalação registrada.</p>
            ) : (
              <div className="space-y-2 max-h-[360px] overflow-y-auto">
                {data?.recentInstalls.map((log) => (
                  <div key={log.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-sm">
                    <p className="text-slate-300">{log.description}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(log.createdAt).toLocaleString("pt-BR")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3 flex-wrap">
        <Link href="/admin/nexus/specializations">
          <Button variant="outline" className="border-violet-500/30 text-violet-300">
            Laboratório de Especializações
          </Button>
        </Link>
        <Link href="/dashboard/marketplace">
          <Button variant="outline" className="border-slate-700 text-slate-300">
            Ver loja (cliente)
          </Button>
        </Link>
      </div>
    </div>
  );
}
