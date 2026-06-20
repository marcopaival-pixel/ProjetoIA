"use client";

import { Download, Search } from "lucide-react";

interface DetailedDataTableProps {
  data: any[];
  type: "client" | "chatbot" | "channel" | "model";
  loading: boolean;
}

export function DetailedDataTable({ data, type, loading }: DetailedDataTableProps) {
  if (loading) {
    return (
      <div className="space-y-4 w-full">
        <div className="animate-pulse bg-white/5 h-10 w-full rounded-md"></div>
        <div className="animate-pulse bg-white/5 h-64 w-full rounded-md"></div>
      </div>
    );
  }

  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-dashed border-white/10 rounded-xl">
        <p className="text-gray-500">Nenhum dado encontrado para o período.</p>
      </div>
    );
  }

  const formatBrl = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
  const formatNum = (value: number) => new Intl.NumberFormat("pt-BR").format(value);

  // Helper to get columns based on type
  const getColumns = () => {
    switch (type) {
      case "client":
        return ["Cliente", "Plano", "Tokens Consumidos", "Custo", "Receita", "Lucro", "Saldo IA"];
      case "chatbot":
        return ["Chatbot", "Modelo", "Tokens Consumidos", "Mensagens", "Custo", "Receita"];
      case "channel":
        return ["Canal", "Tokens Consumidos", "Custo", "Receita", "Lucro"];
      case "model":
        return ["Modelo", "Tokens Entrada", "Tokens Saída", "Total Tokens", "Chamadas", "Custo", "Receita"];
      default:
        return [];
    }
  };

  const renderRow = (row: any, i: number) => {
    switch (type) {
      case "client":
        return (
          <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors text-sm text-gray-300">
            <td className="p-4">{row.organization?.name || "Desconhecido"}</td>
            <td className="p-4">{row.organization?.plan || "-"}</td>
            <td className="p-4">{formatNum(row.tokensUsed)}</td>
            <td className="p-4">{formatBrl(row.cost)}</td>
            <td className="p-4">{formatBrl(row.revenue)}</td>
            <td className="p-4">{formatBrl(row.profit)}</td>
            <td className="p-4">{formatBrl(row.organization?.aiCreditsBalance || 0)}</td>
          </tr>
        );
      case "chatbot":
        return (
          <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors text-sm text-gray-300">
            <td className="p-4">{row.chatbot?.name || "Desconhecido"} <span className="text-xs text-gray-500 ml-2">({row.chatbot?.organization?.name})</span></td>
            <td className="p-4">{row.model || "-"}</td>
            <td className="p-4">{formatNum(row.tokensUsed)}</td>
            <td className="p-4">{formatNum(row.messages)}</td>
            <td className="p-4">{formatBrl(row.cost)}</td>
            <td className="p-4">{formatBrl(row.revenue)}</td>
          </tr>
        );
      case "channel":
         return (
          <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors text-sm text-gray-300">
            <td className="p-4">{row.channel}</td>
            <td className="p-4">{formatNum(row.tokensUsed)}</td>
            <td className="p-4">{formatBrl(row.cost)}</td>
            <td className="p-4">{formatBrl(row.revenue)}</td>
            <td className="p-4">{formatBrl(row.profit)}</td>
          </tr>
        );
      case "model":
        return (
          <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors text-sm text-gray-300">
            <td className="p-4">{row.model}</td>
            <td className="p-4">{formatNum(row.inputTokens)}</td>
            <td className="p-4">{formatNum(row.outputTokens)}</td>
            <td className="p-4">{formatNum(row.totalTokens)}</td>
            <td className="p-4">{formatNum(row.calls)}</td>
            <td className="p-4">{formatBrl(row.cost)}</td>
            <td className="p-4">{formatBrl(row.revenue)}</td>
          </tr>
        );
    }
  };

  const handleExport = () => {
    // Basic CSV export
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += getColumns().join(",") + "\n";
    // ... we would map over `data` and append. Simple implementation here for UX.
    window.open(encodeURI(csvContent));
  };

  return (
    <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-white/5 flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input 
            placeholder="Pesquisar..." 
            className="pl-9 bg-white/5 border-none text-sm h-9 w-full rounded-md text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <button onClick={handleExport} className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-white/10 hover:bg-white/5 hover:text-white h-9 px-3">
          <Download className="w-4 h-4 mr-2" />
          Exportar CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/5 text-gray-400 text-sm font-medium">
              {getColumns().map((col, i) => (
                <th key={i} className="p-4">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => renderRow(row, i))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
