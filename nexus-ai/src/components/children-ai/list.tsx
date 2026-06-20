"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  MessageSquare,
  BookOpen,
  Settings,
  MoreVertical,
  Brain,
  Sparkles,
  ExternalLink,
  Copy,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const mockChildren = [
  {
    id: "1",
    name: "Academy AI",
    slug: "academy-ai",
    segment: "Academia",
    objective: "Auxiliar alunos e professores com dúvidas sobre treinos, nutrição e gestão da academia",
    personality: "Motivador, enérgico e didático",
    language: "pt-BR",
    model: "gpt-4o",
    primaryColor: "#6366f1",
    isActive: true,
    stats: { conversations: 98, documents: 23, users: 156 },
    createdAt: "2024-01-15",
  },
  {
    id: "2",
    name: "Clinic AI",
    slug: "clinic-ai",
    segment: "Saúde",
    objective: "Agendamentos, dúvidas sobre procedimentos e suporte ao paciente",
    personality: "Empático, profissional e acolhedor",
    language: "pt-BR",
    model: "gpt-4o",
    primaryColor: "#8b5cf6",
    isActive: true,
    stats: { conversations: 73, documents: 45, users: 89 },
    createdAt: "2024-02-03",
  },
  {
    id: "3",
    name: "Support AI",
    slug: "support-ai",
    segment: "Suporte",
    objective: "Atendimento ao cliente, resolução de problemas técnicos e FAQ",
    personality: "Paciente, objetivo e solucionador",
    language: "pt-BR",
    model: "gpt-4o-mini",
    primaryColor: "#a855f7",
    isActive: true,
    stats: { conversations: 76, documents: 12, users: 302 },
    createdAt: "2024-02-20",
  },
];

export function ChildrenAIList() {
  const [search, setSearch] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const filtered = mockChildren.filter(
    (ai) =>
      ai.name.toLowerCase().includes(search.toLowerCase()) ||
      ai.segment.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">IAs Filhas</h2>
          <p className="text-gray-400 mt-1">
            {mockChildren.length} IA{mockChildren.length !== 1 ? "s" : ""} criada{mockChildren.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/dashboard/children-ai/new"
          className="flex items-center gap-2 nexus-gradient text-white px-4 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition"
        >
          <Plus className="w-4 h-4" />
          Nova IA Filha
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          type="text"
          placeholder="Buscar IAs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((ai) => (
          <div
            key={ai.id}
            className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden hover:border-purple-500/30 transition group"
          >
            {/* Color bar */}
            <div
              className="h-1.5 w-full"
              style={{ background: ai.primaryColor }}
            />

            <div className="p-5">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                    style={{ background: ai.primaryColor }}
                  >
                    {ai.name[0]}
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{ai.name}</h3>
                    <span className="text-xs bg-white/10 text-gray-300 px-2 py-0.5 rounded-full">
                      {ai.segment}
                    </span>
                  </div>
                </div>
                <div className="relative">
                  <button
                    onClick={() => setOpenMenu(openMenu === ai.id ? null : ai.id)}
                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/5 rounded-lg transition"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  {openMenu === ai.id && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setOpenMenu(null)}
                      />
                      <div className="absolute right-0 top-8 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-1 w-48">
                        <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                          <ExternalLink className="w-4 h-4" />
                          Abrir Chat
                        </button>
                        <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                          <Copy className="w-4 h-4" />
                          Duplicar
                        </button>
                        <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                          <Settings className="w-4 h-4" />
                          Configurar
                        </button>
                        <div className="border-t border-white/10 my-1" />
                        <button className="flex items-center gap-2 w-full px-4 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/5 transition text-sm">
                          <Trash2 className="w-4 h-4" />
                          Excluir
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Objective */}
              <p className="text-gray-400 text-sm leading-relaxed mb-4 line-clamp-2">
                {ai.objective}
              </p>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { icon: MessageSquare, value: ai.stats.conversations, label: "Conversas" },
                  { icon: BookOpen, value: ai.stats.documents, label: "Docs" },
                  { icon: Brain, value: ai.stats.users, label: "Usuários" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white/3 rounded-lg p-2 text-center">
                    <stat.icon className="w-3.5 h-3.5 text-gray-500 mx-auto mb-1" />
                    <div className="text-white text-sm font-semibold">{stat.value}</div>
                    <div className="text-gray-600 text-xs">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Model & status */}
              <div className="flex items-center justify-between text-xs">
                <span className="bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                  {ai.model}
                </span>
                <div className="flex items-center gap-1.5">
                  <div className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    ai.isActive ? "bg-green-400" : "bg-gray-500"
                  )} />
                  <span className={ai.isActive ? "text-green-400" : "text-gray-500"}>
                    {ai.isActive ? "Ativa" : "Pausada"}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-4">
                <Link
                  href={`/dashboard/chat?ai=${ai.id}`}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium py-2 rounded-lg transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat
                </Link>
                <Link
                  href={`/dashboard/children-ai/${ai.id}`}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-medium py-2 rounded-lg transition"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Configurar
                </Link>
              </div>
            </div>
          </div>
        ))}

        {/* New AI card */}
        <Link
          href="/dashboard/children-ai/new"
          className="bg-[#0d0d14] border border-dashed border-white/10 rounded-xl p-5 flex flex-col items-center justify-center gap-3 hover:border-purple-500/50 hover:bg-purple-500/5 transition group min-h-[300px]"
        >
          <div className="w-12 h-12 rounded-xl bg-white/5 group-hover:bg-purple-500/20 flex items-center justify-center transition">
            <Plus className="w-6 h-6 text-gray-500 group-hover:text-purple-400 transition" />
          </div>
          <div className="text-center">
            <div className="text-white font-medium group-hover:text-purple-300 transition">
              Criar Nova IA Filha
            </div>
            <div className="text-gray-500 text-sm mt-1">
              Ou instale do Marketplace
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
