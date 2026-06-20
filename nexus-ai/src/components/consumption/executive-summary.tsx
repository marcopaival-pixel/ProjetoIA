"use client";

import { Zap, DollarSign, TrendingUp, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExecutiveSummaryProps {
  data: any;
  loading: boolean;
}

export function ExecutiveSummary({ data, loading }: ExecutiveSummaryProps) {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse bg-white/5 h-32 rounded-xl"></div>
        ))}
      </div>
    );
  }

  const formatBrl = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
  const formatNum = (value: number) => new Intl.NumberFormat("pt-BR").format(value);

  const kpis = [
    { label: "Tokens Consumidos", value: formatNum(data.totalTokens), icon: Zap, color: "text-yellow-400" },
    { label: "Custo Estimado", value: formatBrl(data.totalCost), icon: AlertTriangle, color: "text-red-400" },
    { label: "Receita Gerada", value: formatBrl(data.totalRevenue), icon: DollarSign, color: "text-green-400" },
    { label: "Margem de Lucro", value: formatBrl(data.totalProfit), icon: TrendingUp, color: "text-blue-400" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 hover:border-white/10 transition-colors">
            <kpi.icon className={cn("w-5 h-5 mb-3", kpi.color)} />
            <div className="text-2xl font-bold text-white">{kpi.value}</div>
            <div className="text-gray-500 text-sm mt-1">{kpi.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
           <div className="text-gray-500 text-sm mb-1">Requisições Totais</div>
           <div className="text-xl font-bold text-white">{formatNum(data.totalRequests)}</div>
        </div>
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
           <div className="text-gray-500 text-sm mb-1">Conversas com IA</div>
           <div className="text-xl font-bold text-white">{formatNum(data.totalConversations)}</div>
        </div>
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
           <div className="text-gray-500 text-sm mb-1">Chatbots Ativos</div>
           <div className="text-xl font-bold text-white">{formatNum(data.totalChatbots)}</div>
        </div>
      </div>
    </div>
  );
}
