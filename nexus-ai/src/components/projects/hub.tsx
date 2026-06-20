"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus, Layers, Brain, BookOpen, MessageSquare,
  ArrowRight, Sparkles, CheckCircle, Clock,
  Code2, Globe, Package, Users, TrendingUp,
  Zap, MoreVertical, Settings, Trash2, Building2, Headphones
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useChildrenAi } from "@/contexts/children-ai-context";

type ProjectStatus = "active" | "building" | "paused";

const mockProjects = [
  {
    id: "1",
    name: "Unidade Matriz",
    slug: "unidade-matriz",
    description: "Atendimento centralizado da unidade matriz. Lida com dúvidas de clientes, agendamentos e recepção.",
    type: "store",
    stack: ["Atendimento", "Comercial", "Recepção"],
    status: "active" as ProjectStatus,
    docsCount: 23,
    hasChildAI: true,
    childAIName: "Assistente de Recepção",
    childAIColor: "#6366f1",
    progress: 78,
    lastActivity: "há 2h",
    openTasks: 4,
  },
  {
    id: "2",
    name: "Departamento de Vendas",
    slug: "departamento-vendas",
    description: "Gestão de leads frios e fechamento de novos contratos via WhatsApp.",
    type: "department",
    stack: ["Vendas", "WhatsApp", "Leads"],
    status: "building" as ProjectStatus,
    docsCount: 11,
    hasChildAI: false,
    childAIName: null,
    childAIColor: null,
    progress: 34,
    lastActivity: "há 1d",
    openTasks: 12,
  },
  {
    id: "3",
    name: "Suporte Técnico N1",
    slug: "suporte-tecnico",
    description: "Central de ajuda e resolução de tickets de suporte primário.",
    type: "support",
    stack: ["Zendesk", "Tickets", "Atendimento"],
    status: "active" as ProjectStatus,
    docsCount: 45,
    hasChildAI: false,
    childAIName: null,
    childAIColor: null,
    progress: 91,
    lastActivity: "há 3h",
    openTasks: 2,
  },
];

const statusConfig: Record<ProjectStatus, { label: string; color: string; dot: string }> = {
  active: { label: "Ativo", color: "text-green-400", dot: "bg-green-400" },
  building: { label: "Em desenvolvimento", color: "text-yellow-400", dot: "bg-yellow-400" },
  paused: { label: "Pausado", color: "text-gray-500", dot: "bg-gray-500" },
};

const typeIcons: Record<string, React.ReactNode> = {
  store: <Building2 className="w-4 h-4 text-purple-400" />,
  department: <Users className="w-4 h-4 text-blue-400" />,
  support: <Headphones className="w-4 h-4 text-green-400" />,
};

export function ProjectsHub() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const { activeChildAI } = useChildrenAi();
  const accentColor = activeChildAI?.primaryColor ?? "#6366f1";

  const totalDocs = mockProjects.reduce((a, p) => a + p.docsCount, 0);
  const withAI = mockProjects.filter((p) => p.hasChildAI).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Meus Departamentos</h2>
          <p className="text-gray-400 mt-1">
            O Motor de IA analisa seus dados e cria assistentes especializados
          </p>
        </div>
        <Link
          href="/dashboard/projects/new"
          className="flex items-center gap-2 nexus-gradient text-white px-4 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition"
        >
          <Plus className="w-4 h-4" />
          Nova Unidade
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Departamentos", value: mockProjects.length, icon: Layers, color: "text-purple-400 bg-purple-500/10" },
          { label: "Docs indexados", value: totalDocs, icon: BookOpen, color: "text-blue-400 bg-blue-500/10" },
          { label: "Assistentes Ativos", value: withAI, icon: Brain, color: "text-green-400 bg-green-500/10" },
          { label: "Tarefas abertas", value: mockProjects.reduce((a, p) => a + p.openTasks, 0), icon: CheckCircle, color: "text-yellow-400 bg-yellow-500/10" },
        ].map((s) => (
          <div key={s.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", s.color.split(" ")[1])}>
              <s.icon className={cn("w-4 h-4", s.color.split(" ")[0])} />
            </div>
            <div className="text-2xl font-bold text-white">{s.value}</div>
            <div className="text-gray-500 text-xs mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Context banner */}
      <div
        className="rounded-2xl p-5 flex items-center gap-5 border border-white/10"
        style={{ background: `linear-gradient(135deg, ${accentColor}22, transparent)` }}
      >
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: accentColor }}
        >
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="text-white font-semibold mb-1">
            {activeChildAI?.name ?? "Sua IA"} — {totalDocs} documentos aprendidos
          </h3>
          <p className="text-gray-400 text-sm">
            Sua IA centralizou os processos e pode criar assistentes especializados automaticamente.
            Quanto mais você ensinar, mais inteligente ela fica.
          </p>
        </div>
        <Link
          href="/dashboard/knowledge"
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition flex-shrink-0"
        >
          Ensinar mais
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Projects grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {mockProjects.map((project) => {
          const status = statusConfig[project.status];
          return (
            <div
              key={project.id}
              className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden hover:border-purple-500/30 transition group"
            >
              <div className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                      {typeIcons[project.type]}
                    </div>
                    <div>
                      <h3 className="text-white font-semibold leading-tight">{project.name}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <div className={cn("w-1.5 h-1.5 rounded-full", status.dot)} />
                        <span className={cn("text-xs", status.color)}>{status.label}</span>
                      </div>
                    </div>
                  </div>
                  <div className="relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === project.id ? null : project.id)}
                      className="p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded-lg transition"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openMenu === project.id && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
                        <div className="absolute right-0 top-8 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-1 w-44">
                          <Link href={`/dashboard/projects/${project.id}`} className="flex items-center gap-2 px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                            <Settings className="w-4 h-4" /> Configurar
                          </Link>
                          <button className="flex items-center gap-2 w-full px-4 py-2.5 text-red-400 hover:bg-red-500/5 transition text-sm">
                            <Trash2 className="w-4 h-4" /> Excluir
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Description */}
                <p className="text-gray-400 text-sm leading-relaxed mb-4 line-clamp-2">
                  {project.description}
                </p>

                {/* Stack */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {project.stack.map((tech) => (
                    <span key={tech} className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full">
                      {tech}
                    </span>
                  ))}
                </div>

                {/* Progress */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-500">Progresso</span>
                    <span className="text-gray-300 font-medium">{project.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full nexus-gradient transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                {/* Stats row */}
                <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    {project.docsCount} docs
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    {project.openTasks} tarefas
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {project.lastActivity}
                  </span>
                </div>

                {/* Child AI status */}
                {project.hasChildAI ? (
                  <div
                    className="flex items-center gap-2 p-2.5 rounded-lg border mb-3"
                    style={{ borderColor: `${project.childAIColor}30`, background: `${project.childAIColor}10` }}
                  >
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold text-white"
                      style={{ background: project.childAIColor! }}
                    >
                      {project.childAIName![0]}
                    </div>
                    <span className="text-sm text-gray-300 font-medium">{project.childAIName}</span>
                    <CheckCircle className="w-3.5 h-3.5 text-green-400 ml-auto" />
                  </div>
                ) : (
                  <Link
                    href={`/dashboard/projects/${project.id}/generate-ai`}
                    className="flex items-center justify-center gap-2 w-full p-2.5 rounded-lg border border-dashed border-purple-500/30 text-purple-400 text-sm hover:bg-purple-500/10 transition mb-3"
                  >
                    <Sparkles className="w-4 h-4" />
                    Gerar Assistente automaticamente
                  </Link>
                )}

                {/* Actions */}
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/dashboard/chat?project=${project.id}`}
                    className="flex items-center justify-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium py-2 rounded-lg transition"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Consultar IA
                  </Link>
                  <Link
                    href={`/dashboard/projects/${project.id}`}
                    className="flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-medium py-2 rounded-lg transition"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Gerenciar Unidade
                  </Link>
                </div>
              </div>
            </div>
          );
        })}

        {/* New project card */}
        <Link
          href="/dashboard/projects/new"
          className="bg-[#0d0d14] border border-dashed border-white/10 rounded-xl p-5 flex flex-col items-center justify-center gap-3 hover:border-purple-500/50 hover:bg-purple-500/5 transition group min-h-[340px]"
        >
          <div className="w-12 h-12 rounded-xl bg-white/5 group-hover:bg-purple-500/20 flex items-center justify-center transition">
            <Plus className="w-6 h-6 text-gray-500 group-hover:text-purple-400 transition" />
          </div>
          <div className="text-center">
            <div className="text-white font-medium group-hover:text-purple-300 transition">
              Cadastrar novo departamento
            </div>
            <div className="text-gray-500 text-sm mt-1">
              A IA analisa a base e<br />gera o Assistente ideal
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
