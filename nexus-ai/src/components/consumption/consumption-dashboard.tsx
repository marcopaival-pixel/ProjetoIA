"use client";

import { useState, useEffect } from "react";
import { ExecutiveSummary } from "./executive-summary";
import { DetailedDataTable } from "./detailed-data-table";
import { cn } from "@/lib/utils";

export function ConsumptionDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async (type: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/consumption?type=${type}`);
      if (!res.ok) {
        console.error("API error:", await res.text());
        setData({ totalTokens: 0, totalCost: 0, totalRevenue: 0, totalProfit: 0, totalRequests: 0, totalConversations: 0, totalChatbots: 0 });
        return;
      }
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(activeTab);
  }, [activeTab]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Inteligência Financeira e Consumo</h2>
        <p className="text-gray-400 mt-1">Gestão de custos, receitas, e consumo de IA em tempo real.</p>
      </div>

      <div className="w-full">
        <div className="flex space-x-1 bg-[#0d0d14] border border-white/5 p-1 rounded-lg w-max mb-6">
          {[
            { id: "overview", label: "Visão Geral" },
            { id: "client", label: "Por Cliente" },
            { id: "chatbot", label: "Por Chatbot" },
            { id: "channel", label: "Por Canal" },
            { id: "model", label: "Por Modelo" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-4 py-2 text-sm font-medium rounded-md transition-colors",
                activeTab === tab.id
                  ? "bg-white/10 text-white"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {activeTab === "overview" && <ExecutiveSummary data={data} loading={loading} />}
          {activeTab === "client" && <DetailedDataTable data={data} type="client" loading={loading} />}
          {activeTab === "chatbot" && <DetailedDataTable data={data} type="chatbot" loading={loading} />}
          {activeTab === "channel" && <DetailedDataTable data={data} type="channel" loading={loading} />}
          {activeTab === "model" && <DetailedDataTable data={data} type="model" loading={loading} />}
        </div>
      </div>
    </div>
  );
}
