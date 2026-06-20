"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type PendingRequest = {
  id: string;
  type: string;
  status: string;
  payload: { description?: string; reason?: string; childAIName?: string };
  createdAt: string;
  organization: { id: string; name: string; slug: string };
};

type AuditLog = {
  id: string;
  operation: string;
  status: string;
  source: string;
  blockedReason: string | null;
  createdAt: string;
  organizationId: string | null;
};

type GatewayStats = {
  total: number;
  blocked: number;
  pendingApprovals: number;
};

type CoreNode = {
  id: string;
  url: string;
  healthy: boolean;
  latencyMs?: number;
  lastCheck?: string;
};

type ClusterSummary = {
  total: number;
  healthy: number;
  unhealthy: number;
  redundancy: boolean;
  quorum: boolean;
  mode: "cluster" | "single";
};

type CoreHealth = {
  config?: { mode: string; baseUrl: string; clusterUrls?: string[] };
  health?: { nodes?: CoreNode[]; summary?: ClusterSummary };
  dbIsolated?: boolean;
};

const TYPE_LABELS: Record<string, string> = {
  AGENT_CREATION: "Criar Agente",
  AUTOMATION: "Automação",
  OPTIMIZATION: "Otimização",
  SUGGESTION: "Sugestão",
  ANALYSIS: "Análise",
  KNOWLEDGE_SYNC: "Sync Conhecimento",
};

export default function NexusGatewayPage() {
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<GatewayStats | null>(null);
  const [coreHealth, setCoreHealth] = useState<CoreHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, auditRes, healthRes] = await Promise.all([
        fetch("/api/admin/nexus/gateway/requests"),
        fetch("/api/admin/nexus/gateway/audit"),
        fetch("/api/admin/nexus/gateway/health"),
      ]);
      if (!reqRes.ok || !auditRes.ok) throw new Error("Falha ao carregar Gateway Nexus.");

      const reqData = await reqRes.json();
      const auditData = await auditRes.json();
      const healthData = healthRes.ok ? await healthRes.json() : null;

      setPending(reqData.pending ?? []);
      setStats(reqData.stats ?? auditData.stats ?? null);
      setLogs(auditData.logs ?? []);
      setCoreHealth(healthData);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const review = async (requestId: string, action: "approve" | "reject") => {
    setActionId(requestId);
    try {
      const res = await fetch("/api/admin/nexus/gateway/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha na revisão.");

      toast.success(action === "approve" ? "Solicitação aprovada." : "Solicitação rejeitada.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro.");
    } finally {
      setActionId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-[#00f0ff]" />
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/nexus" className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Shield className="h-6 w-6 text-[#00f0ff]" />
              Gateway Nexus
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              Camada intermediária entre IAs Filhas e a IA Mãe — Fase 4
              {coreHealth?.health?.summary && (
                <span className="ml-2 text-[#00f0ff]">
                  · Cluster: {coreHealth.health.summary.healthy}/{coreHealth.health.summary.total} online
                  {coreHealth.health.summary.quorum ? "" : " · SEM QUORUM"}
                  {coreHealth.dbIsolated ? " · DB isolado" : ""}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400">Tráfego total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats?.total ?? 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400 flex items-center gap-1">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              Bloqueados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-400">{stats?.blocked ?? 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400 flex items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-[#00f0ff]" />
              Aguardando aprovação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#00f0ff]">{stats?.pendingApprovals ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      {coreHealth?.health?.nodes && coreHealth.health.nodes.length > 0 && (
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              Cluster Nexus Core
              <Badge variant="outline" className="border-[#00f0ff]/30 text-[#00f0ff]">
                {coreHealth.health.summary?.mode ?? "single"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-3">
              {coreHealth.health.nodes.map((node) => (
                <div
                  key={node.id + node.url}
                  className={cn(
                    "p-3 rounded-lg border text-xs",
                    node.healthy
                      ? "bg-emerald-500/5 border-emerald-500/20"
                      : "bg-red-500/5 border-red-500/20"
                  )}
                >
                  <div className="font-mono text-gray-200">{node.id}</div>
                  <div className="text-gray-500 truncate">{node.url}</div>
                  <div className="mt-1 flex items-center justify-between">
                    <Badge
                      variant="outline"
                      className={cn(
                        node.healthy ? "border-emerald-500/30 text-emerald-400" : "border-red-500/30 text-red-400"
                      )}
                    >
                      {node.healthy ? "online" : "offline"}
                    </Badge>
                    {node.latencyMs != null && (
                      <span className="text-gray-500">{node.latencyMs}ms</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Fila de aprovação humana</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {pending.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">Nenhuma solicitação pendente.</p>
          ) : (
            pending.map((req) => (
              <div
                key={req.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-black/30 border border-white/5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-[#00f0ff]/30 text-[#00f0ff]">
                      {TYPE_LABELS[req.type] ?? req.type}
                    </Badge>
                    <span className="text-xs text-gray-500">{req.organization.name}</span>
                  </div>
                  <p className="text-sm text-gray-300">
                    {req.payload.description || req.payload.reason || "Sem descrição"}
                  </p>
                  {req.payload.childAIName && (
                    <p className="text-xs text-gray-500">IA: {req.payload.childAIName}</p>
                  )}
                  <p className="text-xs text-gray-600">{new Date(req.createdAt).toLocaleString("pt-BR")}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                    disabled={actionId === req.id}
                    onClick={() => review(req.id, "reject")}
                  >
                    {actionId === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                  </Button>
                  <Button
                    size="sm"
                    className="bg-[#00f0ff]/20 text-[#00f0ff] hover:bg-[#00f0ff]/30"
                    disabled={actionId === req.id}
                    onClick={() => review(req.id, "approve")}
                  >
                    {actionId === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Auditoria do Gateway</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {logs.map((log) => (
              <div
                key={log.id}
                className={cn(
                  "flex items-center justify-between p-3 rounded text-xs border",
                  log.status === "BLOCKED"
                    ? "bg-red-500/5 border-red-500/20"
                    : log.status === "PENDING_APPROVAL"
                      ? "bg-amber-500/5 border-amber-500/20"
                      : "bg-white/5 border-white/5"
                )}
              >
                <div>
                  <span className="font-mono text-gray-300">{log.operation}</span>
                  <span className="text-gray-600 ml-2">{log.source}</span>
                  {log.blockedReason && (
                    <p className="text-red-400 mt-0.5">{log.blockedReason}</p>
                  )}
                </div>
                <div className="text-right shrink-0 ml-4">
                  <Badge
                    variant="outline"
                    className={cn(
                      log.status === "BLOCKED" && "border-red-500/30 text-red-400",
                      log.status === "ALLOWED" && "border-emerald-500/30 text-emerald-400",
                      log.status === "PENDING_APPROVAL" && "border-amber-500/30 text-amber-400"
                    )}
                  >
                    {log.status}
                  </Badge>
                  <p className="text-gray-600 mt-1">{new Date(log.createdAt).toLocaleString("pt-BR")}</p>
                </div>
              </div>
            ))}
            {logs.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4">Nenhum log registrado.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
