"use client";

import { useState, useEffect } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { MessageSquare, Users, Zap, TrendingUp, Clock, Loader2, Lightbulb } from "lucide-react";
import Link from "next/link";
import { cn, formatCost } from "@/lib/utils";
import { useChildrenAi } from "@/contexts/children-ai-context";

type AnalyticsData = {
  kpis: {
    conversationsMonth: number;
    simulationChats: number;
    tokensUsed: number;
    cost: number;
    resolutionRate: number;
    avgLatency: string;
    pendingKnowledge: number;
  };
  dailyConversations: { date: string; day: string; total: number; resolved: number }[];
  tokenCostData: { month: string; tokens: number; cost: number }[];
  aiUsage: { name: string; value: number; color: string; count: number }[];
  topTopics: { topic: string; count: number }[];
  peakHour: string;
  suggestions: { type: string; message: string; action: string }[];
};

export function AnalyticsDashboard() {
  const { activeChildAI } = useChildrenAi();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    if (!activeChildAI) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/analytics?childAIId=${activeChildAI.id}&days=${days}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeChildAI?.id, days]);

  if (!activeChildAI) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400">Selecione uma IA Filha para ver analytics.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400">Sem dados de analytics ainda. Inicie conversas em modo Produção.</p>
      </div>
    );
  }

  const formatTokens = (n: number) =>
    n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Analytics</h2>
          <p className="text-gray-400 mt-1">Métricas de {activeChildAI.name}</p>
        </div>
        <div className="flex gap-1 bg-white/5 rounded-lg p-1">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-md transition",
                days === d ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: "Conversas (produção)", value: String(data.kpis.conversationsMonth), icon: MessageSquare, color: "text-purple-400" },
          { label: "Testes (simulação)", value: String(data.kpis.simulationChats), icon: Users, color: "text-amber-400" },
          { label: "Tokens usados", value: formatTokens(data.kpis.tokensUsed), icon: Zap, color: "text-yellow-400" },
          { label: "Custo", value: formatCost(data.kpis.cost), icon: Zap, color: "text-red-400" },
          { label: "Taxa de resolução", value: `${data.kpis.resolutionRate}%`, icon: TrendingUp, color: "text-green-400" },
          { label: "Horário de pico", value: data.peakHour, icon: Clock, color: "text-cyan-400" },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4">
            <kpi.icon className={cn("w-4 h-4 mb-2", kpi.color)} />
            <div className="text-xl font-bold text-white">{kpi.value}</div>
            <div className="text-gray-500 text-xs mt-0.5">{kpi.label}</div>
          </div>
        ))}
      </div>

      {data.suggestions.length > 0 && (
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-4 h-4 text-purple-400" />
            <span className="text-purple-300 text-sm font-medium">Sugestão inteligente</span>
          </div>
          {data.suggestions.map((s, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <p className="text-gray-300 text-sm">{s.message}</p>
              <Link
                href={s.action}
                className="text-purple-400 hover:text-purple-300 text-xs whitespace-nowrap"
              >
                Ver →
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-1">Conversas por dia</h3>
        <p className="text-gray-500 text-sm mb-5">Últimos {days} dias (produção)</p>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data.dailyConversations}>
            <defs>
              <linearGradient id="totalG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={activeChildAI.primaryColor} stopOpacity={0.3} />
                <stop offset="95%" stopColor={activeChildAI.primaryColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
            <XAxis dataKey="day" stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} />
            <YAxis stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} />
            <Tooltip contentStyle={{ background: "#1a1a2e", border: "1px solid #ffffff15", borderRadius: "8px", color: "#fff" }} />
            <Legend wrapperStyle={{ color: "#9ca3af", fontSize: "12px" }} />
            <Area type="monotone" dataKey="total" name="Total" stroke={activeChildAI.primaryColor} fill="url(#totalG)" strokeWidth={2} />
            <Area type="monotone" dataKey="resolved" name="Resolvidas" stroke="#10b981" fill="none" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-1">Consumo de Tokens</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.tokenCostData.length ? data.tokenCostData : [{ month: "—", tokens: 0, cost: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="month" stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#1a1a2e", border: "1px solid #ffffff15", borderRadius: "8px", color: "#fff" }} />
              <Bar dataKey="tokens" fill={activeChildAI.primaryColor} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-4">Uso por IA</h3>
          {data.aiUsage.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={data.aiUsage} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {data.aiUsage.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#1a1a2e", border: "1px solid #ffffff15", borderRadius: "8px", color: "#fff" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {data.aiUsage.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                      <span className="text-gray-400 text-xs">{item.name}</span>
                    </div>
                    <span className="text-white text-xs font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-500 text-sm">Sem dados ainda.</p>
          )}
        </div>
      </div>

      {data.topTopics.length > 0 && (
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-4">Assuntos mais buscados (memória)</h3>
          <div className="space-y-3">
            {data.topTopics.map((topic, i) => {
              const max = data.topTopics[0].count || 1;
              const pct = (topic.count / max) * 100;
              return (
                <div key={topic.topic} className="flex items-center gap-4">
                  <div className="w-4 text-gray-600 text-sm text-right">{i + 1}</div>
                  <div className="w-32 text-gray-300 text-sm truncate">{topic.topic}</div>
                  <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: activeChildAI.primaryColor }} />
                  </div>
                  <div className="w-12 text-gray-400 text-sm text-right">{topic.count}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
