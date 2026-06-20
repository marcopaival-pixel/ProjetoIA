"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Shield,
  Clock,
  User,
  Building2,
  Search,
  RefreshCw,
  Eye,
  Wrench,
  History,
  Filter,
  CircleDot,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

type HistorySession = {
  id: string;
  adminName: string;
  organizationName: string;
  mode: "VIEW" | "MAINTENANCE";
  reason: string | null;
  ipAddress: string | null;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number | null;
};

type AuditLog = {
  id: string;
  adminName: string;
  organizationName: string;
  action: string;
  description: string | null;
  ipAddress: string | null;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
};

function getActionConfig(action: string) {
  const map: Record<string, { label: string; className: string }> = {
    ACCESS_START: {
      label: "Início de sessão",
      className: "bg-green-500/15 text-green-300 border-green-500/20",
    },
    ACCESS_END: {
      label: "Fim de sessão",
      className: "bg-gray-500/15 text-gray-300 border-gray-500/20",
    },
    ACCESS_WRITE: {
      label: "Escrita admin",
      className: "bg-amber-500/15 text-amber-300 border-amber-500/20",
    },
  };
  return (
    map[action] ?? {
      label: action.replace(/_/g, " "),
      className: "bg-red-500/15 text-red-300 border-red-500/20",
    }
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDuration(minutes: number | null) {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

const modeConfig = {
  VIEW: {
    label: "Visualização",
    icon: Eye,
    className: "bg-blue-500/15 text-blue-300 border-blue-500/20",
  },
  MAINTENANCE: {
    label: "Manutenção",
    icon: Wrench,
    className: "bg-amber-500/15 text-amber-300 border-amber-500/20",
  },
} as const;

export function AdminAccessHistory() {
  const [sessions, setSessions] = useState<HistorySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"ALL" | "VIEW" | "MAINTENANCE">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "ENDED">("ALL");

  const loadSessions = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch("/api/admin/audit?type=history&limit=100");
      if (!res.ok) throw new Error("Falha ao carregar");
      const data = await res.json();
      setSessions(data.sessions ?? []);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const stats = useMemo(() => {
    const active = sessions.filter((s) => !s.endedAt).length;
    const view = sessions.filter((s) => s.mode === "VIEW").length;
    const maintenance = sessions.filter((s) => s.mode === "MAINTENANCE").length;
    return { total: sessions.length, active, view, maintenance };
  }, [sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((session) => {
      if (modeFilter !== "ALL" && session.mode !== modeFilter) return false;
      if (statusFilter === "ACTIVE" && session.endedAt) return false;
      if (statusFilter === "ENDED" && !session.endedAt) return false;
      if (!q) return true;
      return (
        session.adminName.toLowerCase().includes(q) ||
        session.organizationName.toLowerCase().includes(q) ||
        (session.ipAddress ?? "").toLowerCase().includes(q) ||
        (session.reason ?? "").toLowerCase().includes(q)
      );
    });
  }, [sessions, search, modeFilter, statusFilter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-gray-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Carregando histórico...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
            <History className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Histórico de Acessos</h2>
            <p className="text-gray-400 mt-1 max-w-xl">
              Sessões de acesso administrativo aos ambientes de clientes — somente via Acesso
              Administrativo.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadSessions(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 bg-white/5 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition disabled:opacity-50"
        >
          <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
          Atualizar
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total de sessões", value: stats.total, tone: "text-white" },
          { label: "Em andamento", value: stats.active, tone: "text-green-400" },
          { label: "Visualização", value: stats.view, tone: "text-blue-400" },
          { label: "Manutenção", value: stats.maintenance, tone: "text-amber-400" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/5 bg-[#0d0d14] p-4"
          >
            <p className="text-xs text-gray-500 uppercase tracking-wide">{item.label}</p>
            <p className={cn("text-2xl font-bold mt-1", item.tone)}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por admin, cliente, IP ou motivo..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0d0d14] border border-white/10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-red-500/40"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0d0d14] border border-white/10">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as typeof modeFilter)}
              className="bg-transparent text-sm text-gray-300 focus:outline-none"
            >
              <option value="ALL">Todos os modos</option>
              <option value="VIEW">Visualização</option>
              <option value="MAINTENANCE">Manutenção</option>
            </select>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2 rounded-lg bg-[#0d0d14] border border-white/10 text-sm text-gray-300 focus:outline-none focus:border-red-500/40"
          >
            <option value="ALL">Todos os status</option>
            <option value="ACTIVE">Em andamento</option>
            <option value="ENDED">Encerrados</option>
          </select>
        </div>
      </div>

      <p className="text-xs text-gray-500">
        Exibindo {filtered.length} de {sessions.length} sessões
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-[#0d0d14]/50 py-16 text-center">
          <Shield className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Nenhum acesso encontrado</p>
          <p className="text-gray-600 text-sm mt-1">
            {sessions.length === 0
              ? "Ainda não há sessões registradas."
              : "Ajuste os filtros ou a busca."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/5 overflow-hidden">
          <div className="hidden md:grid grid-cols-[1.4fr_1fr_1fr_0.8fr_0.7fr] gap-4 px-4 py-3 bg-white/[0.03] border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            <span>Data / hora</span>
            <span>Administrador</span>
            <span>Cliente</span>
            <span>Modo</span>
            <span>Duração</span>
          </div>

          <div className="divide-y divide-white/5">
            {filtered.map((session) => {
              const mode = modeConfig[session.mode];
              const ModeIcon = mode.icon;
              const isActive = !session.endedAt;

              return (
                <div
                  key={session.id}
                  className={cn(
                    "px-4 py-4 transition hover:bg-white/[0.02]",
                    isActive && "bg-green-500/[0.03] border-l-2 border-l-green-500/50"
                  )}
                >
                  <div className="md:grid md:grid-cols-[1.4fr_1fr_1fr_0.8fr_0.7fr] md:gap-4 md:items-center">
                    <div>
                      <p className="text-sm text-white font-medium">
                        {formatDateTime(session.startedAt)}
                      </p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Início · {formatDate(session.startedAt)}
                        {session.endedAt && (
                          <> · Fim {formatDateTime(session.endedAt)}</>
                        )}
                      </p>
                      {session.ipAddress && (
                        <p className="text-xs text-gray-600 mt-1 font-mono">{session.ipAddress}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-3 md:mt-0 min-w-0">
                      <User className="w-4 h-4 text-gray-500 shrink-0" />
                      <span className="text-sm text-gray-300 truncate">{session.adminName}</span>
                    </div>

                    <div className="flex items-center gap-2 mt-2 md:mt-0 min-w-0">
                      <Building2 className="w-4 h-4 text-gray-500 shrink-0" />
                      <span className="text-sm text-gray-300 truncate">
                        {session.organizationName}
                      </span>
                    </div>

                    <div className="mt-2 md:mt-0">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border",
                          mode.className
                        )}
                      >
                        <ModeIcon className="w-3 h-3" />
                        {mode.label}
                      </span>
                    </div>

                    <div className="mt-2 md:mt-0">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-green-400 font-medium">
                          <CircleDot className="w-3.5 h-3.5" />
                          Em andamento
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-sm text-gray-400">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDuration(session.durationMinutes) ?? "—"}
                        </span>
                      )}
                    </div>
                  </div>

                  {session.mode === "MAINTENANCE" && session.reason && (
                    <p className="mt-3 text-xs text-gray-500 border-l-2 border-amber-500/30 pl-3">
                      <span className="text-amber-400/80 font-medium">Motivo: </span>
                      {session.reason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAuditPanel() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  const loadLogs = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch("/api/admin/audit?type=audit&limit=100");
      if (!res.ok) throw new Error("Falha ao carregar");
      const data = await res.json();
      setLogs(data.logs ?? []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const actionOptions = useMemo(() => {
    const unique = [...new Set(logs.map((l) => l.action))].sort();
    return unique;
  }, [logs]);

  const stats = useMemo(() => {
    const starts = logs.filter((l) => l.action === "ACCESS_START").length;
    const ends = logs.filter((l) => l.action === "ACCESS_END").length;
    const writes = logs.filter(
      (l) => !["ACCESS_START", "ACCESS_END"].includes(l.action)
    ).length;
    const today = logs.filter((l) => {
      const d = new Date(l.createdAt);
      const now = new Date();
      return d.toDateString() === now.toDateString();
    }).length;
    return { total: logs.length, starts, ends, writes, today };
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== "ALL" && log.action !== actionFilter) return false;
      if (!q) return true;
      return (
        log.adminName.toLowerCase().includes(q) ||
        log.organizationName.toLowerCase().includes(q) ||
        (log.description ?? "").toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        (log.ipAddress ?? "").toLowerCase().includes(q)
      );
    });
  }, [logs, search, actionFilter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-gray-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Carregando auditoria...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
            <Shield className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Auditoria Administrativa</h2>
            <p className="text-gray-400 mt-1 max-w-xl">
              Registro permanente e imutável de acessos e ações executadas por Super
              Administradores nos ambientes de clientes.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadLogs(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 bg-white/5 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition disabled:opacity-50"
        >
          <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
          Atualizar
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: "Total de registros", value: stats.total, tone: "text-white" },
          { label: "Hoje", value: stats.today, tone: "text-indigo-400" },
          { label: "Sessões iniciadas", value: stats.starts, tone: "text-green-400" },
          { label: "Sessões encerradas", value: stats.ends, tone: "text-gray-400" },
          { label: "Outras ações", value: stats.writes, tone: "text-amber-400" },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-white/5 bg-[#0d0d14] p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">{item.label}</p>
            <p className={cn("text-2xl font-bold mt-1", item.tone)}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por admin, cliente, ação ou IP..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0d0d14] border border-white/10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-red-500/40"
          />
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0d0d14] border border-white/10">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-transparent text-sm text-gray-300 focus:outline-none min-w-[160px]"
          >
            <option value="ALL">Todas as ações</option>
            {actionOptions.map((action) => (
              <option key={action} value={action}>
                {getActionConfig(action).label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-xs text-gray-500">
        Exibindo {filtered.length} de {logs.length} registros
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-[#0d0d14]/50 py-16 text-center">
          <Shield className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Nenhum registro encontrado</p>
          <p className="text-gray-600 text-sm mt-1">
            {logs.length === 0
              ? "Ainda não há eventos de auditoria."
              : "Ajuste os filtros ou a busca."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/5 overflow-hidden">
          <div className="hidden md:grid grid-cols-[1.2fr_1fr_1fr_0.9fr_1.2fr] gap-4 px-4 py-3 bg-white/[0.03] border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            <span>Data / hora</span>
            <span>Administrador</span>
            <span>Cliente</span>
            <span>Ação</span>
            <span>Descrição</span>
          </div>

          <div className="divide-y divide-white/5">
            {filtered.map((log) => {
              const action = getActionConfig(log.action);
              return (
                <div key={log.id} className="px-4 py-4 hover:bg-white/[0.02] transition">
                  <div className="md:grid md:grid-cols-[1.2fr_1fr_1fr_0.9fr_1.2fr] md:gap-4 md:items-start">
                    <div>
                      <p className="text-sm text-white font-medium">
                        {formatDateTime(log.createdAt)}
                      </p>
                      {log.ipAddress && (
                        <p className="text-xs text-gray-600 mt-1 font-mono">{log.ipAddress}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-3 md:mt-0 min-w-0">
                      <User className="w-4 h-4 text-gray-500 shrink-0" />
                      <span className="text-sm text-gray-300 truncate">{log.adminName}</span>
                    </div>

                    <div className="flex items-center gap-2 mt-2 md:mt-0 min-w-0">
                      <Building2 className="w-4 h-4 text-gray-500 shrink-0" />
                      <span className="text-sm text-gray-300 truncate">
                        {log.organizationName}
                      </span>
                    </div>

                    <div className="mt-2 md:mt-0">
                      <span
                        className={cn(
                          "inline-flex items-center text-xs px-2.5 py-1 rounded-full border",
                          action.className
                        )}
                      >
                        {action.label}
                      </span>
                    </div>

                    <div className="mt-2 md:mt-0">
                      <p className="text-sm text-gray-300 leading-snug">
                        {log.description || log.action}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
