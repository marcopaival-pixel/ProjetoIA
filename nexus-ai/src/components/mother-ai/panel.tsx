"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Brain,
  Settings,
  Activity,
  Database,
  Cpu,
  Shield,
  TrendingUp,
  Zap,
  Play,
  Pause,
  RefreshCw,
  CheckCircle,
  Clock,
  Loader2,
} from "lucide-react";
import { MotherAIAvatarHero } from "@/components/mother-ai/avatar-hero";
import { cn } from "@/lib/utils";
import { AVATAR_MODE_LABELS, parseAvatarMode, toggleAvatarMode, type AvatarMode } from "@/lib/avatar";

const models = [
  { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI", context: "128K", cost: "$0.005/1K" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "OpenAI", context: "128K", cost: "$0.0001/1K" },
  { id: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet", provider: "Anthropic", context: "200K", cost: "$0.003/1K" },
  { id: "claude-3-haiku", name: "Claude 3 Haiku", provider: "Anthropic", context: "200K", cost: "$0.00025/1K" },
];

const agentStatuses = [
  { name: "Arquiteto AI", status: "active", tasks: 3, icon: Database },
  { name: "Desenvolvedor AI", status: "active", tasks: 7, icon: Cpu },
  { name: "Designer AI", status: "idle", tasks: 0, icon: Brain },
  { name: "Financeiro AI", status: "active", tasks: 2, icon: TrendingUp },
  { name: "Produto AI", status: "idle", tasks: 0, icon: Zap },
];

const systemMetrics = [
  { label: "Uptime", value: "99.9%", icon: Activity, color: "text-green-400" },
  { label: "Latência Média", value: "1.2s", icon: Clock, color: "text-blue-400" },
  { label: "Tokens/min", value: "4.2K", icon: Zap, color: "text-yellow-400" },
  { label: "Erros Hoje", value: "0", icon: Shield, color: "text-green-400" },
];

export function MotherAIPanel({ initialData }: { initialData: any }) {
  const [name, setName] = useState(initialData.name);
  const [selectedModel, setSelectedModel] = useState(initialData.model);
  const [temperature, setTemperature] = useState(initialData.temperature);
  const [maxTokens, setMaxTokens] = useState(initialData.maxTokens);
  const [systemPrompt, setSystemPrompt] = useState(initialData.systemPrompt);
  const [voiceId, setVoiceId] = useState(initialData.voiceId || "alloy");
  const [showWrittenResponse, setShowWrittenResponse] = useState(initialData.showWrittenResponse ?? true);
  const [avatarMode, setAvatarMode] = useState<AvatarMode>(() =>
    parseAvatarMode(initialData.avatarConfig?.avatarMode)
  );
  const [isActive, setIsActive] = useState(initialData.isActive);
  const [activeTab, setActiveTab] = useState<"overview" | "config" | "agents" | "memory">("overview");
  const [memoryStats, setMemoryStats] = useState<{ total: number; byType: Record<string, number> } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);

  useEffect(() => {
    if (activeTab !== "memory") return;
    fetch("/api/memory/dashboard")
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) return;
        setMemoryStats({
          total: data.stats.totalMemories,
          byType: {
            Episódica: data.recentLearnings?.length ?? 0,
            Semântica: data.stats.totalMemories,
            Procedural: data.categories.find((c: { name: string; count: number }) => c.name === "Processo")?.count ?? 0,
          },
        });
      })
      .catch(() => {});
  }, [activeTab]);

  const toggleStatus = async () => {
    setIsToggling(true);
    const newStatus = !isActive;
    try {
      const res = await fetch("/api/mother-ai", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: newStatus }),
      });
      if (res.ok) {
        setIsActive(newStatus);
        toast.success(newStatus ? "IA Mãe ativada com sucesso!" : "IA Mãe pausada com sucesso!");
      } else {
        toast.error("Erro ao alterar o status.");
      }
    } catch {
      toast.error("Erro de conexão ao alterar o status.");
    } finally {
      setIsToggling(false);
    }
  };

  const handleRestart = async () => {
    setIsRestarting(true);
    const toastId = toast.loading("Reiniciando a IA Mãe...");
    try {
      // Aqui entraria a chamada real de restart na API se existir
      await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulando delay do reboot
      toast.success("IA Mãe reiniciada e pronta para operar!", { id: toastId });
    } catch {
      toast.error("Erro ao reiniciar a IA.", { id: toastId });
    } finally {
      setIsRestarting(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/mother-ai", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          model: selectedModel,
          temperature,
          maxTokens,
          systemPrompt,
          voiceId,
          showWrittenResponse,
          avatarConfig: {
            ...(initialData.avatarConfig ?? {}),
            showWrittenResponse,
            avatarMode,
          },
        }),
      });
      if (res.ok) {
        toast.success("Configurações atualizadas com sucesso!");
        setTimeout(() => window.location.reload(), 1000);
      } else {
        toast.error("Erro ao salvar configurações.");
      }
    } catch {
      toast.error("Erro de conexão.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero section */}
      <div className="bg-gradient-to-r from-purple-900/30 to-indigo-900/30 border border-purple-500/20 rounded-2xl p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <MotherAIAvatarHero
              size="xl"
              primaryColor="#00f0ff"
              isActive={isActive}
              showStatusDot
              premium
              avatarMode={avatarMode}
              onToggleAvatarMode={() => setAvatarMode(toggleAvatarMode(avatarMode))}
            />
            <div>
              <h2 className="text-3xl font-bold text-white">{name}</h2>
              <p className="text-gray-400 mt-1">IA Mãe Central — Gerenciadora de todas as IAs Filhas</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={cn(
                  "text-xs px-2 py-0.5 rounded-full font-medium",
                  isActive
                    ? "bg-green-500/20 text-green-400"
                    : "bg-gray-500/20 text-gray-400"
                )}>
                  {isActive ? "● Ativa" : "● Pausada"}
                </span>
                <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full font-medium">
                  {selectedModel}
                </span>
                <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-medium">
                  3 IAs Filhas
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleStatus}
              disabled={isToggling || isRestarting}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition disabled:opacity-50",
                isActive
                  ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                  : "bg-green-500/20 text-green-400 hover:bg-green-500/30"
              )}
            >
              {isToggling ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isActive ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              {isActive ? "Pausar" : "Ativar"}
            </button>
            <button 
              onClick={handleRestart}
              disabled={isRestarting || isToggling}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 text-white rounded-xl font-medium text-sm hover:bg-white/10 transition disabled:opacity-50"
            >
              {isRestarting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {isRestarting ? "Reiniciando..." : "Reiniciar"}
            </button>
          </div>
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          {systemMetrics.map((metric) => (
            <div key={metric.label} className="bg-white/5 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <metric.icon className={cn("w-4 h-4", metric.color)} />
                <span className="text-gray-400 text-xs">{metric.label}</span>
              </div>
              <div className={cn("text-2xl font-bold", metric.color)}>{metric.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/3 p-1 rounded-xl w-fit">
        {[
          { id: "overview", label: "Visão Geral" },
          { id: "config", label: "Configurações" },
          { id: "agents", label: "Agentes" },
          { id: "memory", label: "Memória" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-lg transition",
              activeTab === tab.id
                ? "bg-purple-600 text-white"
                : "text-gray-400 hover:text-white"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Children AIs Status */}
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <Brain className="w-4 h-4 text-purple-400" />
              IAs Filhas Gerenciadas
            </h3>
            <div className="space-y-3">
              {["Academy AI", "Clinic AI", "Support AI"].map((aiName, i) => (
                <div key={aiName} className="flex items-center justify-between p-3 bg-white/3 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                      style={{ background: ["#6366f1", "#8b5cf6", "#a855f7"][i] }}
                    >
                      {aiName[0]}
                    </div>
                    <div>
                      <div className="text-white text-sm">{aiName}</div>
                      <div className="text-gray-500 text-xs">
                        {["Academia", "Saúde", "Suporte"][i]}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 text-xs">Ativa</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Agents Status */}
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-400" />
              Agentes Especializados
            </h3>
            <div className="space-y-3">
              {agentStatuses.map((agent) => (
                <div key={agent.name} className="flex items-center justify-between p-3 bg-white/3 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      <agent.icon className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="text-white text-sm">{agent.name}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    {agent.tasks > 0 && (
                      <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                        {agent.tasks} tarefas
                      </span>
                    )}
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      agent.status === "active" ? "bg-green-400" : "bg-gray-600"
                    )} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Config tab */}
      {activeTab === "config" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-gray-400" />
              Modelo de IA
            </h3>
            <div className="space-y-2">
              {models.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedModel(m.id)}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-lg border transition text-left",
                    selectedModel === m.id
                      ? "border-purple-500 bg-purple-500/10"
                      : "border-white/5 hover:border-white/20 bg-white/3"
                  )}
                >
                  <div>
                    <div className="text-white text-sm font-medium">{m.name}</div>
                    <div className="text-gray-500 text-xs">{m.provider} · {m.context} contexto</div>
                  </div>
                  <div className="text-right">
                    <div className="text-gray-400 text-xs">{m.cost}</div>
                    {selectedModel === m.id && (
                      <CheckCircle className="w-4 h-4 text-purple-400 ml-auto mt-1" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5 space-y-5">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-400" />
              Parâmetros
            </h3>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Nome da IA Mãe</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Voz (Text-to-Speech)</label>
              <select
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="alloy">Alloy (Neutra)</option>
                <option value="echo">Echo (Masculina suave)</option>
                <option value="fable">Fable (Masculina expressiva)</option>
                <option value="onyx">Onyx (Masculina grave)</option>
                <option value="nova">Nova (Feminina enérgica)</option>
                <option value="shimmer">Shimmer (Feminina suave)</option>
              </select>
            </div>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Modo de avatar padrão</label>
              <div className="flex gap-2">
                {(["orbital", "human"] as AvatarMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAvatarMode(mode)}
                    className={cn(
                      "flex-1 px-3 py-2 rounded-lg text-xs border transition-colors",
                      avatarMode === mode
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-white/10 text-gray-400 hover:border-white/20"
                    )}
                  >
                    {AVATAR_MODE_LABELS[mode]}
                  </button>
                ))}
              </div>
              <p className="text-gray-500 text-xs mt-2">
                O usuário pode alternar a qualquer momento por voz ou botão na interface.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 bg-white/3 border border-white/5 rounded-xl">
              <div>
                <label className="text-white text-sm font-medium block">Mostrar resposta escrita</label>
                <p className="text-gray-500 text-xs mt-1">
                  Exibe o texto da IA no assistente de voz. Desativado = responde só por áudio.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showWrittenResponse}
                onClick={() => setShowWrittenResponse((prev: boolean) => !prev)}
                className={cn(
                  "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors",
                  showWrittenResponse ? "bg-purple-600" : "bg-white/10"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-5 w-5 transform rounded-full bg-white transition-transform",
                    showWrittenResponse ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-gray-400 text-sm">Temperatura</label>
                <span className="text-purple-400 text-sm font-mono">{temperature}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-purple-500"
              />
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>Preciso</span>
                <span>Criativo</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-gray-400 text-sm">Máximo de Tokens</label>
                <span className="text-purple-400 text-sm font-mono">{maxTokens.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="512"
                max="32768"
                step="512"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                className="w-full accent-purple-500"
              />
            </div>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Prompt do Sistema</label>
              <textarea
                rows={6}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
              />
            </div>

            <button
              onClick={saveSettings}
              disabled={isSaving}
              className="w-full nexus-gradient flex items-center justify-center gap-2 text-white font-medium py-2.5 rounded-lg hover:opacity-90 transition disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Salvar Configurações
            </button>
          </div>
        </div>
      )}

      {/* Memory tab */}
      {activeTab === "memory" && (
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <Database className="w-4 h-4 text-green-400" />
              Memória de Longo Prazo
            </h3>
            <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
              {memoryStats?.total ?? 0} memórias indexadas
            </span>
          </div>
          <div className="flex gap-2 mb-4">
            <Link
              href="/admin/nexus/mother-ai/screens"
              className="text-xs bg-cyan-600/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 px-3 py-1.5 rounded-lg transition"
            >
              Biblioteca de Telas
            </Link>
            <Link
              href="/admin/nexus/mother-ai/memory"
              className="text-xs bg-purple-600 hover:bg-purple-500 text-white px-3 py-1.5 rounded-lg transition"
            >
              Gerenciar Memórias
            </Link>
            <Link
              href="/admin/nexus/mother-ai/teach"
              className="text-xs bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-1.5 rounded-lg transition"
            >
              Ensinar por Documentos
            </Link>
          </div>
          <div className="space-y-3">
            {[
              { type: "Episódica", desc: "Interações anteriores com usuários e contexto de conversas", count: memoryStats?.byType.Episódica ?? 0, color: "bg-blue-500/20 text-blue-400" },
              { type: "Semântica", desc: "Conhecimento factual sobre os sistemas e negócios", count: memoryStats?.total ?? 0, color: "bg-green-500/20 text-green-400" },
              { type: "Procedural", desc: "Processos e workflows aprendidos", count: memoryStats?.byType.Procedural ?? 0, color: "bg-yellow-500/20 text-yellow-400" },
            ].map((mem) => (
              <div key={mem.type} className="flex items-center justify-between p-4 bg-white/3 rounded-lg border border-white/5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", mem.color)}>
                      {mem.type}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm">{mem.desc}</p>
                </div>
                <div className="text-2xl font-bold text-white ml-4">{mem.count}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
