"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DollarSign, TrendingUp, TrendingDown, CreditCard,
  Download, Search, Filter, MoreVertical, CheckCircle,
  Clock, AlertCircle, ArrowUpRight, ArrowDownRight, Wallet,
  Calendar, ShieldAlert, BadgePercent, Receipt
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

// Mock data for Receita / Transactions
const mockTransactions = [
  { id: "TRX-001", org: "Academia FitLife", plan: "ENTERPRISE", amount: 1999.00, date: "2024-06-12", status: "completed" },
  { id: "TRX-002", org: "Clínica Saúde+", plan: "PROFESSIONAL", amount: 499.00, date: "2024-06-12", status: "completed" },
  { id: "TRX-003", org: "EduTech Brasil", plan: "ENTERPRISE", amount: 1999.00, date: "2024-06-11", status: "pending" },
  { id: "TRX-004", org: "Imóveis Prime", plan: "PROFESSIONAL", amount: 499.00, date: "2024-06-10", status: "completed" },
  { id: "TRX-005", org: "Tech Solutions", plan: "STARTER", amount: 0.00, date: "2024-06-09", status: "failed" },
];

// Mock data for Cobranças / Invoices
const mockInvoices = [
  { id: "FAT-001", org: "Academia FitLife", plan: "ENTERPRISE", amount: 1999.00, dueDate: "2024-06-25", status: "paid" },
  { id: "FAT-002", org: "Clínica Saúde+", plan: "PROFESSIONAL", amount: 499.00, dueDate: "2024-06-22", status: "paid" },
  { id: "FAT-003", org: "EduTech Brasil", plan: "ENTERPRISE", amount: 1999.00, dueDate: "2024-06-15", status: "overdue" },
  { id: "FAT-004", org: "Imóveis Prime", plan: "PROFESSIONAL", amount: 499.00, dueDate: "2024-06-18", status: "paid" },
  { id: "FAT-005", org: "Tech Solutions", plan: "STARTER", amount: 299.00, dueDate: "2024-06-05", status: "cancelled" },
];

const transactionStatusStyles: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
  completed: { cls: "text-green-400 bg-green-400/10", icon: <CheckCircle className="w-3 h-3" />, label: "Pago" },
  pending: { cls: "text-yellow-400 bg-yellow-400/10", icon: <Clock className="w-3 h-3" />, label: "Pendente" },
  failed: { cls: "text-red-400 bg-red-400/10", icon: <AlertCircle className="w-3 h-3" />, label: "Falhou" },
};

const invoiceStatusStyles: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
  paid: { cls: "text-green-400 bg-green-400/10", icon: <CheckCircle className="w-3 h-3" />, label: "Paga" },
  overdue: { cls: "text-red-400 bg-red-400/10", icon: <ShieldAlert className="w-3 h-3" />, label: "Vencida" },
  cancelled: { cls: "text-gray-400 bg-gray-400/10", icon: <AlertCircle className="w-3 h-3" />, label: "Cancelada" },
};

export function FinancialDashboard() {
  const [search, setSearch] = useState("");
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "receita";

  const isCobrancas = tab === "cobrancas";

  // Filter lists based on tab
  const filteredTransactions = mockTransactions.filter((t) =>
    t.org.toLowerCase().includes(search.toLowerCase()) ||
    t.id.toLowerCase().includes(search.toLowerCase())
  );

  const filteredInvoices = mockInvoices.filter((i) =>
    i.org.toLowerCase().includes(search.toLowerCase()) ||
    i.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {isCobrancas ? "Gestão de Cobranças" : "Dashboard Financeiro"}
          </h2>
          <p className="text-gray-400 mt-1">
            {isCobrancas 
              ? "Controle de faturas, inadimplência e status de pagamentos."
              : "Visão geral de receitas, MRR e transações."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-2 rounded-xl text-sm transition">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-2 rounded-xl text-sm transition">
            <Download className="w-4 h-4" />
            Exportar Relatório
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isCobrancas ? (
          // Invoices / Cobranças KPIs
          [
            { title: "Faturas Emitidas", value: "R$ 4.795", change: "+15.2%", isPositive: true, icon: <Receipt className="w-5 h-5 text-purple-400" />, iconBg: "bg-purple-500/20" },
            { title: "Total Pago", value: "R$ 2.497", change: "+9.1%", isPositive: true, icon: <CheckCircle className="w-5 h-5 text-green-400" />, iconBg: "bg-green-500/20" },
            { title: "Inadimplência (Vencidas)", value: "R$ 1.999", change: "+4.2%", isPositive: false, icon: <ShieldAlert className="w-5 h-5 text-red-400" />, iconBg: "bg-red-500/20" },
            { title: "Taxa de Cobrança", value: "92.4%", change: "+1.2%", isPositive: true, icon: <BadgePercent className="w-5 h-5 text-blue-400" />, iconBg: "bg-blue-500/20" },
          ].map((kpi, idx) => (
            <div key={idx} className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 relative overflow-hidden">
              <div className="flex items-start justify-between mb-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", kpi.iconBg)}>
                  {kpi.icon}
                </div>
                <div className={cn("flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg", kpi.isPositive ? "text-green-400 bg-green-400/10" : "text-red-400 bg-red-400/10")}>
                  {kpi.isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {kpi.change}
                </div>
              </div>
              <div>
                <p className="text-gray-400 text-sm font-medium">{kpi.title}</p>
                <h3 className="text-2xl font-bold text-white mt-1">{kpi.value}</h3>
              </div>
            </div>
          ))
        ) : (
          // Revenue / Receita KPIs
          [
            { title: "MRR", value: "R$ 45.980", change: "+12.5%", isPositive: true, icon: <TrendingUp className="w-5 h-5 text-purple-400" />, iconBg: "bg-purple-500/20" },
            { title: "Receita (Mês)", value: "R$ 52.400", change: "+8.2%", isPositive: true, icon: <DollarSign className="w-5 h-5 text-green-400" />, iconBg: "bg-green-500/20" },
            { title: "Inadimplência", value: "R$ 2.498", change: "-2.1%", isPositive: true, icon: <AlertCircle className="w-5 h-5 text-red-400" />, iconBg: "bg-red-500/20" },
            { title: "Ticket Médio", value: "R$ 850", change: "+5.4%", isPositive: true, icon: <Wallet className="w-5 h-5 text-blue-400" />, iconBg: "bg-blue-500/20" },
          ].map((kpi, idx) => (
            <div key={idx} className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 relative overflow-hidden">
              <div className="flex items-start justify-between mb-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", kpi.iconBg)}>
                  {kpi.icon}
                </div>
                <div className={cn("flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg", kpi.isPositive ? "text-green-400 bg-green-400/10" : "text-red-400 bg-red-400/10")}>
                  {kpi.isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {kpi.change}
                </div>
              </div>
              <div>
                <p className="text-gray-400 text-sm font-medium">{kpi.title}</p>
                <h3 className="text-2xl font-bold text-white mt-1">{kpi.value}</h3>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Table */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden mt-6">
        <div className="p-5 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">
            {isCobrancas ? "Histórico de Faturas" : "Transações Recentes"}
          </h3>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isCobrancas ? "Buscar fatura ou empresa..." : "Buscar transação ou empresa..."}
              className="w-full bg-white/5 border border-white/5 rounded-lg pl-9 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm"
            />
          </div>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5 bg-white/2">
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">
                {isCobrancas ? "ID Fatura" : "ID Transação"}
              </th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Empresa</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Plano</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Valor</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">Status</th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3">
                {isCobrancas ? "Vencimento" : "Data"}
              </th>
              <th className="text-left text-xs text-gray-500 font-medium px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isCobrancas ? (
              // Render Cobranças Invoices
              filteredInvoices.map((invoice) => {
                const status = invoiceStatusStyles[invoice.status];
                return (
                  <tr key={invoice.id} className="hover:bg-white/2 transition group">
                    <td className="px-5 py-3.5 text-gray-300 text-sm font-medium">{invoice.id}</td>
                    <td className="px-5 py-3.5">
                      <div className="text-white text-sm font-medium">{invoice.org}</div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-sm">{invoice.plan}</td>
                    <td className="px-5 py-3.5 text-gray-300 text-sm font-medium">
                      R$ {invoice.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn("flex items-center gap-1.5 text-xs px-2 py-1 rounded-md w-max font-medium", status.cls)}>
                        {status.icon}
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-sm">{formatDate(invoice.dueDate)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button className="p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded-lg transition opacity-0 group-hover:opacity-100">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              // Render Receita Transactions
              filteredTransactions.map((t) => {
                const status = transactionStatusStyles[t.status];
                return (
                  <tr key={t.id} className="hover:bg-white/2 transition group">
                    <td className="px-5 py-3.5 text-gray-300 text-sm font-medium">{t.id}</td>
                    <td className="px-5 py-3.5">
                      <div className="text-white text-sm font-medium">{t.org}</div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-sm">{t.plan}</td>
                    <td className="px-5 py-3.5 text-gray-300 text-sm font-medium">
                      R$ {t.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn("flex items-center gap-1.5 text-xs px-2 py-1 rounded-md w-max font-medium", status.cls)}>
                        {status.icon}
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-sm">{formatDate(t.date)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button className="p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded-lg transition opacity-0 group-hover:opacity-100">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}

            {isCobrancas && filteredInvoices.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-gray-500 text-sm">
                  Nenhuma fatura encontrada.
                </td>
              </tr>
            )}

            {!isCobrancas && filteredTransactions.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-gray-500 text-sm">
                  Nenhuma transação encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
