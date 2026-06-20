"use client";

import {
  Building2, Users, CreditCard, Cpu, TrendingUp, TrendingDown,
  DollarSign, AlertTriangle, CheckCircle, Clock, Activity,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { MotherAIAvatarHero } from "@/components/mother-ai/avatar-hero";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

const kpis = [
  { label: "Empresas Ativas", value: "342", change: "+18", up: true, icon: Building2, color: "text-blue-400", bg: "bg-blue-500/10", href: "/admin/organizations" },
  { label: "Usuários Totais", value: "4.2K", change: "+134", up: true, icon: Users, color: "text-purple-400", bg: "bg-purple-500/10", href: "/admin/users" },
  { label: "Receita Mensal", value: "R$ 48.7K", change: "+12%", up: true, icon: DollarSign, color: "text-green-400", bg: "bg-green-500/10", href: "/admin/financial" },
  { label: "Tokens Consumidos", value: "284M", change: "+31%", up: true, icon: Cpu, color: "text-yellow-400", bg: "bg-yellow-500/10", href: "/admin/usage" },
  { label: "Assinaturas Ativas", value: "318", change: "+22", up: true, icon: CreditCard, color: "text-cyan-400", bg: "bg-cyan-500/10", href: "/admin/subscriptions" },
  { label: "Churn Rate", value: "2.1%", change: "-0.3%", up: true, icon: TrendingDown, color: "text-red-400", bg: "bg-red-500/10", href: "/admin/subscriptions" },
];

const revenueData = [
  { month: "Jan", mrr: 28000, newMrr: 4200, churn: 800 },
  { month: "Fev", mrr: 31000, newMrr: 4800, churn: 700 },
  { month: "Mar", mrr: 34500, newMrr: 5100, churn: 900 },
  { month: "Abr", mrr: 38000, newMrr: 5600, churn: 650 },
  { month: "Mai", mrr: 43000, newMrr: 6200, churn: 720 },
  { month: "Jun", mrr: 48700, newMrr: 7100, churn: 810 },
];

const usageData = [
  { day: "Seg", tokens: 42000000, cost: 210 },
  { day: "Ter", tokens: 58000000, cost: 290 },
  { day: "Qua", tokens: 51000000, cost: 255 },
  { day: "Qui", tokens: 67000000, cost: 335 },
  { day: "Sex", tokens: 78000000, cost: 390 },
  { day: "Sáb", tokens: 34000000, cost: 170 },
  { day: "Dom", tokens: 28000000, cost: 140 },
];

const topOrgs = [
  { name: "Academia FitLife", plan: "ENTERPRISE", tokens: 12400000, cost: 620, status: "active" },
  { name: "Clínica Saúde+", plan: "PROFESSIONAL", tokens: 9800000, cost: 490, status: "active" },
  { name: "EduTech Brasil", plan: "ENTERPRISE", tokens: 8900000, cost: 445, status: "active" },
  { name: "Imóveis Prime", plan: "PROFESSIONAL", tokens: 7200000, cost: 360, status: "active" },
  { name: "Support Corp", plan: "STARTER", tokens: 3100000, cost: 155, status: "trial" },
];

const planColors: Record<string, string> = {
  ENTERPRISE: "bg-purple-500/20 text-purple-400",
  PROFESSIONAL: "bg-blue-500/20 text-blue-400",
  STARTER: "bg-gray-500/20 text-gray-400",
};

const alerts = [
  { type: "warning", msg: "Support Corp — trial expira em 3 dias", href: "/admin/organizations" },
  { type: "error", msg: "FitLife — pagamento pendente há 5 dias", href: "/admin/subscriptions" },
  { type: "info", msg: "284M tokens consumidos este mês (93% do limite)", href: "/admin/usage" },
];

export function AdminOverview() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Visão Geral da Plataforma</h2>
          <p className="text-gray-400 mt-1">Métricas globais — todos os tenants</p>
        </div>
        <span className="text-xs bg-red-500/20 text-red-400 px-3 py-1.5 rounded-full font-medium border border-red-500/30">
          Super Admin
        </span>
      </div>

      {/* IA Mãe */}
      <div className="bg-gradient-to-r from-cyan-950/40 via-[#0d0d14] to-indigo-950/40 border border-[#00f0ff]/20 rounded-2xl p-6 overflow-hidden">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <MotherAIAvatarHero size="lg" primaryColor="#00f0ff" isActive premium />
          <div className="flex-1 text-center md:text-left">
            <h3 className="text-xl font-bold text-white tracking-wide">Athenas IA Mãe</h3>
            <p className="text-gray-400 text-sm mt-2 max-w-xl">
              Núcleo central do ecossistema Nexus. Configure voz, respostas, memória e IAs filhas.
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-4">
              <Link
                href="/admin/nexus/mother-ai"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00f0ff]/15 border border-[#00f0ff]/30 text-[#00f0ff] text-sm font-medium hover:bg-[#00f0ff]/25 transition"
              >
                Abrir painel da IA Mãe
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/admin/nexus"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white/70 text-sm hover:bg-white/10 transition"
              >
                Central Nexus
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert, i) => (
            <Link key={i} href={alert.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl border text-sm transition hover:opacity-90",
              alert.type === "error" ? "bg-red-500/10 border-red-500/30 text-red-300" :
              alert.type === "warning" ? "bg-yellow-500/10 border-yellow-500/30 text-yellow-300" :
              "bg-blue-500/10 border-blue-500/30 text-blue-300"
            )}>
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              {alert.msg}
              <ArrowRight className="w-3.5 h-3.5 ml-auto" />
            </Link>
          ))}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href}
            className="bg-[#0d0d14] border border-white/5 rounded-xl p-4 hover:border-purple-500/30 transition"
          >
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", kpi.bg)}>
              <kpi.icon className={cn("w-4 h-4", kpi.color)} />
            </div>
            <div className="text-xl font-bold text-white">{kpi.value}</div>
            <div className="text-gray-500 text-xs mt-0.5">{kpi.label}</div>
            <div className={cn("text-xs mt-1 flex items-center gap-1", kpi.up ? "text-green-400" : "text-red-400")}>
              {kpi.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {kpi.change}
            </div>
          </Link>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-1">MRR — Receita Recorrente</h3>
          <p className="text-gray-500 text-sm mb-4">Últimos 6 meses (R$)</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="month" stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
              <Tooltip contentStyle={{ background: "#1a1a2e", border: "1px solid #ffffff15", borderRadius: "8px", color: "#fff" }}
                formatter={(v) => [`R$ ${Number(v).toLocaleString("pt-BR")}`, "MRR"]} />
              <Area type="monotone" dataKey="mrr" stroke="#10b981" fill="url(#mrrGrad)" strokeWidth={2} name="MRR" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-1">Consumo de Tokens</h3>
          <p className="text-gray-500 text-sm mb-4">Últimos 7 dias (todos os tenants)</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={usageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="day" stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fill: "#6b7280", fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
              <Tooltip contentStyle={{ background: "#1a1a2e", border: "1px solid #ffffff15", borderRadius: "8px", color: "#fff" }}
                formatter={(v) => [`${(Number(v) / 1000000).toFixed(1)}M`, "Tokens"]} />
              <Bar dataKey="tokens" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top organizations */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <h3 className="text-white font-semibold">Top Empresas por Consumo</h3>
          <Link href="/admin/organizations" className="text-purple-400 text-sm hover:text-purple-300 flex items-center gap-1 transition">
            Ver todas <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Empresa</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Plano</th>
              <th className="text-right text-xs text-gray-500 font-medium px-5 py-3">Tokens</th>
              <th className="text-right text-xs text-gray-500 font-medium px-5 py-3">Custo (mês)</th>
              <th className="text-right text-xs text-gray-500 font-medium px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {topOrgs.map((org, i) => (
              <tr key={org.name} className="hover:bg-white/2 transition">
                <td className="px-5 py-3 flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400 font-bold text-xs">
                    {i + 1}
                  </div>
                  <span className="text-white text-sm">{org.name}</span>
                </td>
                <td className="px-5 py-3">
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", planColors[org.plan])}>
                    {org.plan}
                  </span>
                </td>
                <td className="px-5 py-3 text-right text-gray-300 text-sm">
                  {(org.tokens / 1000000).toFixed(1)}M
                </td>
                <td className="px-5 py-3 text-right text-gray-300 text-sm">
                  R$ {org.cost}
                </td>
                <td className="px-5 py-3 text-right">
                  <span className={cn(
                    "text-xs flex items-center gap-1 justify-end",
                    org.status === "active" ? "text-green-400" : "text-yellow-400"
                  )}>
                    {org.status === "active"
                      ? <><CheckCircle className="w-3.5 h-3.5" /> Ativo</>
                      : <><Clock className="w-3.5 h-3.5" /> Trial</>
                    }
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
