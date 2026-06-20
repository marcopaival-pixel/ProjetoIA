"use client";

import { useState } from "react";
import {
  Search, Plus, MoreVertical, CheckCircle,
  Ban, Eye, Settings, Trash2, Box, Users, Zap, Bot,
  CreditCard
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

const mockPlans = [
  { id: "1", name: "STARTER", price: 0, interval: "month", status: "active", subscribers: 1450, limits: { tokens: "1M", members: 3, childAIs: 1 }, createdAt: "2023-11-01" },
  { id: "2", name: "PROFESSIONAL", price: 499, interval: "month", status: "active", subscribers: 320, limits: { tokens: "10M", members: 10, childAIs: 3 }, createdAt: "2023-11-01" },
  { id: "3", name: "ENTERPRISE", price: 1999, interval: "month", status: "active", subscribers: 85, limits: { tokens: "50M", members: "Unlimited", childAIs: 10 }, createdAt: "2023-11-01" },
  { id: "4", name: "UNLIMITED", price: 4999, interval: "month", status: "active", subscribers: 12, limits: { tokens: "Unlimited", members: "Unlimited", childAIs: "Unlimited" }, createdAt: "2024-02-15" },
  { id: "5", name: "BETA_TESTER", price: 0, interval: "month", status: "legacy", subscribers: 45, limits: { tokens: "5M", members: 5, childAIs: 2 }, createdAt: "2023-08-01" },
];

const planBadge: Record<string, string> = {
  ENTERPRISE: "bg-purple-500/20 text-purple-400",
  PROFESSIONAL: "bg-blue-500/20 text-blue-400",
  STARTER: "bg-gray-500/20 text-gray-400",
  UNLIMITED: "bg-yellow-500/20 text-yellow-400",
  BETA_TESTER: "bg-red-500/20 text-red-400",
};

const statusBadge: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
  active: { cls: "text-green-400", icon: <CheckCircle className="w-3.5 h-3.5" />, label: "Ativo" },
  legacy: { cls: "text-yellow-400", icon: <Ban className="w-3.5 h-3.5" />, label: "Legado" },
};

export function PlansTable() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const filtered = mockPlans
    .filter((p) =>
      (statusFilter === "ALL" || p.status === statusFilter) &&
      (p.name.toLowerCase().includes(search.toLowerCase()))
    );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Planos</h2>
          <div className="flex items-center gap-4 mt-1">
            <p className="text-gray-400">{filtered.length} planos cadastrados</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 nexus-gradient text-white px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition">
            <Plus className="w-4 h-4" />
            Novo Plano
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome do plano..."
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <div className="flex gap-1">
          {["ALL", "active", "legacy"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition",
                statusFilter === s ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
              )}
            >
              {s === "ALL" ? "Todos" : s === "active" ? "Ativos" : "Legados"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((plan) => {
          const status = statusBadge[plan.status];
          return (
            <div key={plan.id} className="bg-[#0d0d14] border border-white/5 hover:border-white/10 rounded-xl p-5 transition group relative">
              <div className="absolute top-5 right-5">
                <button
                  onClick={() => setOpenMenu(openMenu === plan.id ? null : plan.id)}
                  className="p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded-lg transition"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
                {openMenu === plan.id && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
                    <div className="absolute right-0 top-8 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-1 w-44">
                      <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                        <Eye className="w-4 h-4" /> Ver Detalhes
                      </button>
                      <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                        <Settings className="w-4 h-4" /> Editar Plano
                      </button>
                      <div className="border-t border-white/10 my-1" />
                      <button className="flex items-center gap-2 w-full px-4 py-2.5 text-red-400 hover:bg-red-500/5 transition text-sm">
                        <Trash2 className="w-4 h-4" /> Excluir
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                  <Box className="w-6 h-6 text-gray-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                    <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider", planBadge[plan.name] || planBadge.STARTER)}>
                      {plan.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {plan.subscribers.toLocaleString()} assinantes
                    </span>
                    <span className={cn("flex items-center gap-1.5", status.cls)}>
                      {status.icon}
                      {status.label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mb-6 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-white">
                  R$ {plan.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </span>
                <span className="text-gray-500 text-sm">/ {plan.interval === "month" ? "mês" : "ano"}</span>
              </div>

              <div className="bg-[#1a1a2e] rounded-lg p-4 space-y-3">
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Limites do Plano</h4>
                
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-300">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span>Tokens Mensais</span>
                  </div>
                  <span className="font-medium text-white">{plan.limits.tokens}</span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-300">
                    <Bot className="w-4 h-4 text-purple-500" />
                    <span>IAs Filhas</span>
                  </div>
                  <span className="font-medium text-white">{plan.limits.childAIs}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-300">
                    <Users className="w-4 h-4 text-blue-500" />
                    <span>Membros da Equipe</span>
                  </div>
                  <span className="font-medium text-white">{plan.limits.members}</span>
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
