"use client";

import { useState } from "react";
import {
  Database,
  Code2,
  Palette,
  TrendingUp,
  Package,
  Play,
  CheckCircle,
  Clock,
  Loader,
  MessageSquare,
  Plus,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const agents = [
  {
    id: "architect",
    name: "Arquiteto AI",
    description: "Especialista em banco de dados, arquitetura de APIs e estrutura de sistemas. Projeta soluções escaláveis e bem documentadas.",
    icon: Database,
    color: "#6366f1",
    bg: "bg-indigo-500/10",
    capabilities: ["Modelagem de banco de dados", "Design de APIs REST/GraphQL", "Arquitetura de microsserviços", "Diagramas e documentação"],
    status: "active",
    tasks: 3,
    completedToday: 8,
  },
  {
    id: "developer",
    name: "Desenvolvedor AI",
    description: "Gera código de alta qualidade, corrige bugs e realiza refatorações. Suporta múltiplas linguagens e frameworks.",
    icon: Code2,
    color: "#0ea5e9",
    bg: "bg-sky-500/10",
    capabilities: ["Geração de código", "Correção de bugs", "Refatoração", "Code review"],
    status: "active",
    tasks: 7,
    completedToday: 23,
  },
  {
    id: "designer",
    name: "Designer AI",
    description: "Especialista em UX/UI, criação de fluxos de usuário e design systems. Gera especificações visuais detalhadas.",
    icon: Palette,
    color: "#a855f7",
    bg: "bg-purple-500/10",
    capabilities: ["Wireframes", "Design systems", "Fluxos UX", "Especificações de UI"],
    status: "idle",
    tasks: 0,
    completedToday: 5,
  },
  {
    id: "financial",
    name: "Financeiro AI",
    description: "Analisa custos, receitas e indicadores financeiros. Gera relatórios e projeções para tomada de decisão.",
    icon: TrendingUp,
    color: "#10b981",
    bg: "bg-green-500/10",
    capabilities: ["Análise de custos", "Projeções financeiras", "KPIs", "Relatórios mensais"],
    status: "active",
    tasks: 2,
    completedToday: 4,
  },
  {
    id: "product",
    name: "Produto AI",
    description: "Gerencia roadmap, analisa funcionalidades e monitora a concorrência. Apoia decisões estratégicas de produto.",
    icon: Package,
    color: "#f59e0b",
    bg: "bg-amber-500/10",
    capabilities: ["Roadmap", "Análise de features", "Benchmarking", "User stories"],
    status: "idle",
    tasks: 0,
    completedToday: 2,
  },
];

const mockTasks = [
  { agent: "Desenvolvedor AI", task: "Refatorar módulo de autenticação", status: "running", priority: "high" },
  { agent: "Arquiteto AI", task: "Modelar schema do banco de conhecimento", status: "completed", priority: "high" },
  { agent: "Financeiro AI", task: "Relatório de custos — Junho 2026", status: "completed", priority: "medium" },
  { agent: "Desenvolvedor AI", task: "Implementar endpoint POST /api/conversations", status: "running", priority: "medium" },
  { agent: "Arquiteto AI", task: "Revisar estrutura multi-tenant", status: "pending", priority: "low" },
];

export function AgentsPanel() {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [taskInput, setTaskInput] = useState("");

  const selected = agents.find((a) => a.id === selectedAgent);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Agentes Especializados</h2>
          <p className="text-gray-400 mt-1">IAs especializadas para cada área do seu negócio</p>
        </div>
        <button className="flex items-center gap-2 nexus-gradient text-white px-4 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition">
          <Plus className="w-4 h-4" />
          Novo Agente
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agents list */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {agents.map((agent) => (
            <button
              key={agent.id}
              onClick={() => setSelectedAgent(selectedAgent === agent.id ? null : agent.id)}
              className={cn(
                "bg-[#0d0d14] border rounded-xl p-5 text-left transition hover:border-purple-500/30 group",
                selectedAgent === agent.id ? "border-purple-500/50 bg-purple-500/5" : "border-white/5"
              )}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", agent.bg)}>
                  <agent.icon className="w-5 h-5" style={{ color: agent.color }} />
                </div>
                <div className="flex items-center gap-2">
                  {agent.tasks > 0 && (
                    <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                      {agent.tasks} ativas
                    </span>
                  )}
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    agent.status === "active" ? "bg-green-400" : "bg-gray-600"
                  )} />
                </div>
              </div>
              <h3 className="text-white font-semibold mb-1">{agent.name}</h3>
              <p className="text-gray-400 text-sm line-clamp-2">{agent.description}</p>
              <div className="flex items-center justify-between mt-3 text-xs text-gray-600">
                <span>{agent.completedToday} tarefas hoje</span>
                <span className={agent.status === "active" ? "text-green-400" : "text-gray-500"}>
                  {agent.status === "active" ? "Ativo" : "Disponível"}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Task panel */}
        <div className="space-y-4">
          {selected ? (
            <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", selected.bg)}>
                  <selected.icon className="w-4 h-4" style={{ color: selected.color }} />
                </div>
                <h3 className="text-white font-semibold">{selected.name}</h3>
              </div>

              <p className="text-gray-400 text-sm mb-4">{selected.description}</p>

              <div className="mb-4">
                <p className="text-gray-500 text-xs mb-2">Capacidades</p>
                <div className="space-y-1">
                  {selected.capabilities.map((cap) => (
                    <div key={cap} className="flex items-center gap-2 text-sm text-gray-300">
                      <CheckCircle className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
                      {cap}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/5 pt-4">
                <label className="text-gray-500 text-xs block mb-2">Nova Tarefa</label>
                <textarea
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  placeholder={`Ex: ${selected.capabilities[0]}...`}
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                />
                <button
                  disabled={!taskInput.trim()}
                  className="w-full mt-2 nexus-gradient text-white font-medium py-2.5 rounded-lg hover:opacity-90 transition disabled:opacity-40 flex items-center justify-center gap-2 text-sm"
                >
                  <Play className="w-4 h-4" />
                  Executar Tarefa
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 flex flex-col items-center justify-center text-center py-12">
              <MessageSquare className="w-10 h-10 text-gray-600 mb-3" />
              <p className="text-gray-500 text-sm">Selecione um agente para começar</p>
            </div>
          )}

          {/* Recent tasks */}
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <h3 className="text-white font-semibold mb-3 text-sm">Tarefas Recentes</h3>
            <div className="space-y-2">
              {mockTasks.map((task, i) => (
                <div key={i} className="flex items-start gap-2 p-2 rounded-lg hover:bg-white/3 transition">
                  {task.status === "running" ? (
                    <Loader className="w-3.5 h-3.5 text-blue-400 flex-shrink-0 mt-0.5 animate-spin" />
                  ) : task.status === "completed" ? (
                    <CheckCircle className="w-3.5 h-3.5 text-green-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-gray-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-gray-300 text-xs leading-snug truncate">{task.task}</p>
                    <p className="text-gray-600 text-xs mt-0.5">{task.agent}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
