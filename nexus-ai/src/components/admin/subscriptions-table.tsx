"use client";

import { useState } from "react";
import {
  Search, Plus, MoreVertical, CheckCircle, Clock,
  Ban, Eye, Settings, Trash2, Filter, Download,
  CreditCard, ChevronUp, ChevronDown, AlertCircle, RefreshCcw
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

const mockSubscriptions = [
  { id: "1", organization: "Academia FitLife", plan: "ENTERPRISE", status: "ACTIVE", mrr: 1999, currentPeriodEnd: "2024-07-10", isCancelled: false },
  { id: "2", organization: "Clínica Saúde+", plan: "PROFESSIONAL", status: "ACTIVE", mrr: 499, currentPeriodEnd: "2024-07-22", isCancelled: false },
  { id: "3", organization: "EduTech Brasil", plan: "ENTERPRISE", status: "PAST_DUE", mrr: 1999, currentPeriodEnd: "2024-06-05", isCancelled: false },
  { id: "4", organization: "Imóveis Prime", plan: "PROFESSIONAL", status: "ACTIVE", mrr: 499, currentPeriodEnd: "2024-07-14", isCancelled: true },
  { id: "5", organization: "Support Corp", plan: "STARTER", status: "TRIALING", mrr: 0, currentPeriodEnd: "2024-07-01", isCancelled: false },
  { id: "6", organization: "RestaurantAI Demo", plan: "STARTER", status: "CANCELLED", mrr: 0, currentPeriodEnd: "2024-04-12", isCancelled: true },
];

const planBadge: Record<string, string> = {
  ENTERPRISE: "bg-purple-500/20 text-purple-400",
  PROFESSIONAL: "bg-blue-500/20 text-blue-400",
  STARTER: "bg-gray-500/20 text-gray-400",
  UNLIMITED: "bg-yellow-500/20 text-yellow-400",
};

const statusBadge: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
  ACTIVE: { cls: "text-green-400", icon: <CheckCircle className="w-3.5 h-3.5" />, label: "Ativa" },
  TRIALING: { cls: "text-blue-400", icon: <Clock className="w-3.5 h-3.5" />, label: "Trial" },
  PAST_DUE: { cls: "text-yellow-400", icon: <AlertCircle className="w-3.5 h-3.5" />, label: "Atrasada" },
  CANCELLED: { cls: "text-red-400", icon: <Ban className="w-3.5 h-3.5" />, label: "Cancelada" },
  PAUSED: { cls: "text-gray-400", icon: <Clock className="w-3.5 h-3.5" />, label: "Pausada" },
};

export function SubscriptionsTable() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [sortField, setSortField] = useState<string>("currentPeriodEnd");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const filtered = mockSubscriptions
    .filter((s) =>
      (statusFilter === "ALL" || s.status === statusFilter) &&
      (s.organization.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      const v = sortDir === "asc" ? 1 : -1;
      if (sortField === "organization") return a.organization.localeCompare(b.organization) * v;
      if (sortField === "mrr") return (a.mrr - b.mrr) * v;
      if (sortField === "currentPeriodEnd") return a.currentPeriodEnd.localeCompare(b.currentPeriodEnd) * v;
      return 0;
    });

  const handleSort = (field: string) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: string }) =>
    sortField === field
      ? sortDir === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
      : null;

  const totalMRR = filtered.reduce((acc, curr) => acc + curr.mrr, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Assinaturas</h2>
          <div className="flex items-center gap-4 mt-1">
            <p className="text-gray-400">{filtered.length} assinaturas</p>
            <div className="w-1 h-1 rounded-full bg-gray-600" />
            <p className="text-green-400 font-medium">MRR: R$ {totalMRR.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-2 rounded-xl text-sm transition">
            <Download className="w-4 h-4" />
            Exportar
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por empresa..."
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <div className="flex gap-1">
          {["ALL", "ACTIVE", "TRIALING", "PAST_DUE", "CANCELLED"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition",
                statusFilter === s ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
              )}
            >
              {s === "ALL" ? "Todas" : s === "ACTIVE" ? "Ativas" : s === "TRIALING" ? "Trial" : s === "PAST_DUE" ? "Atrasadas" : "Canceladas"}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              {[
                { key: "organization", label: "Empresa" },
                { key: "plan", label: "Plano" },
                { key: "status", label: "Status" },
                { key: "mrr", label: "MRR" },
                { key: "currentPeriodEnd", label: "Próxima Cobrança" },
                { key: "actions", label: "" },
              ].map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.key !== "actions" && handleSort(col.key)}
                  className={cn(
                    "text-left text-xs text-gray-500 font-medium px-5 py-3",
                    col.key !== "actions" && "cursor-pointer hover:text-white select-none"
                  )}
                >
                  <span className="flex items-center gap-1">
                    {col.label}
                    <SortIcon field={col.key} />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((sub) => {
              const status = statusBadge[sub.status];
              return (
                <tr key={sub.id} className="hover:bg-white/2 transition group">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                        <CreditCard className="w-4 h-4 text-green-400" />
                      </div>
                      <div>
                        <div className="text-white text-sm font-medium">{sub.organization}</div>
                        {sub.isCancelled && <div className="text-red-400 text-[10px] uppercase font-bold tracking-wider">Cancela no fim do ciclo</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", planBadge[sub.plan])}>
                      {sub.plan}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn("flex items-center gap-1.5 text-xs", status.cls)}>
                      {status.icon}
                      {status.label}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-300 text-sm font-medium">
                    R$ {sub.mrr.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-5 py-3.5 text-gray-500 text-sm">{formatDate(sub.currentPeriodEnd)}</td>
                  <td className="px-5 py-3.5">
                    <div className="relative flex justify-end">
                      <button
                        onClick={() => setOpenMenu(openMenu === sub.id ? null : sub.id)}
                        className="p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded-lg transition opacity-0 group-hover:opacity-100"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {openMenu === sub.id && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
                          <div className="absolute right-0 top-8 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-1 w-48">
                            <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                              <Eye className="w-4 h-4" /> Ver Detalhes
                            </button>
                            <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                              <RefreshCcw className="w-4 h-4" /> Alterar Plano
                            </button>
                            <div className="border-t border-white/10 my-1" />
                            {!sub.isCancelled && sub.status !== "CANCELLED" ? (
                              <button className="flex items-center gap-2 w-full px-4 py-2.5 text-red-400 hover:bg-red-500/5 transition text-sm">
                                <Ban className="w-4 h-4" /> Cancelar Assinatura
                              </button>
                            ) : (
                              <button className="flex items-center gap-2 w-full px-4 py-2.5 text-green-400 hover:bg-green-500/5 transition text-sm">
                                <RefreshCcw className="w-4 h-4" /> Reativar Assinatura
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
