"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart4,
  BrainCircuit,
  ChevronRight,
  Crosshair,
  Loader2,
  PieChart as PieChartIcon,
  Radio,
  ShieldAlert,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type IntelligenceView = "monitor" | "verdicts" | "segments" | "features" | "churn" | "investments";

type WarRoomAlert = {
  id: string;
  severity: "info" | "warning" | "critical";
  category: string;
  message: string;
  entityName?: string;
};

type WarRoomVerdict = {
  entityType: "organization" | "childAI" | "platform";
  entityId: string;
  entityName: string;
  riskLevel: "BAIXO" | "MEDIO" | "ALTO" | "CRITICO";
  reasons: string[];
  suggestion: string;
  packageSuggestion?: string | null;
};

type WarRoomData = {
  overview: {
    totalTokens: number;
    totalCost: number;
    totalRevenue: number;
    totalRequests: number;
  };
  segments: { name: string; lucro: number; custo: number; tokensUsed: number }[];
  featureRevenueData: { subject: string; A: number; fullMark: number }[];
  churnRisk: {
    organizationId: string;
    dropPercent: number;
    recentTokens: number;
    previousTokens: number;
    organization: { id: string; name: string; plan: string } | null;
  }[];
  monthlyTrend: { month: string; atual: number; projetado: number; custo: number }[];
  insights: {
    segments: string;
    features: string;
    investments: string;
    churn: string;
  };
  monitoring: {
    summary: {
      onlineChildAIs: number;
      totalChildAIs: number;
      activeOrganizations: number;
      blockedOrganizations: number;
      tokensLast24h: number;
      tokensLast7d: number;
      pendingDocuments: number;
      pendingGlobalVersions: number;
      runningTrainings: number;
      failedTrainings: number;
      alertCount: number;
    };
    childAIs: {
      id: string;
      name: string;
      segment: string;
      organizationName: string;
      isActive: boolean;
      online: boolean;
      tokensLast7d: number;
      tokenDeltaPercent: number | null;
      pendingDocuments: number;
      packageOutdated: boolean;
      packageVersionTag: string | null;
      latestPublishedTag: string | null;
    }[];
    alerts: WarRoomAlert[];
    pendingTrainings: { type: string; label: string; count: number }[];
  };
  ruleVerdicts: WarRoomVerdict[];
};

export default function NexusWarRoomPage() {
  const [activeView, setActiveView] = useState<IntelligenceView>("monitor");
  const [data, setData] = useState<WarRoomData | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiVerdicts, setAiVerdicts] = useState<WarRoomVerdict[] | null>(null);
  const [executiveSummary, setExecutiveSummary] = useState<string | null>(null);
  const [generatingVerdicts, setGeneratingVerdicts] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/war-room");
      if (!res.ok) throw new Error("Falha ao carregar dados táticos.");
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

  const generateVerdicts = async () => {
    setGeneratingVerdicts(true);
    try {
      const res = await fetch("/api/admin/war-room/verdicts", { method: "POST" });
      if (!res.ok) throw new Error("Falha ao gerar vereditos.");
      const payload = await res.json();
      setAiVerdicts(payload.verdicts ?? []);
      setExecutiveSummary(payload.executiveSummary ?? null);
      setActiveView("verdicts");
      toast.success("Vereditos ATHENAS gerados.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao gerar vereditos.");
    } finally {
      setGeneratingVerdicts(false);
    }
  };

  const openView = (view: IntelligenceView) => {
    setActiveView(view);
    if (!data && !loading) load();
  };

  const renderActiveIntelligence = () => {
    if (loading && !data) {
      return (
        <div className="h-full w-full flex flex-col items-center justify-center p-12">
          <Loader2 className="h-10 w-10 text-red-400 animate-spin mb-4" />
          <p className="text-slate-400 font-mono text-sm">Carregando dados de uso da plataforma...</p>
        </div>
      );
    }

    if (!data) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center p-8">
          <AlertTriangle className="h-12 w-12 text-amber-500 mb-4" />
          <p className="text-slate-400">Não foi possível carregar os dados.</p>
          <Button onClick={load} className="mt-4" variant="outline">
            Tentar novamente
          </Button>
        </div>
      );
    }

    switch (activeView) {
      case "monitor":
        return (
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                  <Radio className="h-6 w-6 text-emerald-400" />
                  Monitoramento Operacional
                </h3>
                <p className="text-slate-400 mt-1">
                  IAs Filhas online, consumo, alertas e pendências em tempo real.
                </p>
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/50">Live</Badge>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                {
                  label: "IAs online",
                  value: `${data.monitoring.summary.onlineChildAIs}/${data.monitoring.summary.totalChildAIs}`,
                },
                {
                  label: "Tokens (24h)",
                  value: data.monitoring.summary.tokensLast24h.toLocaleString("pt-BR"),
                },
                {
                  label: "Alertas",
                  value: data.monitoring.summary.alertCount,
                  alert: data.monitoring.summary.alertCount > 0,
                },
                {
                  label: "Clientes bloqueados",
                  value: data.monitoring.summary.blockedOrganizations,
                  alert: data.monitoring.summary.blockedOrganizations > 0,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className={cn(
                    "p-3 rounded-lg bg-slate-900 border",
                    kpi.alert ? "border-red-500/30" : "border-slate-800"
                  )}
                >
                  <div className="text-xs text-slate-500">{kpi.label}</div>
                  <div className={cn("text-lg font-bold", kpi.alert ? "text-red-400" : "text-slate-200")}>
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {data.monitoring.alerts.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-400" />
                  Alertas ({data.monitoring.alerts.length})
                </h4>
                {data.monitoring.alerts.slice(0, 8).map((alert) => (
                  <div
                    key={alert.id}
                    className={cn(
                      "p-3 rounded-lg border text-sm",
                      alert.severity === "critical"
                        ? "bg-red-500/5 border-red-500/30"
                        : alert.severity === "warning"
                          ? "bg-amber-500/5 border-amber-500/30"
                          : "bg-slate-900 border-slate-800"
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px] border-slate-700">
                        {alert.category}
                      </Badge>
                    </div>
                    <p className="text-slate-300">{alert.message}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-300">IAs Filhas (consumo 7d)</h4>
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {data.monitoring.childAIs.slice(0, 12).map((child) => (
                  <div
                    key={child.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "h-2 w-2 rounded-full shrink-0",
                          child.online ? "bg-emerald-400" : "bg-slate-600"
                        )}
                      />
                      <div className="min-w-0">
                        <span className="text-sm text-slate-200 block truncate">{child.name}</span>
                        <span className="text-xs text-slate-500 truncate block">
                          {child.organizationName} · {child.segment}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <div className="text-sm font-mono text-slate-300">
                        {child.tokensLast7d.toLocaleString("pt-BR")} tok
                      </div>
                      {child.tokenDeltaPercent !== null && (
                        <div
                          className={cn(
                            "text-xs",
                            child.tokenDeltaPercent >= 0 ? "text-emerald-400" : "text-red-400"
                          )}
                        >
                          {child.tokenDeltaPercent >= 0 ? "+" : ""}
                          {child.tokenDeltaPercent}%
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={generateVerdicts}
                disabled={generatingVerdicts}
                className="bg-indigo-600 hover:bg-indigo-500"
              >
                {generatingVerdicts ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <BrainCircuit className="h-4 w-4 mr-2" />
                )}
                Gerar Vereditos ATHENAS
              </Button>
              <Button variant="outline" onClick={() => setActiveView("verdicts")}>
                Ver vereditos por regras ({data.ruleVerdicts.length})
              </Button>
            </div>
          </div>
        );

      case "verdicts": {
        const verdicts = aiVerdicts ?? data.ruleVerdicts;
        return (
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                  <BrainCircuit className="h-6 w-6 text-indigo-400" />
                  Vereditos ATHENAS
                </h3>
                <p className="text-slate-400 mt-1">
                  {aiVerdicts
                    ? "Análise supervisora da IA Mãe sobre riscos operacionais."
                    : "Vereditos automáticos por regras — clique em Gerar para análise IA Mãe."}
                </p>
              </div>
              <Button
                size="sm"
                onClick={generateVerdicts}
                disabled={generatingVerdicts}
                variant="outline"
              >
                {generatingVerdicts ? <Loader2 className="h-3 w-3 animate-spin" /> : "Regenerar"}
              </Button>
            </div>

            {executiveSummary && (
              <InsightBox text={executiveSummary} title="Resumo Executivo" />
            )}

            {verdicts.length === 0 ? (
              <p className="text-emerald-400/80 text-sm">Nenhum risco detectado no momento.</p>
            ) : (
              <div className="space-y-3">
                {verdicts.map((verdict) => (
                  <VerdictCard key={`${verdict.entityType}-${verdict.entityId}`} verdict={verdict} />
                ))}
              </div>
            )}
          </div>
        );
      }

      case "segments":
        return (
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                  <BarChart4 className="h-6 w-6 text-emerald-400" />
                  Uso por Segmento (30 dias)
                </h3>
                <p className="text-slate-400 mt-1">Receita/uso vs custo operacional de tokens por segmento de IA Filha.</p>
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/50">Dados reais</Badge>
            </div>

            {data.segments.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhum uso registrado por segmento ainda.</p>
            ) : (
              <div className="h-[300px] w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.segments} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", color: "#f1f5f9" }}
                    />
                    <Bar dataKey="lucro" name="Receita/Uso" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="custo" name="Custo (tokens)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <InsightBox text={data.insights.segments} />
          </div>
        );

      case "features":
        return (
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            <div>
              <h3 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                <PieChartIcon className="h-6 w-6 text-purple-400" />
                Adoção por Canal
              </h3>
              <p className="text-slate-400 mt-1">Volume de tokens por canal de atendimento (30 dias).</p>
            </div>

            {data.featureRevenueData.length === 0 ? (
              <p className="text-slate-500 text-sm">Sem dados de canal registrados.</p>
            ) : (
              <div className="h-[350px] w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data.featureRevenueData}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, data.featureRevenueData[0]?.fullMark ?? 100]} tick={{ fill: "#475569" }} />
                    <Radar name="Tokens" dataKey="A" stroke="#a855f7" fill="#a855f7" fillOpacity={0.4} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b" }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}

            <InsightBox text={data.insights.features} />
          </div>
        );

      case "investments":
        return (
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                  <TrendingUp className="h-6 w-6 text-blue-400" />
                  Tendência de Receita de Uso
                </h3>
                <p className="text-slate-400 mt-1">Histórico mensal + projeção conservadora.</p>
              </div>
              <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/50">UsageLog</Badge>
            </div>

            {data.monthlyTrend.length === 0 ? (
              <p className="text-slate-500 text-sm">Histórico insuficiente para projeção.</p>
            ) : (
              <div className="h-[300px] w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.monthlyTrend} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis dataKey="month" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b" }} />
                    <Line type="monotone" dataKey="atual" name="Receita real" stroke="#94a3b8" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="projetado" name="Projeção" stroke="#3b82f6" strokeWidth={3} strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <InsightBox text={data.insights.investments} />
          </div>
        );

      case "churn":
        return (
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            <div>
              <h3 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                <AlertTriangle className="h-6 w-6 text-amber-400" />
                Risco de Churn (queda de uso)
              </h3>
              <p className="text-slate-400 mt-1">Organizações com queda &gt;40% de tokens vs semana anterior.</p>
            </div>

            {data.churnRisk.length === 0 ? (
              <p className="text-emerald-400/80 text-sm">{data.insights.churn}</p>
            ) : (
              <div className="space-y-2 mt-3">
                {data.churnRisk.map((row) => (
                  <div
                    key={row.organizationId}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-red-500/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded bg-red-500/10 flex items-center justify-center text-red-400 font-bold text-xs">
                        -{row.dropPercent}%
                      </div>
                      <div>
                        <span className="text-sm text-slate-200 block">
                          {row.organization?.name ?? row.organizationId}
                        </span>
                        <span className="text-xs text-slate-500">
                          {row.recentTokens} tokens (7d) vs {row.previousTokens} (7d ant.)
                        </span>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs border-slate-700">
                      {row.organization?.plan ?? "—"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            <InsightBox text={data.insights.churn} />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] bg-[#030712] overflow-hidden">
      <div className="h-14 border-b border-red-500/20 bg-slate-950 flex items-center px-6 gap-4 shrink-0">
        <Link href="/admin/nexus">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-400 hover:bg-red-500/10">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <Crosshair className="h-5 w-5 text-red-500 mr-1" />
        <h1 className="text-lg font-bold text-slate-100 tracking-widest uppercase">Sala de Guerra Nexus</h1>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={load} disabled={loading} className="text-slate-400 text-xs">
            {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Atualizar"}
          </Button>
          <Badge variant="outline" className="text-red-500 border-red-500/30 bg-red-500/5">
            Super Admin
          </Badge>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div className="w-80 border-r border-slate-800 bg-slate-950/80 p-4 flex flex-col gap-4 overflow-y-auto shrink-0">
          <div className="space-y-1 mb-2">
            <h2 className="text-xs uppercase tracking-widest font-bold text-slate-500 flex items-center gap-2">
              <Zap className="h-3 w-3" /> Operações
            </h2>
          </div>

          <TacticalButton
            active={activeView === "monitor"}
            onClick={() => openView("monitor")}
            icon={<Radio className="h-4 w-4" />}
            title="Monitoramento"
            desc="IAs online, alertas e consumo."
          />
          <TacticalButton
            active={activeView === "verdicts"}
            onClick={() => openView("verdicts")}
            icon={<BrainCircuit className="h-4 w-4" />}
            title="Vereditos ATHENAS"
            desc="Riscos e sugestões da IA Mãe."
            alert={!!data?.ruleVerdicts.some((v) => v.riskLevel === "ALTO" || v.riskLevel === "CRITICO")}
          />

          <div className="space-y-1 mb-2 mt-4">
            <h2 className="text-xs uppercase tracking-widest font-bold text-slate-500 flex items-center gap-2">
              <Target className="h-3 w-3" /> Perguntas Táticas
            </h2>
          </div>

          <TacticalButton active={activeView === "segments"} onClick={() => openView("segments")} icon={<BarChart4 className="h-4 w-4" />} title="Qual segmento é mais lucrativo?" desc="Receita vs custo por segmento." />
          <TacticalButton active={activeView === "features"} onClick={() => openView("features")} icon={<PieChartIcon className="h-4 w-4" />} title="Qual funcionalidade gera receita?" desc="Tokens por canal." />
          <TacticalButton active={activeView === "investments"} onClick={() => openView("investments")} icon={<TrendingUp className="h-4 w-4" />} title="Onde investir recursos?" desc="Tendência mensal de uso." />
          <TacticalButton active={activeView === "churn"} onClick={() => openView("churn")} alert icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} title="Risco de cancelamento" desc="Queda abrupta de tokens." />

          <div className="mt-auto pt-8">
            <Card className="bg-red-500/5 border-red-500/20">
              <CardContent className="p-4 flex gap-3 items-start">
                <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-400">
                  Dados agregados de <code className="text-red-300">UsageLog</code> — últimos 30 dias (segmentos/canais) e 6 meses (tendência).
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex-1 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#030712] to-[#030712] p-8 relative overflow-y-auto">
          <div className="relative z-10 max-w-4xl mx-auto">{renderActiveIntelligence()}</div>
        </div>
      </div>
    </div>
  );
}

function InsightBox({ text, title = "Veredito Athenas" }: { text: string; title?: string }) {
  return (
    <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg">
      <h4 className="text-sm font-semibold text-slate-200 mb-2 flex items-center gap-2">
        <BrainCircuit className="h-4 w-4 text-indigo-400" />
        {title}
      </h4>
      <p className="text-sm text-slate-400 leading-relaxed">{text}</p>
    </div>
  );
}

const RISK_STYLES: Record<WarRoomVerdict["riskLevel"], string> = {
  CRITICO: "bg-red-500/10 text-red-400 border-red-500/50",
  ALTO: "bg-orange-500/10 text-orange-400 border-orange-500/50",
  MEDIO: "bg-amber-500/10 text-amber-400 border-amber-500/50",
  BAIXO: "bg-emerald-500/10 text-emerald-400 border-emerald-500/50",
};

function VerdictCard({ verdict }: { verdict: WarRoomVerdict }) {
  return (
    <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-base font-bold text-slate-100">{verdict.entityName}</h4>
          <p className="text-xs text-slate-500 mt-0.5 capitalize">{verdict.entityType}</p>
        </div>
        <Badge className={cn("border", RISK_STYLES[verdict.riskLevel])}>
          Risco: {verdict.riskLevel}
        </Badge>
      </div>
      <ul className="text-sm text-slate-400 space-y-1 list-disc list-inside">
        {verdict.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      <div className="pt-2 border-t border-slate-800">
        <p className="text-xs text-slate-500 mb-1">Sugestão</p>
        <p className="text-sm text-indigo-300">{verdict.suggestion}</p>
        {verdict.packageSuggestion && (
          <Link
            href="/admin/nexus/global-memory"
            className="text-xs text-indigo-400 hover:underline mt-2 inline-block"
          >
            Atualizar pacote → {verdict.packageSuggestion}
          </Link>
        )}
      </div>
    </div>
  );
}

function TacticalButton({
  title,
  desc,
  icon,
  active,
  onClick,
  alert,
}: {
  title: string;
  desc: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  alert?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-start w-full text-left p-3 rounded-lg border transition-all relative overflow-hidden group",
        active
          ? "bg-slate-800 border-indigo-500 shadow-[0_0_15px_rgba(79,70,229,0.2)]"
          : "bg-slate-900/50 border-slate-800 hover:border-slate-700 hover:bg-slate-900",
        alert && active && "border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
      )}
    >
      {active && (
        <div className={cn("absolute left-0 top-0 bottom-0 w-1", alert ? "bg-red-500" : "bg-indigo-500")} />
      )}
      <div className="flex items-center gap-2 w-full">
        <div
          className={cn(
            "p-1.5 rounded-md",
            active ? (alert ? "text-red-400 bg-red-500/10" : "text-indigo-400 bg-indigo-500/10") : "text-slate-400 bg-slate-800"
          )}
        >
          {icon}
        </div>
        <span className={cn("text-sm font-semibold truncate", active ? "text-slate-200" : "text-slate-300")}>
          {title}
        </span>
        <ChevronRight className={cn("h-4 w-4 ml-auto", active ? "text-slate-400" : "text-slate-600 opacity-0 group-hover:opacity-100")} />
      </div>
      <p className="text-[11px] text-slate-500 mt-2 pl-9">{desc}</p>
    </button>
  );
}
