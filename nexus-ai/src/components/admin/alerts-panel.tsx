"use client";

import { useState } from "react";
import {
  AlertTriangle, CheckCircle, Clock, Search, Filter,
  ShieldAlert, CreditCard, Zap, Server, Bell, Plus, X, MoreVertical,
  Activity
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

type AlertType = "security" | "billing" | "system" | "usage";
type AlertSeverity = "critical" | "warning" | "info";

const mockAlerts = [
  { id: "1", type: "system" as AlertType, severity: "critical" as AlertSeverity, title: "Falha na API da OpenAI", description: "Taxa de erro excedeu 15% nos últimos 10 minutos. Falhas em respostas de embeddings.", org: "Sistema Global", time: "Há 5 min", status: "open" },
  { id: "2", type: "security" as AlertType, severity: "critical" as AlertSeverity, title: "Múltiplas tentativas de login falhas", description: "15 tentativas de login bloqueadas do IP 189.54.x.x na conta admin.", org: "Sistema Global", time: "Há 12 min", status: "open" },
  { id: "3", type: "usage" as AlertType, severity: "warning" as AlertSeverity, title: "Limite de Tokens Excedido", description: "O cliente ultrapassou o limite do plano e a cota de segurança extra foi acionada.", org: "Imóveis Prime", time: "Há 1 hora", status: "open" },
  { id: "4", type: "billing" as AlertType, severity: "warning" as AlertSeverity, title: "Pagamento Recusado", description: "Renovação do plano ENTERPRISE falhou por falta de limite no cartão.", org: "EduTech Brasil", time: "Há 2 horas", status: "open" },
  { id: "5", type: "system" as AlertType, severity: "info" as AlertSeverity, title: "Atualização Concluída", description: "Migração do banco de dados (v1.2 para v1.3) finalizada com sucesso.", org: "Sistema Global", time: "Ontem, 23:40", status: "resolved" },
  { id: "6", type: "usage" as AlertType, severity: "info" as AlertSeverity, title: "Pico de Uso Detectado", description: "Alto volume de requisições no endpoint de WhatsApp (+400/min). Auto-scaling acionado.", org: "Academia FitLife", time: "Ontem, 15:20", status: "resolved" },
];

const severityStyles: Record<AlertSeverity, { cls: string; bg: string }> = {
  critical: { cls: "text-red-400", bg: "bg-red-500/10 border-red-500/30" },
  warning: { cls: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/30" },
  info: { cls: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/30" },
};

const typeIcons: Record<AlertType, React.ReactNode> = {
  security: <ShieldAlert className="w-5 h-5" />,
  billing: <CreditCard className="w-5 h-5" />,
  system: <Server className="w-5 h-5" />,
  usage: <Zap className="w-5 h-5" />,
};

const typeLabels: Record<AlertType, string> = {
  security: "Segurança",
  billing: "Financeiro",
  system: "Sistema",
  usage: "Uso",
};

export function AlertsPanel() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("open");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [alerts, setAlerts] = useState(mockAlerts);

  const filtered = alerts.filter((a) =>
    (statusFilter === "ALL" || a.status === statusFilter) &&
    (severityFilter === "ALL" || a.severity === severityFilter) &&
    (a.title.toLowerCase().includes(search.toLowerCase()) || a.org.toLowerCase().includes(search.toLowerCase()))
  );

  const handleResolve = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: "resolved" } : a)));
  };

  const handleDismiss = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const openCount = alerts.filter(a => a.status === "open").length;
  const criticalCount = alerts.filter(a => a.status === "open" && a.severity === "critical").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-white">Central de Alertas</h2>
            {criticalCount > 0 && (
              <span className="flex items-center gap-1.5 bg-red-500/20 text-red-400 px-2.5 py-1 rounded-full text-xs font-bold animate-pulse border border-red-500/30">
                <AlertTriangle className="w-3.5 h-3.5" />
                {criticalCount} CRÍTICO{criticalCount > 1 ? "S" : ""}
              </span>
            )}
          </div>
          <p className="text-gray-400 mt-1">Gerencie notificações de incidentes, limites e faturamento.</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-4 py-2 rounded-xl text-sm transition">
            <Settings className="w-4 h-4" />
            Regras de Alerta
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#0d0d14] border border-white/5 p-4 rounded-xl">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-white/5 rounded-lg p-1">
            {[
              { id: "open", label: `Abertos (${openCount})` },
              { id: "resolved", label: "Resolvidos" },
              { id: "ALL", label: "Todos" }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "px-4 py-1.5 text-sm font-medium rounded-md transition",
                  statusFilter === tab.id ? "bg-white/10 text-white shadow" : "text-gray-500 hover:text-gray-300"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="h-6 w-px bg-white/10 hidden md:block mx-2" />

          <div className="flex gap-2">
            {[
              { id: "ALL", label: "Todas Severidades" },
              { id: "critical", label: "Crítico", cls: "text-red-400" },
              { id: "warning", label: "Aviso", cls: "text-yellow-400" },
              { id: "info", label: "Info", cls: "text-blue-400" },
            ].map(sev => (
              <button
                key={sev.id}
                onClick={() => setSeverityFilter(sev.id)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-lg border transition",
                  severityFilter === sev.id
                    ? "bg-white/10 border-white/20 text-white"
                    : "bg-transparent border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5",
                  sev.cls && severityFilter === sev.id && sev.cls
                )}
              >
                {sev.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar alertas..."
            className="w-full bg-[#1a1a2e] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm"
          />
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-12 text-center">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
            <h3 className="text-white font-semibold text-lg mb-1">Tudo tranquilo!</h3>
            <p className="text-gray-500">Nenhum alerta {statusFilter === "open" ? "aberto" : "encontrado"} neste momento.</p>
          </div>
        ) : (
          filtered.map((alert) => {
            const sev = severityStyles[alert.severity];
            const isResolved = alert.status === "resolved";

            return (
              <div
                key={alert.id}
                className={cn(
                  "border rounded-xl p-5 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4",
                  isResolved ? "bg-[#0d0d14]/50 border-white/5 opacity-70" : `bg-[#0d0d14] ${sev.bg}`
                )}
              >
                <div className="flex gap-4 items-start">
                  <div className={cn("mt-1 flex-shrink-0", isResolved ? "text-gray-600" : sev.cls)}>
                    {typeIcons[alert.type]}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className={cn("font-bold", isResolved ? "text-gray-400 line-through" : "text-white")}>
                        {alert.title}
                      </h3>
                      <span className={cn(
                        "text-[10px] px-2 py-0.5 rounded uppercase font-bold tracking-wider",
                        isResolved ? "bg-gray-800 text-gray-500" : sev.bg + " " + sev.cls
                      )}>
                        {alert.severity}
                      </span>
                      <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded">
                        {typeLabels[alert.type]}
                      </span>
                    </div>
                    <p className={cn("text-sm mb-2", isResolved ? "text-gray-600" : "text-gray-300")}>
                      {alert.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs font-medium text-gray-500">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {alert.time}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5" />
                        {alert.org}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2 flex-shrink-0">
                  {!isResolved && (
                    <button
                      onClick={() => handleResolve(alert.id)}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 px-4 py-2 rounded-lg text-sm font-medium transition border border-green-500/20"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Resolver
                    </button>
                  )}
                  <button
                    onClick={() => handleDismiss(alert.id)}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                  >
                    <X className="w-4 h-4" />
                    Ocultar
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// Para manter consistência no import que vou adicionar na tela
import { Settings } from "lucide-react";
