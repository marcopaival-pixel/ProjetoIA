"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Database,
  Loader2,
  Mail,
  MessageCircle,
  Network,
  RefreshCw,
  Settings,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Connector = {
  id: string;
  panelId: string;
  name: string;
  status: "connected" | "disconnected" | "error";
  activeCount: number;
  totalCount: number;
  organizations: number;
};

type Flow = {
  id: string;
  name: string;
  triggerLabel: string;
  action: string;
  channel: string;
  isActive: boolean;
  executionCount: number;
  childAIName: string;
  organizationName: string;
  segment: string;
  organizationActive: boolean;
};

type OverviewData = {
  summary: {
    totalAutomations: number;
    totalActive: number;
    totalExecutions: number;
    totalChildAIs: number;
    connectedIntegrations: number;
  };
  flows: Flow[];
  connectors: Connector[];
};

const CONNECTOR_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  wpp: MessageCircle,
  ig: Sparkles,
  email: Mail,
  crm: Database,
  telegram: MessageCircle,
  widget: Network,
  webhook: Zap,
  mobile: Activity,
};

const STATUS_STYLES = {
  connected: "text-emerald-400 border-emerald-400/30",
  error: "text-red-400 border-red-400/30",
  disconnected: "text-slate-500 border-slate-500/30",
};

export default function NexusAutomationsPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/automations");
      if (!res.ok) throw new Error("Falha ao carregar automações.");
      setData(await res.json());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const topFlows = data?.flows.slice(0, 20) ?? [];
  const inactiveOrgs = topFlows.filter((f) => !f.organizationActive && f.isActive).length;

  return (
    <div className="flex-1 space-y-6 p-8 pt-6 bg-[#030712] min-h-screen">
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
            <Network className="h-8 w-8 text-indigo-500" />
            Centro de Automações
          </h2>
          <p className="text-slate-400 mt-1">
            Visão global de fluxos, conectores e execuções via <code className="text-indigo-300">/api/automations</code>.
          </p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading} className="border-slate-700 text-slate-300">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
          Atualizar
        </Button>
      </div>

      {data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Automações ativas", value: data.summary.totalActive },
            { label: "Total configuradas", value: data.summary.totalAutomations },
            { label: "Execuções", value: data.summary.totalExecutions.toLocaleString("pt-BR") },
            { label: "Integrações online", value: data.summary.connectedIntegrations },
          ].map((kpi) => (
            <div key={kpi.label} className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-500">{kpi.label}</div>
              <div className="text-xl font-bold text-slate-100">{kpi.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-8 space-y-6">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg text-slate-200 flex items-center justify-between">
                <span>Conectores do Ecossistema</span>
                <Badge variant="outline" className="text-indigo-400 border-indigo-500/30">
                  Integration
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading && !data ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
                </div>
              ) : data?.connectors.length === 0 ? (
                <p className="text-slate-500 text-sm">Nenhuma integração configurada nas organizações.</p>
              ) : (
                <div className="flex gap-4 overflow-x-auto pb-2">
                  {data?.connectors.map((connector) => {
                    const Icon = CONNECTOR_ICONS[connector.panelId] ?? Database;
                    return (
                      <div
                        key={connector.id}
                        className="min-w-[160px] p-4 rounded-xl border border-slate-800 bg-slate-950/80 flex flex-col items-center text-center gap-3 flex-shrink-0"
                      >
                        <div className="p-3 rounded-full bg-slate-800">
                          <Icon className="h-6 w-6 text-indigo-400" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-slate-200 mb-1">{connector.name}</h4>
                          <Badge variant="outline" className={cn("text-[10px] px-1 py-0 h-4", STATUS_STYLES[connector.status])}>
                            {connector.status === "connected"
                              ? "Online"
                              : connector.status === "error"
                                ? "Parcial"
                                : "Inativo"}
                          </Badge>
                          <p className="text-[10px] text-slate-500 mt-2">
                            {connector.activeCount}/{connector.totalCount} · {connector.organizations} org(s)
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-900/50 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg text-slate-200 flex items-center gap-2">
                <Workflow className="h-5 w-5 text-indigo-400" />
                Fluxos da Plataforma
              </CardTitle>
              <CardDescription>
                Automações em <code className="text-slate-400">childAI.config.automations</code> — {data?.summary.totalChildAIs ?? 0} IAs Filhas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topFlows.length === 0 ? (
                <p className="text-slate-500 text-sm">Nenhum fluxo configurado ainda.</p>
              ) : (
                <div className="space-y-3">
                  {topFlows.map((flow) => (
                    <div
                      key={`${flow.id}-${flow.childAIName}`}
                      className="flex items-center justify-between p-4 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold text-slate-200">{flow.name}</h4>
                          {flow.isActive ? (
                            <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[10px]">
                              Ativo
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-slate-500 border-slate-700 text-[10px]">
                              Pausado
                            </Badge>
                          )}
                          {!flow.organizationActive && (
                            <Badge variant="outline" className="text-red-400 border-red-500/30 text-[10px]">
                              Org inativa
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {flow.organizationName} · {flow.childAIName} · {flow.segment}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                          <span className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">{flow.triggerLabel}</span>
                          <ArrowRight className="h-3 w-3" />
                          <span className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">{flow.channel}</span>
                          <span className="ml-2 flex items-center gap-1 text-emerald-500/70">
                            <Activity className="h-3 w-3" />
                            {flow.executionCount.toLocaleString("pt-BR")} exec.
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {flow.isActive ? (
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                          </span>
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-slate-600" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-4">
          <Card className="bg-indigo-950/20 border-indigo-500/30 h-full">
            <CardHeader className="border-b border-indigo-500/10 bg-slate-950/40">
              <CardTitle className="text-base text-indigo-300 flex items-center gap-2">
                <BrainCircuit className="h-5 w-5" />
                Athenas Autopilot
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-sm text-slate-300">
                {data
                  ? `${data.summary.totalActive} automação(ões) ativa(s) em ${data.summary.totalChildAIs} IAs Filhas. ${data.summary.totalExecutions} execuções registradas.`
                  : "Carregando métricas..."}
              </div>

              {inactiveOrgs > 0 && (
                <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-sm text-amber-200">
                  {inactiveOrgs} fluxo(s) ativo(s) em organizações inativas — revisar retenção ou pausar.
                </div>
              )}

              <div className="space-y-2 text-xs text-slate-500">
                <p className="flex items-center gap-2">
                  <Zap className="h-3 w-3 text-indigo-400" />
                  Trigger <strong className="text-slate-400">NEW_CONVERSATION</strong> dispara no chat e WhatsApp.
                </p>
                <p className="flex items-center gap-2">
                  <Settings className="h-3 w-3 text-indigo-400" />
                  Clientes configuram em <Link href="/dashboard/automations" className="text-indigo-400 hover:underline">/dashboard/automations</Link>.
                </p>
                <p className="flex items-center gap-2">
                  <Sparkles className="h-3 w-3 text-indigo-400" />
                  Teste manual: <code className="text-slate-400">POST /api/automations/run</code>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
