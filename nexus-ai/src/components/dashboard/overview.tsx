"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  MessageSquare,
  BookOpen,
  Zap,
  TrendingUp,
  ArrowRight,
  Sparkles,
  Activity,
  Database,
  Lightbulb,
  GraduationCap,
  Circle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useChildrenAi } from "@/contexts/children-ai-context";

type DashboardStats = {
  status: string;
  conversationsToday: number;
  usersServed: number;
  satisfactionRate: number;
  pendingLearnings: number;
  suggestions: number;
  totalMemories: number;
  pendingTrainings: number;
};

export function DashboardOverview({ userName }: { userName: string }) {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("7d");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<{ day: string; total: number; resolved: number }[]>([]);
  const { activeChildAI, can, isLoading } = useChildrenAi();

  useEffect(() => {
    if (!activeChildAI) {
      setStats(null);
      setChartData([]);
      return;
    }

    fetch(`/api/child-ai/dashboard?childAIId=${activeChildAI.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setStats(d.stats))
      .catch(() => {});

    fetch(`/api/analytics?childAIId=${activeChildAI.id}&days=7`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setChartData(d.dailyConversations ?? []))
      .catch(() => {});
  }, [activeChildAI?.id]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!activeChildAI) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <Sparkles className="w-12 h-12 text-purple-400 mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Bem-vindo, {userName.split(" ")[0]}!</h2>
        <p className="text-gray-400 mb-6 max-w-md">
          Crie sua primeira IA Filha para começar a personalizar seu assistente inteligente.
        </p>
        {can("ai:create") && (
          <Link
            href="/dashboard/child-ai-library"
            className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition"
          >
            <Sparkles className="w-4 h-4" />
            Criar IA Filha
          </Link>
        )}
      </div>
    );
  }

  const statCards = [
    {
      label: "Atendimentos hoje",
      value: stats ? String(stats.conversationsToday) : "—",
      icon: MessageSquare,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      href: "/dashboard/chat",
    },
    {
      label: "Satisfação",
      value: stats ? `${stats.satisfactionRate}%` : "—",
      icon: TrendingUp,
      color: "text-green-400",
      bg: "bg-green-500/10",
      href: "/dashboard/analytics",
    },
    {
      label: "Sugestões",
      value: stats ? String(stats.suggestions) : "—",
      icon: Lightbulb,
      color: "text-yellow-400",
      bg: "bg-yellow-500/10",
      href: "/dashboard/suggestions",
    },
    {
      label: "Treinamentos pendentes",
      value: stats ? String(stats.pendingTrainings) : "—",
      icon: GraduationCap,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      href: "/dashboard/university",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-2xl font-bold text-white">{activeChildAI.name}</h2>
            <span className="flex items-center gap-1.5 text-sm">
              <Circle
                className={cn(
                  "w-2.5 h-2.5 fill-current",
                  stats?.status === "online" ? "text-green-400" : "text-gray-500"
                )}
              />
              <span className={stats?.status === "online" ? "text-green-400" : "text-gray-500"}>
                {stats?.status === "online" ? "Online" : "Offline"}
              </span>
            </span>
          </div>
          <p className="text-gray-400">
            Olá, {userName.split(" ")[0]} — aqui está o resumo da sua IA hoje.
          </p>
        </div>
        {can("ai:configure") && (
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm"
          >
            <Sparkles className="w-4 h-4" />
            Configurar identidade
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 hover:border-purple-500/30 transition group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", stat.bg)}>
                <stat.icon className={cn("w-5 h-5", stat.color)} />
              </div>
            </div>
            <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
            <div className="text-gray-500 text-sm">{stat.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-white font-semibold">Conversas</h3>
              <p className="text-gray-500 text-sm">Últimos 7 dias</p>
            </div>
            <div className="flex gap-1 bg-white/5 rounded-lg p-1">
              {(["7d", "30d", "90d"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "text-xs px-3 py-1.5 rounded-md transition",
                    period === p ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData.length ? chartData : [{ day: "—", total: 0, resolved: 0 }]}>
              <defs>
                <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={activeChildAI.primaryColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={activeChildAI.primaryColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="day" stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: "#1a1a2e",
                  border: "1px solid #ffffff15",
                  borderRadius: "8px",
                  color: "#fff",
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke={activeChildAI.primaryColor}
                strokeWidth={2}
                fill="url(#totalGrad)"
                name="Total"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-4">
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-400" />
              Aprendizados
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white/3 rounded-lg">
                <span className="text-gray-400 text-sm">Pendentes de aprovação</span>
                <span className="text-white font-semibold">{stats?.pendingLearnings ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-white/3 rounded-lg">
                <span className="text-gray-400 text-sm">Memórias aprovadas</span>
                <span className="text-white font-semibold">{stats?.totalMemories ?? "—"}</span>
              </div>
            </div>
            {can("knowledge:read") && (
              <Link
                href="/dashboard/knowledge"
                className="mt-4 text-purple-400 hover:text-purple-300 text-sm flex items-center gap-1 transition"
              >
                Central de Conhecimento <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold">Ações rápidas</h3>
              <Activity className="w-4 h-4 text-gray-500" />
            </div>
            <div className="space-y-2">
              {can("chat:use") && (
                <Link
                  href="/dashboard/chat"
                  className="flex items-center gap-3 p-3 bg-white/3 rounded-lg hover:bg-white/5 transition text-sm text-gray-300 hover:text-white"
                >
                  <MessageSquare className="w-4 h-4 text-blue-400" />
                  Chat de testes
                </Link>
              )}
              {can("knowledge:read") && (
                <Link
                  href="/dashboard/knowledge"
                  className="flex items-center gap-3 p-3 bg-white/3 rounded-lg hover:bg-white/5 transition text-sm text-gray-300 hover:text-white"
                >
                  <BookOpen className="w-4 h-4 text-green-400" />
                  Ensinar a IA
                </Link>
              )}
              {can("memory:read") && (
                <Link
                  href="/dashboard/memory"
                  className="flex items-center gap-3 p-3 bg-white/3 rounded-lg hover:bg-white/5 transition text-sm text-gray-300 hover:text-white"
                >
                  <Database className="w-4 h-4 text-purple-400" />
                  Ver memória
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
