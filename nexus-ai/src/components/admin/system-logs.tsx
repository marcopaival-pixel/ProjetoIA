"use client";

import { useState } from "react";
import {
  Search, Filter, Download, RefreshCw,
  AlertTriangle, Info, XCircle, CheckCircle, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

type LogLevel = "info" | "warn" | "error" | "success";

const mockLogs = [
  { id: "1", level: "error" as LogLevel, service: "OpenAI", message: "Rate limit exceeded for org fitlife", org: "Academia FitLife", timestamp: "2026-06-12 21:48:33", meta: { status: 429, retries: 3 } },
  { id: "2", level: "warn" as LogLevel, service: "Auth", message: "Failed login attempt — IP 192.168.1.100", org: "—", timestamp: "2026-06-12 21:45:12", meta: { ip: "192.168.1.100", attempts: 5 } },
  { id: "3", level: "success" as LogLevel, service: "Billing", message: "Payment processed: R$ 497 — Clínica Saúde+", org: "Clínica Saúde+", timestamp: "2026-06-12 21:40:00", meta: { amount: 497, method: "stripe" } },
  { id: "4", level: "info" as LogLevel, service: "RAG", message: "Document indexed: Manual Treinos.pdf (145 chunks)", org: "Academia FitLife", timestamp: "2026-06-12 21:38:22", meta: { chunks: 145, model: "text-embedding-3-small" } },
  { id: "5", level: "success" as LogLevel, service: "Chat", message: "Conversation completed — 247 tokens", org: "Support Corp", timestamp: "2026-06-12 21:36:15", meta: { tokens: 247, latency: 1200 } },
  { id: "6", level: "error" as LogLevel, service: "Webhook", message: "Webhook delivery failed — EduTech", org: "EduTech Brasil", timestamp: "2026-06-12 21:34:00", meta: { url: "https://edutech.com/hook", status: 500 } },
  { id: "7", level: "info" as LogLevel, service: "Auth", message: "New organization registered: RestaurantAI Demo", org: "RestaurantAI Demo", timestamp: "2026-06-12 21:30:44", meta: {} },
  { id: "8", level: "warn" as LogLevel, service: "Usage", message: "Org imóveis-prime approaching token limit (92%)", org: "Imóveis Prime", timestamp: "2026-06-12 21:28:10", meta: { usage: 92 } },
  { id: "9", level: "info" as LogLevel, service: "WhatsApp", message: "Message received and processed — Academy AI", org: "Academia FitLife", timestamp: "2026-06-12 21:25:00", meta: { channel: "whatsapp", tokens: 89 } },
  { id: "10", level: "success" as LogLevel, service: "RAG", message: "Embedding batch completed — 89 chunks", org: "Clínica Saúde+", timestamp: "2026-06-12 21:22:33", meta: { chunks: 89, duration_ms: 3240 } },
];

const levelConfig: Record<LogLevel, { cls: string; icon: React.ReactNode; bg: string }> = {
  error: { cls: "text-red-400", icon: <XCircle className="w-3.5 h-3.5" />, bg: "bg-red-500/10" },
  warn: { cls: "text-yellow-400", icon: <AlertTriangle className="w-3.5 h-3.5" />, bg: "bg-yellow-500/10" },
  info: { cls: "text-blue-400", icon: <Info className="w-3.5 h-3.5" />, bg: "bg-blue-500/10" },
  success: { cls: "text-green-400", icon: <CheckCircle className="w-3.5 h-3.5" />, bg: "bg-green-500/10" },
};

const services = ["Todos", "Auth", "Chat", "RAG", "Billing", "OpenAI", "Webhook", "WhatsApp", "Usage"];

export function SystemLogs() {
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [serviceFilter, setServiceFilter] = useState("Todos");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const filtered = mockLogs.filter((l) =>
    (levelFilter === "ALL" || l.level === levelFilter.toLowerCase()) &&
    (serviceFilter === "Todos" || l.service === serviceFilter) &&
    (l.message.toLowerCase().includes(search.toLowerCase()) ||
      l.org.toLowerCase().includes(search.toLowerCase()))
  );

  const counts = {
    error: mockLogs.filter((l) => l.level === "error").length,
    warn: mockLogs.filter((l) => l.level === "warn").length,
    info: mockLogs.filter((l) => l.level === "info").length,
    success: mockLogs.filter((l) => l.level === "success").length,
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Logs do Sistema</h2>
          <p className="text-gray-400 mt-1">Monitoramento em tempo real de todos os eventos</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition",
              autoRefresh ? "bg-green-500/20 text-green-400" : "bg-white/5 text-gray-400 hover:text-white"
            )}
          >
            <Activity className={cn("w-4 h-4", autoRefresh && "animate-pulse")} />
            {autoRefresh ? "Live" : "Auto Refresh"}
          </button>
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-2 rounded-xl text-sm transition">
            <Download className="w-4 h-4" /> Exportar
          </button>
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-2 rounded-xl text-sm transition">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Level stats */}
      <div className="grid grid-cols-4 gap-3">
        {(["error", "warn", "info", "success"] as LogLevel[]).map((lvl) => {
          const config = levelConfig[lvl];
          return (
            <button
              key={lvl}
              onClick={() => setLevelFilter(levelFilter === lvl.toUpperCase() ? "ALL" : lvl.toUpperCase())}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl border transition",
                levelFilter === lvl.toUpperCase()
                  ? `${config.bg} border-current ${config.cls}`
                  : "bg-[#0d0d14] border-white/5 hover:border-white/20"
              )}
            >
              <span className={config.cls}>{config.icon}</span>
              <div className="text-left">
                <div className="text-white font-bold text-lg">{counts[lvl]}</div>
                <div className="text-gray-500 text-xs capitalize">{lvl === "warn" ? "warning" : lvl}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nos logs..."
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <div className="flex gap-1 flex-wrap">
          {services.map((svc) => (
            <button
              key={svc}
              onClick={() => setServiceFilter(svc)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition",
                serviceFilter === svc ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
              )}
            >
              {svc}
            </button>
          ))}
        </div>
      </div>

      {/* Logs table */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden font-mono text-xs">
        {filtered.map((log) => {
          const config = levelConfig[log.level];
          const isExpanded = expanded === log.id;
          return (
            <div
              key={log.id}
              className="border-b border-white/5 last:border-0 hover:bg-white/2 transition cursor-pointer"
              onClick={() => setExpanded(isExpanded ? null : log.id)}
            >
              <div className="flex items-start gap-3 px-4 py-3">
                <span className={cn("flex items-center gap-1 flex-shrink-0 mt-0.5", config.cls)}>
                  {config.icon}
                </span>
                <span className="text-gray-600 flex-shrink-0 w-36">{log.timestamp}</span>
                <span className="bg-white/5 text-gray-400 px-1.5 py-0.5 rounded flex-shrink-0">{log.service}</span>
                <span className="text-gray-300 flex-1">{log.message}</span>
                <span className="text-gray-600 flex-shrink-0">{log.org}</span>
              </div>
              {isExpanded && (
                <div className="px-4 pb-3 ml-6">
                  <pre className="bg-black/30 rounded-lg p-3 text-green-400 text-xs overflow-x-auto">
                    {JSON.stringify(log.meta, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center py-8 text-gray-600">Nenhum log encontrado</div>
        )}
      </div>
    </div>
  );
}
