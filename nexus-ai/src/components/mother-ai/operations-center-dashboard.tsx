"use client";

import React, { useState, useEffect, useRef } from "react";
import { prepareTextForSpeech } from "@/lib/voice/speech-preprocessor";
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RefreshCw,
  AlertTriangle,
  BookOpen,
  Coffee,
  Zap,
  CheckCircle,
  HelpCircle,
  Database,
  ArrowLeft,
  Settings,
  Shield,
  Activity,
  User,
  Users,
  Flame,
  AlertCircle,
  X,
  Square,
  CheckSquare
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MotherAIAvatarHero } from "./avatar-hero";
import { useWeather } from "@/contexts/weather-context";

type AIStatus = "working" | "learning" | "waiting" | "overloaded" | "error" | "updating";

interface ChildAI {
  id: string;
  name: string;
  type: string;
  status: AIStatus;
  clients: number;
  lastActive: string;
  icon: React.ReactNode;
  color: string;
  glowColor: string;
  description: string;
}

const INITIAL_AIS: ChildAI[] = [
  {
    id: "academia",
    name: "IA Academia",
    type: "Personal Trainer & Gestão Física",
    status: "working",
    clients: 23,
    lastActive: "Agora mesmo",
    icon: <Zap className="w-4 h-4 text-emerald-400" />,
    color: "#10b981",
    glowColor: "rgba(16, 185, 129, 0.4)",
    description: "Gerencia rotinas de treinos e matrículas ativas."
  },
  {
    id: "clinica",
    name: "IA Clínica",
    type: "Triagem & Agendamento Médico",
    status: "learning",
    clients: 14,
    lastActive: "Há 2 min",
    icon: <BookOpen className="w-4 h-4 text-sky-400" />,
    color: "#0284c7",
    glowColor: "rgba(2, 132, 199, 0.4)",
    description: "Analisando novos prontuários e históricos médicos."
  },
  {
    id: "imobiliaria",
    name: "IA Imobiliária",
    type: "Corretor Virtual & Análise de Crédito",
    status: "waiting",
    clients: 0,
    lastActive: "Há 2 horas",
    icon: <Coffee className="w-4 h-4 text-amber-400" />,
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.2)",
    description: "Aguardando novas propostas ou leads."
  },
  {
    id: "juridica",
    name: "IA Jurídica",
    type: "Análise Contratual & Compliance",
    status: "overloaded",
    clients: 47,
    lastActive: "Agora mesmo",
    icon: <AlertTriangle className="w-4 h-4 text-orange-500" />,
    color: "#f97316",
    glowColor: "rgba(249, 115, 22, 0.5)",
    description: "Alto fluxo de contratos sob revisão simultânea."
  },
  {
    id: "financeira",
    name: "IA Financeira",
    type: "Conciliação & Faturamento",
    status: "error",
    clients: 3,
    lastActive: "Falhou há 5 min",
    icon: <AlertTriangle className="w-4 h-4 text-red-500" />,
    color: "#ef4444",
    glowColor: "rgba(239, 68, 68, 0.6)",
    description: "Falha de conexão com a API de conciliação bancária."
  }
];

interface MonitoringEvent {
  id: string;
  module: string;
  level: string;
  title: string;
  description: string;
  details?: string;
  impact?: string;
  correctiveAction?: string;
  autoRecoverable: boolean;
  status: string;
  createdAt: string;
  resolvedAt?: string;
}

export function OperationsCenterDashboard() {
  const [ais, setAis] = useState<ChildAI[]>(INITIAL_AIS);
  const [selectedAiId, setSelectedAiId] = useState<string>("academia");
  const [isMuted, setIsMuted] = useState(false);
  const [isSimulating, setIsSimulating] = useState(true);
  const speechQueue = useRef<string[]>([]);
  const isSpeaking = useRef(false);

  const { weather, overrideCondition, setOverrideCondition } = useWeather();

  // Dynamic state from database
  const [motherAI, setMotherAI] = useState<{ status: string; avatarColor: string } | null>(null);
  const [events, setEvents] = useState<MonitoringEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<{
    memory?: { rss: string; heapTotal: string; heapUsed: string; external: string };
    cpu?: { user: string; system: string };
    uptime?: string;
  } | null>(null);
  const [blockedCount, setBlockedCount] = useState<number>(0);

  // External Systems Audit states
  const [activeSidebarTab, setActiveSidebarTab] = useState<"child-ais" | "connectors">("child-ais");
  const [externalSystems, setExternalSystems] = useState<any[]>([]);
  const [systemsLoading, setSystemsLoading] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState<any | null>(null);
  const [isAddingSystem, setIsAddingSystem] = useState(false);
  const [newSystemName, setNewSystemName] = useState("");
  const [newSystemPath, setNewSystemPath] = useState("");
  const [addingError, setAddingError] = useState("");
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>({});

  const selectedAi = ais.find((a) => a.id === selectedAiId) || ais[0];

  const fetchExternalSystems = async () => {
    setSystemsLoading(true);
    try {
      const res = await fetch("/api/admin/nexus/systems");
      if (res.ok) {
        const data = await res.json();
        setExternalSystems(data.systems || []);
      }
    } catch (err) {
      console.error("Erro ao buscar sistemas externos:", err);
    } finally {
      setSystemsLoading(false);
    }
  };

  const handleAddSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingError("");
    if (!newSystemName.trim() || !newSystemPath.trim()) return;

    try {
      const res = await fetch("/api/admin/nexus/systems", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newSystemName,
          connectionType: "LOCAL_DIR",
          connectionPath: newSystemPath,
        }),
      });
      if (res.ok) {
        setNewSystemName("");
        setNewSystemPath("");
        setIsAddingSystem(false);
        await fetchExternalSystems();
      } else {
        const errData = await res.json();
        setAddingError(errData.error || "Falha ao adicionar sistema.");
      }
    } catch {
      setAddingError("Erro de conexão.");
    }
  };

  const handleAuditSystem = async (systemId: string) => {
    setActionLoading(`audit-${systemId}`);
    try {
      const res = await fetch(`/api/admin/nexus/systems/${systemId}/audit`, {
        method: "POST",
      });
      if (res.ok) {
        speakText("Auditoria cognitiva concluída com sucesso.");
        await fetchExternalSystems();
        // Refresh detail view if selected
        const updatedRes = await fetch("/api/admin/nexus/systems");
        if (updatedRes.ok) {
          const data = await updatedRes.json();
          const found = data.systems?.find((s: any) => s.id === systemId);
          if (found) setSelectedSystem(found);
        }
      } else {
        const errData = await res.json();
        speakText("Erro durante a auditoria.");
        alert(errData.error || "Erro ao realizar auditoria.");
      }
    } catch {
      alert("Erro ao conectar.");
    } finally {
      setActionLoading(null);
    }
  };

  // Fetch monitoring data
  const fetchMonitoringData = async () => {
    try {
      const res = await fetch("/api/admin/nexus/monitoring");
      if (res.ok) {
        const data = await res.json();
        setMotherAI(data.motherAI);
        setEvents(data.events);
        setMetrics(data.metrics);
        setBlockedCount(data.blockedCount ?? 0);
      }
    } catch (err) {
      console.error("Erro ao buscar dados de monitoramento:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonitoringData();
    const interval = setInterval(fetchMonitoringData, 4000);
    return () => clearInterval(interval);
  }, []);

  // Voice Speech Synthesizer Function
  const speakText = (text: string) => {
    if (isMuted || typeof window === "undefined" || !window.speechSynthesis) return;

    speechQueue.current.push(text);

    const processQueue = () => {
      if (isSpeaking.current || speechQueue.current.length === 0) return;
      
      const nextText = speechQueue.current.shift();
      if (!nextText) return;

      isSpeaking.current = true;
      const utterance = new SpeechSynthesisUtterance(prepareTextForSpeech(nextText));
      utterance.lang = "pt-BR";
      
      const voices = window.speechSynthesis.getVoices();
      const ptVoice = voices.find(v => v.lang.includes("pt-BR") && (v.name.toLowerCase().includes("maria") || v.name.toLowerCase().includes("google") || v.name.toLowerCase().includes("spokesperson")));
      if (ptVoice) {
        utterance.voice = ptVoice;
      }
      utterance.rate = 1.05;

      utterance.onend = () => {
        isSpeaking.current = false;
        setTimeout(processQueue, 300);
      };

      utterance.onerror = () => {
        isSpeaking.current = false;
        setTimeout(processQueue, 300);
      };

      window.speechSynthesis.speak(utterance);
    };

    processQueue();
  };

  // Trigger simulated incident in DB
  const triggerSimulation = async (params: {
    module: string;
    level: string;
    title: string;
    description: string;
    impact?: string;
    correctiveAction?: string;
    autoRecoverable?: boolean;
  }) => {
    try {
      const res = await fetch("/api/admin/nexus/monitoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (res.ok) {
        speakText(`Novo evento de monitoramento no módulo ${params.module}. Nível ${params.level}.`);
        fetchMonitoringData();
      }
    } catch (err) {
      console.error("Falha ao disparar simulação:", err);
    }
  };

  // Trigger incident auto-recovery or manual resolution
  const handleEventAction = async (eventId: string, action: "recover" | "resolve") => {
    setActionLoading(eventId);
    try {
      const res = await fetch("/api/admin/nexus/monitoring", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, action }),
      });
      if (res.ok) {
        speakText(action === "recover" ? "Iniciada a auto recuperação do incidente." : "Incidente marcado como resolvido.");
        fetchMonitoringData();
      }
    } catch (err) {
      console.error("Falha ao executar ação no incidente:", err);
    } finally {
      setActionLoading(null);
    }
  };

  // Status simulation effect
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * ais.length);
      const ai = ais[randomIndex];
      
      let clientDiff = 0;
      const randAction = Math.random();

      if (randAction < 0.25) {
        if (ai.status === "working" || ai.status === "overloaded") {
          clientDiff = Math.floor(Math.random() * 7) - 3;
          const newClients = Math.max(1, ai.clients + clientDiff);
          setAis((prev) =>
            prev.map((a) => (a.id === ai.id ? { ...a, clients: newClients } : a))
          );
        }
      } else if (randAction < 0.4) {
        // Change child status in UI and trigger db monitoring warning
        const statuses: AIStatus[] = ["working", "learning", "waiting"];
        const nextStatus = statuses[Math.floor(Math.random() * statuses.length)];
        if (nextStatus !== ai.status) {
          setAis((prev) =>
            prev.map((a) => (a.id === ai.id ? { ...a, status: nextStatus } : a))
          );
          triggerSimulation({
            module: "ChildAI",
            level: "LOW",
            title: `${ai.name} mudou para ${nextStatus}`,
            description: `Transição operacional da IA Filha ${ai.name} monitorada em tempo real.`,
            autoRecoverable: true
          });
        }
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [ais, isSimulating]);

  // Handle status manual change
  const handleStatusChange = async (id: string, status: AIStatus) => {
    setAis((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          let newClients = a.clients;
          if (status === "waiting" || status === "error" || status === "updating") {
            newClients = 0;
          } else if (status === "working" && a.clients === 0) {
            newClients = 12;
          } else if (status === "overloaded") {
            newClients = 55;
          }
          return { ...a, status, clients: newClients };
        }
        return a;
      })
    );

    const changedAi = ais.find((a) => a.id === id);
    if (!changedAi) return;

    if (status === "error") {
      await triggerSimulation({
        module: "ChildAI",
        level: "HIGH",
        title: `Falha Crítica na ${changedAi.name}`,
        description: `A IA filha ${changedAi.name} reportou erro de conexão com a infraestrutura principal.`,
        autoRecoverable: true,
      });
    } else if (status === "overloaded") {
      await triggerSimulation({
        module: "ChildAI",
        level: "MEDIUM",
        title: `Sobrecarga na ${changedAi.name}`,
        description: `Detecção de filas acumuladas de atendimento na IA filha ${changedAi.name}.`,
        autoRecoverable: true,
      });
    }
  };

  const getStatusText = (status: AIStatus) => {
    switch (status) {
      case "working": return { label: "Trabalhando", color: "text-emerald-400 bg-emerald-400/10 border-emerald-500/25" };
      case "learning": return { label: "Aprendendo", color: "text-sky-400 bg-sky-400/10 border-sky-500/25" };
      case "waiting": return { label: "Aguardando", color: "text-amber-400 bg-amber-400/10 border-amber-500/25" };
      case "overloaded": return { label: "Sobrecarga", color: "text-orange-500 bg-orange-500/10 border-orange-500/25" };
      case "error": return { label: "Erro", color: "text-red-500 bg-red-500/10 border-red-500/25" };
      case "updating": return { label: "Atualizando", color: "text-purple-400 bg-purple-400/10 border-purple-500/25" };
    }
  };

  const getAiCoords = (id: string) => {
    switch (id) {
      case "academia": return { x: 180, y: 190 };
      case "clinica": return { x: 440, y: 180 };
      case "imobiliaria": return { x: 130, y: 310 };
      case "juridica": return { x: 490, y: 300 };
      case "financeira": return { x: 310, y: 360 };
      default: return { x: 310, y: 360 };
    }
  };

  // Severity indicator configs
  const getEventBadgeStyles = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-red-950/80 text-red-300 border-red-800 shadow-[0_0_10px_rgba(127,29,29,0.3)]";
      case "HIGH":
        return "bg-red-500/15 text-red-400 border-red-500/25";
      case "MEDIUM":
        return "bg-orange-500/15 text-orange-400 border-orange-500/25";
      case "LOW":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      case "OPTIMIZED":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/25";
      default:
        return "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";
    }
  };

  const activeColor = motherAI?.avatarColor || "#00f0ff";
  const activeStatus = motherAI?.status || "NORMAL";

  // Check if there are active alerts
  const pendingEvents = events.filter(e => e.status !== "RESOLVED");
  const criticalEvent = pendingEvents.find(e => e.level === "CRITICAL" || e.level === "HIGH");

  return (
    <div className="flex flex-col w-full min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 font-sans">
      {/* Top HUD bar */}
      <div className="h-16 border-b border-indigo-500/20 bg-slate-900/40 backdrop-blur-md flex items-center px-6 gap-4 shrink-0 justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/nexus">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-xl"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex flex-col">
            <h1 className="text-lg font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">
              CENTRO DE OPERAÇÕES NEXUS
            </h1>
            <p className="text-xs text-slate-400">Sala de Comando Visual em Tempo Real</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Sound Synthesizer */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsMuted(!isMuted);
              if (isMuted && typeof window !== "undefined") {
                window.speechSynthesis?.cancel();
              }
            }}
            className={`flex items-center gap-2 rounded-xl border-slate-700/60 hover:bg-slate-800/80 ${
              isMuted ? "text-red-400 border-red-500/20" : "text-cyan-400 border-cyan-500/25 shadow-[0_0_10px_rgba(0,240,255,0.05)]"
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 animate-pulse" />}
            <span className="text-xs font-semibold">{isMuted ? "Mutado" : "Voz Ativa"}</span>
          </Button>

          {/* Simulation controller */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsSimulating(!isSimulating);
            }}
            className={`flex items-center gap-2 rounded-xl border-slate-700/60 hover:bg-slate-800/80 ${
              isSimulating ? "text-emerald-400 border-emerald-500/25" : "text-slate-400"
            }`}
          >
            {isSimulating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span className="text-xs font-semibold">{isSimulating ? "Simulação Ativa" : "Pausado"}</span>
          </Button>

          {/* Global Mother AI Status Indicator */}
          <div
            className="flex items-center gap-2 bg-slate-900 border px-3 py-1.5 rounded-xl transition-all duration-500"
            style={{ borderColor: `${activeColor}55`, boxShadow: `0 0 15px ${activeColor}15` }}
          >
            <span className="flex h-2.5 w-2.5 relative">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: activeColor }}
              ></span>
              <span
                className="relative inline-flex rounded-full h-2.5 w-2.5"
                style={{ backgroundColor: activeColor }}
              ></span>
            </span>
            <span className="text-xs font-mono font-bold" style={{ color: activeColor }}>
              ATHENAS: {activeStatus}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden h-[calc(100vh-8rem)]">
        {/* Left Side: Diagnostics, Config List, and Simulation Trigger Panel */}
        <div className="lg:col-span-3 border-r border-slate-900 p-4 flex flex-col gap-4 overflow-y-auto custom-scrollbar bg-slate-950/60 backdrop-blur-md">
          {/* Warning Banner */}
          {criticalEvent && (
            <div className="p-3 bg-red-950/65 border border-red-500/30 rounded-xl flex items-start gap-2.5 animate-pulse">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-red-200">Incidente Ativo</h4>
                <p className="text-[10px] text-red-300 mt-1 leading-relaxed">{criticalEvent.title}</p>
              </div>
            </div>
          )}

          {/* Tab Selector */}
          <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-900 mb-2">
            <button
              onClick={() => setActiveSidebarTab("child-ais")}
              className={`text-xs py-1.5 rounded-lg font-semibold transition ${
                activeSidebarTab === "child-ais"
                  ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              IAs Filhas
            </button>
            <button
              onClick={() => {
                setActiveSidebarTab("connectors");
                void fetchExternalSystems();
              }}
              className={`text-xs py-1.5 rounded-lg font-semibold transition ${
                activeSidebarTab === "connectors"
                  ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Conectores
            </button>
          </div>

          {activeSidebarTab === "child-ais" ? (
            <>
              <div className="flex items-center gap-2 pb-2 border-b border-slate-900">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Status das IAs Filhas</h2>
              </div>

              <div className="flex flex-col gap-2.5">
                {ais.map((ai) => {
                  const statusInfo = getStatusText(ai.status);
                  const isSelected = selectedAiId === ai.id;
                  return (
                    <button
                      key={ai.id}
                      onClick={() => {
                        setSelectedAiId(ai.id);
                        setSelectedSystem(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition flex flex-col gap-2 ${
                        isSelected
                          ? "bg-slate-900/80 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.1)]"
                          : "bg-slate-900/30 border-slate-900/60 hover:bg-slate-900/50 hover:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          <div className="p-1 rounded-lg bg-slate-950 border border-slate-800">
                            {ai.icon}
                          </div>
                          <span className="font-bold text-sm text-slate-200">{ai.name}</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium uppercase tracking-wider ${statusInfo?.color}`}>
                          {statusInfo?.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-400 font-mono mt-1">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-500" />
                          {ai.clients} clientes
                        </span>
                        <span>Atividade: {ai.lastActive}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-900">
                <span className="text-sm font-bold text-slate-300">Sistemas Externos</span>
                <Button
                  size="sm"
                  onClick={() => setIsAddingSystem(!isAddingSystem)}
                  className="h-7 text-xs px-2 rounded-lg bg-indigo-650 hover:bg-indigo-600 text-white"
                >
                  {isAddingSystem ? "Cancelar" : "+ Adicionar"}
                </Button>
              </div>

              {isAddingSystem && (
                <form onSubmit={handleAddSystem} className="p-3 bg-slate-900/50 border border-slate-900 rounded-xl flex flex-col gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Novo Conector</span>
                  <input
                    type="text"
                    placeholder="Nome do Sistema"
                    value={newSystemName}
                    onChange={(e) => setNewSystemName(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Diretório Local (Caminho)"
                    value={newSystemPath}
                    onChange={(e) => setNewSystemPath(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    required
                  />
                  {addingError && <span className="text-[9px] text-red-400 font-semibold">{addingError}</span>}
                  <Button type="submit" size="sm" className="h-7 text-xs bg-emerald-650 hover:bg-emerald-600 text-white mt-1">
                    Conectar Sistema
                  </Button>
                </form>
              )}

              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                {systemsLoading ? (
                  <span className="text-xs text-slate-500 font-mono text-center py-4">Buscando conectores...</span>
                ) : externalSystems.length === 0 ? (
                  <span className="text-xs text-slate-500 font-mono text-center py-4">Nenhum conector cadastrado.</span>
                ) : (
                  externalSystems.map((sys) => {
                    const isAuditing = actionLoading === `audit-${sys.id}`;
                    return (
                      <div
                        key={sys.id}
                        onClick={() => setSelectedSystem(sys)}
                        className={`p-3 rounded-xl border bg-slate-900/30 hover:bg-slate-900/50 transition cursor-pointer flex flex-col gap-1.5 ${
                          selectedSystem?.id === sys.id ? "border-indigo-500/40" : "border-slate-900/60"
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-xs text-slate-200">{sys.name}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase ${
                            sys.status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-400" :
                            sys.status === "AUDITING" ? "bg-cyan-500/10 text-cyan-400" :
                            "bg-red-500/10 text-red-400"
                          }`}>
                            {sys.status}
                          </span>
                        </div>
                        <span className="text-[9.5px] text-slate-550 truncate font-mono">{sys.connectionPath}</span>
                        
                        <div className="flex justify-between items-center mt-1 pt-1.5 border-t border-slate-950">
                          {sys.lastAuditScore !== null ? (
                            <span className="text-[10px] font-bold text-cyan-400 font-mono">Score: {sys.lastAuditScore}/100</span>
                          ) : (
                            <span className="text-[9px] text-slate-500 font-mono">Sem auditoria</span>
                          )}
                          <Button
                            size="sm"
                            disabled={isAuditing || sys.status === "AUDITING"}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAuditSystem(sys.id);
                            }}
                            className="h-5 px-2 text-[9px] bg-indigo-650 hover:bg-indigo-600 text-white rounded"
                          >
                            {isAuditing ? "Auditando..." : "Auditar"}
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* PAINEL CLIMA INTELLIGENCE */}
          <div className="bg-slate-900/30 border border-slate-900 p-4 rounded-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-900/80">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                <span className="text-emerald-400">📍</span> Clima Inteligente
              </h3>
              <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">{weather?.city || "Brasília"}</span>
            </div>

            {weather ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold tracking-tight text-white">{weather.temp}°C</span>
                    <span className="text-[10px] text-slate-400">Sensação {weather.feelsLike}°C</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 capitalize">
                    {weather.description}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-450 font-mono">
                  <div>💧 Umidade: {weather.humidity}%</div>
                  <div>💨 Vento: {weather.windSpeed} km/h</div>
                </div>

                {/* Overrides / Simulador de Clima */}
                <div className="mt-2 pt-2 border-t border-slate-900">
                  <span className="block text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1.5">Forçar Condição Visual (Avatar)</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(["sunny", "rainy", "stormy", "snowy", "night", "cloudy"] as const).map((cond) => (
                      <button
                        key={cond}
                        onClick={() => setOverrideCondition(overrideCondition === cond ? null : cond)}
                        className={`text-[9.5px] py-1 rounded border font-mono capitalize transition ${
                          overrideCondition === cond
                            ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                            : "bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-400"
                        }`}
                      >
                        {cond === "sunny" ? "☀️ Sol" :
                         cond === "rainy" ? "🌧️ Chuva" :
                         cond === "stormy" ? "⛈️ Raios" :
                         cond === "snowy" ? "❄️ Neve" :
                         cond === "night" ? "🌙 Noite" :
                         "☁️ Nublado"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Previsão de 7 dias resumida */}
                <div className="mt-2 pt-2 border-t border-slate-900">
                  <span className="block text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1.5">Previsão 7 Dias</span>
                  <div className="flex flex-col gap-1 max-h-[85px] overflow-y-auto custom-scrollbar pr-1">
                    {weather.forecast7Days.map((f, i) => (
                      <div key={i} className="flex items-center justify-between text-[9.5px] text-slate-400 font-mono">
                        <span className="w-12 text-slate-300">{f.day}</span>
                        <span>
                          {f.condition === "sunny" ? "☀️" :
                           f.condition === "rainy" ? "🌧️" :
                           f.condition === "stormy" ? "⛈️" :
                           f.condition === "snowy" ? "❄️" :
                           f.condition === "night" ? "🌙" :
                           "☁️"}
                        </span>
                        <span>{f.tempMax}° / {f.tempMin}°C</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <span className="text-xs text-slate-500">Obtendo clima...</span>
            )}
          </div>

          {/* SIMULADOR GLOBAL: Trigger logs of any module and severity level */}
          <div className="bg-slate-900/30 border border-slate-900 p-4 rounded-2xl flex flex-col gap-3">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-red-400" />
              Painel de Simulação de Falhas
            </h3>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Dispare erros simulados em tempo real de qualquer módulo para homologação do monitoramento central de Athenas.
            </p>
            <div className="flex flex-col gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerSimulation({
                  module: "Database",
                  level: "HIGH",
                  title: "Prisma Error - Pool Exceeded",
                  description: "Número máximo de conexões atingido no banco relacional PostgreSQL.",
                  autoRecoverable: true
                })}
                className="w-full justify-start text-[10px] h-8 rounded-lg border-red-500/20 text-red-400 bg-red-950/10 hover:bg-red-950/20"
              >
                💥 Prisma Error (Banco - ALTO)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerSimulation({
                  module: "Autenticação",
                  level: "CRITICAL",
                  title: "Risco de Segurança - Tentativa de Invasão",
                  description: "Múltiplos acessos falhos com força bruta ao perfil Super Admin a partir de IP estrangeiro.",
                  autoRecoverable: false
                })}
                className="w-full justify-start text-[10px] h-8 rounded-lg border-red-900/40 text-rose-300 bg-red-950/40 hover:bg-red-950/50"
              >
                🚨 Tentativa Invasão (Auth - CRÍTICO)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerSimulation({
                  module: "Pagamentos",
                  level: "LOW",
                  title: "Timeout Temporário Stripe",
                  description: "Webhook de confirmação de checkout atrasou mais de 5000ms devido a instabilidade externa.",
                  autoRecoverable: true
                })}
                className="w-full justify-start text-[10px] h-8 rounded-lg border-yellow-500/20 text-yellow-400 bg-yellow-950/10 hover:bg-yellow-950/20"
              >
                ⏳ Stripe Timeout (Pagamentos - BAIXO)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerSimulation({
                  module: "Serviços externos",
                  level: "MEDIUM",
                  title: "Falha de integração - OpenAI API",
                  description: "Serviço OpenAI retornou HTTP 503 Service Unavailable nas requisições da IA Mãe.",
                  autoRecoverable: true
                })}
                className="w-full justify-start text-[10px] h-8 rounded-lg border-orange-500/20 text-orange-400 bg-orange-950/10 hover:bg-orange-950/20"
              >
                🔌 OpenAI Offline (Serviços - MÉDIO)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerSimulation({
                  module: "IA Mãe",
                  level: "OPTIMIZED",
                  title: "Upgrade Concluído - Desempenho Otimizado",
                  description: "Políticas de cache atualizadas com sucesso. Latência de resposta otimizada.",
                  autoRecoverable: false
                })}
                className="w-full justify-start text-[10px] h-8 rounded-lg border-emerald-500/20 text-emerald-400 bg-emerald-950/10 hover:bg-emerald-950/20"
              >
                ⚡ Desempenho (IA Mãe - OTIMIZADO)
              </Button>
            </div>
          </div>

          {/* Quick Manual Simulator panel for selected AI */}
          <div className="mt-auto bg-slate-900/40 border border-slate-900 p-4 rounded-2xl flex flex-col gap-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              Controle Manual: {selectedAi.name}
            </h3>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              Force o estado da IA filha selecionada.
            </p>

            <div className="grid grid-cols-3 gap-1.5">
              {(["working", "learning", "waiting", "overloaded", "error", "updating"] as AIStatus[]).map((st) => (
                <button
                  key={st}
                  onClick={() => handleStatusChange(selectedAi.id, st)}
                  className={`text-[10px] py-1.5 px-1 rounded-lg border font-semibold capitalize transition ${
                    selectedAi.status === st
                      ? "bg-indigo-600/20 border-indigo-500 text-indigo-200"
                      : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400"
                  }`}
                >
                  {st === "working" ? "Trabalhando" :
                   st === "learning" ? "Aprendendo" :
                   st === "waiting" ? "Aguardando" :
                   st === "overloaded" ? "Sobrecarga" :
                   st === "error" ? "Erro" :
                   "Atualizando"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Middle Area: The Sims isometric virtual office */}
        <div className="lg:col-span-6 flex flex-col relative bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/50 via-slate-950 to-slate-950 overflow-hidden">
          {/* Header instructions overlay */}
          <div className="absolute top-4 left-4 z-10 bg-slate-950/70 border border-slate-900 px-3 py-2 rounded-xl backdrop-blur-sm pointer-events-none">
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Dica</span>
            <p className="text-[11px] text-slate-400">Clique nas estações ou prédios para selecioná-los.</p>
          </div>

          {/* ISOMETRIC OFFICE MAP (SVG) */}
          <div className="flex-1 flex items-center justify-center p-4">
            <svg
              viewBox="0 0 640 480"
              className="w-full max-w-[600px] aspect-[4/3] drop-shadow-[0_0_50px_rgba(99,102,241,0.05)]"
            >
              {/* Grid Lines */}
              <g stroke="rgba(99,102,241,0.04)" strokeWidth="1" fill="none">
                {Array.from({ length: 15 }).map((_, i) => {
                  const offset = i * 40;
                  return (
                    <path
                      key={`h-${i}`}
                      d={`M ${0 + offset} 240 L 320 ${80 + offset / 2} L 640 ${240 - offset / 2}`}
                    />
                  );
                })}
                {Array.from({ length: 15 }).map((_, i) => {
                  const offset = i * 40;
                  return (
                    <path
                      key={`v-${i}`}
                      d={`M ${0 + offset} 240 L 320 ${400 - offset / 2} L 640 ${240 + offset / 2}`}
                    />
                  );
                })}
              </g>

              {/* 🏛️ Tower Central = IA Mãe Athenas */}
              <g className="cursor-pointer">
                {/* Floor glow for Athenas */}
                <ellipse
                  cx="320"
                  cy="210"
                  rx="70"
                  ry="35"
                  fill="url(#athenas-glow)"
                  opacity="0.6"
                />

                {/* Central tower platform */}
                <polygon points="320,180 370,205 320,230 270,205" fill="#1e1b4b" stroke={activeColor} strokeWidth="2" />
                <polygon points="270,205 320,230 320,240 270,215" fill="#111827" />
                <polygon points="370,205 320,230 320,240 370,215" fill="#0f172a" />

                {/* Pulsing Holo Beams */}
                <line
                  x1="320"
                  y1="210"
                  x2="320"
                  y2="80"
                  stroke={activeColor}
                  strokeWidth="1.5"
                  strokeDasharray="5 15"
                  className="animate-pulse"
                />

                {/* Holographic Orb of Athenas */}
                <foreignObject x="240" y="30" width="160" height="160">
                  <div className="w-full h-full scale-[0.7] opacity-90 animate-bounce flex items-center justify-center overflow-visible" style={{ animationDuration: "5s" }}>
                    <MotherAIAvatarHero
                      state={activeStatus === "ERROR" || activeStatus === "CRITICAL" ? "interrupted" : "idle"}
                      size="sm"
                      primaryColor={activeColor}
                      isActive={activeStatus !== "CRITICAL"}
                    />
                  </div>
                </foreignObject>

                {/* Text Label */}
                <text x="320" y="255" textAnchor="middle" fill={activeColor} fontSize="11" fontWeight="bold" letterSpacing="1" className="font-mono">
                  TORRE ATHENAS
                </text>
              </g>

              {/* 🏢 Child AI Buildings */}
              {ais.map((ai) => {
                const coords = getAiCoords(ai.id);
                const isSelected = selectedAiId === ai.id;
                const colorHex = ai.color;

                return (
                  <g
                    key={ai.id}
                    onClick={() => {
                      setSelectedAiId(ai.id);
                      setSelectedSystem(null);
                    }}
                    className="cursor-pointer transition-all duration-300"
                    transform={`translate(${coords.x - 40}, ${coords.y - 60})`}
                  >
                    {isSelected && (
                      <ellipse
                        cx="40"
                        cy="65"
                        rx="45"
                        ry="22"
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="2"
                        strokeDasharray="6 3"
                        className="animate-spin"
                        style={{ animationDuration: "12s" }}
                      />
                    )}

                    <ellipse
                      cx="40"
                      cy="65"
                      rx="35"
                      ry="18"
                      fill={colorHex}
                      opacity={ai.status === "error" ? "0.4" : ai.status === "waiting" ? "0.08" : "0.22"}
                      className={ai.status === "error" ? "animate-pulse" : ""}
                    />

                    {/* BASE PLATFORM */}
                    <polygon points="40,45 75,62 40,80 5,62" fill="#0f172a" stroke={isSelected ? "#818cf8" : "#334155"} strokeWidth="1.5" />
                    <polygon points="5,62 40,80 40,85 5,67" fill="#020617" />
                    <polygon points="75,62 40,80 40,85 75,67" fill="#090d16" />

                    {/* MAIN BUILDING STRUCTURE */}
                    <polygon points="40,25 65,37 65,60 40,48" fill="#1e293b" />
                    <polygon points="40,25 15,37 15,60 40,48" fill="#1e293b" opacity="0.8" />
                    
                    <polygon points="40,20 60,30 40,40 20,30" fill={colorHex} opacity={ai.status === "waiting" ? "0.15" : "0.55"} />
                    <polygon points="20,30 40,40 40,48 20,38" fill={colorHex} opacity={ai.status === "waiting" ? "0.1" : "0.4"} />
                    <polygon points="60,30 40,40 40,48 60,38" fill={colorHex} opacity={ai.status === "waiting" ? "0.2" : "0.6"} />

                    {/* Dynamic status layers */}
                    {ai.status === "working" && (
                      <g>
                        <line x1="40" y1="20" x2="40" y2="2" stroke="#10b981" strokeWidth="1.5" className="animate-pulse" />
                        <circle cx="40" cy="2" r="3" fill="#10b981" className="animate-ping" />
                        <circle cx="30" cy="45" r="1.5" fill="#10b981" />
                        <circle cx="50" cy="42" r="1.5" fill="#10b981" />
                      </g>
                    )}

                    {ai.status === "learning" && (
                      <path
                        d="M 12 34 A 28 28 0 0 1 68 34 Z"
                        fill="rgba(2, 132, 199, 0.2)"
                        stroke="#0284c7"
                        strokeWidth="1.2"
                        strokeDasharray="4 2"
                        className="animate-pulse"
                      />
                    )}

                    {ai.status === "overloaded" && (
                      <g className="animate-pulse">
                        <polygon points="40,-3 45,7 35,7" fill="#f97316" />
                        <rect x="39" y="1" width="2" height="3" fill="white" />
                        <circle cx="40" cy="6" r="1" fill="white" />
                      </g>
                    )}

                    {ai.status === "error" && (
                      <g>
                        <circle cx="40" cy="15" r="6" fill="#ef4444" opacity="0.8" className="animate-ping" />
                        <circle cx="40" cy="15" r="3.5" fill="#ef4444" />
                      </g>
                    )}

                    {ai.status === "updating" && (
                      <g>
                        <rect x="22" y="5" width="36" height="50" rx="6" fill="rgba(192, 132, 252, 0.15)" stroke="#a855f7" strokeWidth="1.2" strokeDasharray="3 3" />
                        <line x1="22" y1="25" x2="58" y2="25" stroke="#d8b4fe" strokeWidth="2.5" className="animate-bounce" style={{ animationDuration: "2s" }} />
                      </g>
                    )}

                    {ai.clients > 0 && (
                      <g transform="translate(40, -18)">
                        <rect x="-18" y="-9" width="36" height="15" rx="4" fill="#0f172a" stroke={colorHex} strokeWidth="1" />
                        <text x="0" y="2" fill="white" fontSize="9" textAnchor="middle" fontWeight="bold" className="font-mono">
                          {ai.clients}
                        </text>
                      </g>
                    )}

                    <text x="40" y="96" fill={isSelected ? "white" : "#94a3b8"} fontSize="10" fontWeight="bold" textAnchor="middle" className="font-mono uppercase">
                      {ai.name.replace("IA ", "")}
                    </text>
                  </g>
                );
              })}

              <defs>
                <radialGradient id="athenas-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={activeColor} stopOpacity="0.4" />
                  <stop offset="100%" stopColor={activeColor} stopOpacity="0" />
                </radialGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Right Side: Command Console & Real Narrative Feed */}
        <div className="lg:col-span-3 border-l border-slate-900 p-4 flex flex-col gap-4 overflow-hidden bg-slate-950/60 backdrop-blur-md">
          {/* Section: Diagnostic Detail / Audit Report */}
          {selectedSystem !== null ? (
            <div className="bg-slate-900/50 border border-slate-900/80 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between pb-1 border-b border-slate-900/80">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Auditoria Cognitiva</h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedSystem(null)}
                  className="h-6 w-6 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>

              {selectedSystem.status === "AUDITING" ? (
                <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
                  <RefreshCw className="w-8 h-8 animate-spin text-cyan-400" />
                  <span className="text-xs text-slate-300 font-medium">Análise de Código Ativa</span>
                  <p className="text-[10px] text-slate-500 max-w-[200px] leading-relaxed">
                    Athenas está auditando a árvore de arquivos e mapeando dependências de {selectedSystem.name}...
                  </p>
                </div>
              ) : selectedSystem.lastAuditReport ? (
                (() => {
                  const report = selectedSystem.lastAuditReport as any;
                  const score = selectedSystem.lastAuditScore ?? 0;
                  const critique = report.critique ?? "";
                  const vulnerabilities = report.vulnerabilities ?? [];
                  const actions = report.actions ?? [];

                  return (
                    <div className="flex flex-col gap-3.5">
                      <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-xl border border-slate-900/60">
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Status da Saúde</span>
                          <span className="text-sm font-bold text-slate-200 truncate">{selectedSystem.name}</span>
                          <span className="text-[9px] text-slate-400 font-mono mt-0.5 truncate">{selectedSystem.connectionPath}</span>
                        </div>
                        <div className="flex flex-col items-center justify-center shrink-0 w-12 h-12 rounded-full border bg-slate-900" style={{
                          borderColor: score >= 80 ? "#10b981" : score >= 50 ? "#f97316" : "#ef4444",
                          borderWidth: "2px",
                          boxShadow: `0 0 10px ${score >= 80 ? "rgba(16,185,129,0.15)" : score >= 50 ? "rgba(249,115,22,0.15)" : "rgba(239,68,68,0.15)"}`
                        }}>
                          <span className="text-base font-bold font-mono text-white">{score}</span>
                          <span className="text-[7.5px] text-slate-400 uppercase font-semibold">Score</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 bg-indigo-950/20 p-3 rounded-xl border border-indigo-500/10">
                        <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">Parecer de Athenas</span>
                        <p className="text-[11px] text-slate-350 leading-relaxed italic">
                          "{critique}"
                        </p>
                      </div>

                      <div className="flex flex-col gap-2">
                        <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest">Descobertas ({vulnerabilities.length})</span>
                        <div className="flex flex-col gap-2 max-h-[140px] overflow-y-auto pr-1 custom-scrollbar">
                          {vulnerabilities.length === 0 ? (
                            <span className="text-[11px] text-slate-500 font-mono italic">Nenhum problema crítico detectado.</span>
                          ) : (
                            vulnerabilities.map((vuln: any, idx: number) => {
                              const sevColor = 
                                vuln.severity === "CRITICAL" ? "text-red-400 border-red-500/25 bg-red-950/30" :
                                vuln.severity === "HIGH" ? "text-orange-400 border-orange-500/25 bg-orange-950/20" :
                                vuln.severity === "MEDIUM" ? "text-yellow-400 border-yellow-500/20 bg-yellow-950/10" :
                                "text-sky-400 border-sky-500/25 bg-sky-950/20";
                              return (
                                <div key={idx} className="p-2 rounded-lg border border-slate-900 bg-slate-950/60 flex flex-col gap-1">
                                  <div className="flex justify-between items-start gap-2">
                                    <span className="text-[10px] font-bold text-slate-200">{vuln.title}</span>
                                    <span className={`text-[8px] px-1 py-0.5 rounded font-mono font-bold uppercase tracking-wider border shrink-0 ${sevColor}`}>
                                      {vuln.severity}
                                    </span>
                                  </div>
                                  <p className="text-[9.5px] text-slate-400 leading-normal">{vuln.impact}</p>
                                  <div className="text-[9px] text-indigo-350 font-semibold border-t border-slate-900/60 pt-1 mt-1 font-mono">
                                    Solução: {vuln.solution}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest font-mono">Plano de Ação Recomendado</span>
                        <div className="flex flex-col gap-1.5 max-h-[140px] overflow-y-auto pr-1 custom-scrollbar">
                          {actions.length === 0 ? (
                            <span className="text-[11px] text-slate-500 font-mono italic">Nenhuma ação pendente.</span>
                          ) : (
                            actions.map((action: string, idx: number) => {
                              const actionKey = `${selectedSystem.id}-${idx}`;
                              const isChecked = !!checkedActions[actionKey];
                              return (
                                <button
                                  key={idx}
                                  onClick={() => setCheckedActions(prev => ({ ...prev, [actionKey]: !isChecked }))}
                                  className="flex items-start gap-2 text-left w-full p-1.5 rounded-lg bg-slate-950/40 border border-slate-900 hover:bg-slate-900/40 transition"
                                >
                                  <div className="mt-0.5 shrink-0">
                                    {isChecked ? (
                                      <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                                    ) : (
                                      <Square className="w-3.5 h-3.5 text-slate-500" />
                                    )}
                                  </div>
                                  <span className={`text-[11px] leading-snug ${isChecked ? "text-slate-500 line-through" : "text-slate-350"}`}>
                                    {action}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
                  <AlertTriangle className="w-8 h-8 text-amber-500 animate-pulse" />
                  <span className="text-xs text-slate-300 font-medium">Nenhuma Auditoria Realizada</span>
                  <p className="text-[10px] text-slate-500 max-w-[200px] leading-relaxed">
                    Este sistema externo ainda não passou pelo escaneamento cognitivo de Athenas. Clique em "Auditar" no painel esquerdo para iniciar.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/50 border border-slate-900/80 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Painel de Diagnóstico</h3>
              </div>

              <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-xl border border-slate-900/60">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">IA Selecionada</span>
                  <span className="text-sm font-bold text-slate-200">{selectedAi.name}</span>
                </div>
                <div className="flex flex-col mt-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Especialidade</span>
                  <span className="text-xs text-slate-300">{selectedAi.type}</span>
                </div>
                <div className="flex flex-col mt-1.5">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Descrição do Processo</span>
                  <span className="text-xs text-slate-400 mt-0.5 leading-relaxed">{selectedAi.description}</span>
                </div>
              </div>

              {/* Real Resource Health (Server Telemetry) */}
              <div className="flex flex-col gap-2">
                <div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                    <span>Uso da CPU (Servidor)</span>
                    <span className="font-bold text-slate-200">
                      {metrics?.cpu?.user || "Acessando..."}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                      style={{
                        width: metrics?.cpu?.user ? "42%" : "10%"
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                    <span>RAM Heap Usada</span>
                    <span className="font-bold text-slate-200">
                      {metrics?.memory?.heapUsed || "Obtendo..."} / {metrics?.memory?.heapTotal || "..."}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                      style={{
                        width: metrics?.memory ? `${Math.min(100, Math.round((parseFloat(metrics.memory.heapUsed) / parseFloat(metrics.memory.heapTotal)) * 100))}%` : "30%"
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section: Shield Firewall Telemetry Card */}
          <div className="bg-slate-900/50 border border-slate-900/80 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-450" />
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Firewall Nexus Shield</h3>
            </div>
            <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-xl border border-slate-900/60 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="text-emerald-450 font-bold">ATIVO (Semântico)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ameaças Bloqueadas:</span>
                <span className="text-red-400 font-bold">{blockedCount}</span>
              </div>
              {metrics?.uptime && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Uptime Servidor:</span>
                  <span className="text-indigo-400">{metrics.uptime}</span>
                </div>
              )}
            </div>
          </div>

          {/* Section: Live Event Narrative Feed */}
          <div className="flex-1 flex flex-col gap-2 min-h-0">
            <div className="flex items-center justify-between pb-2 border-b border-slate-900">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Logs da IA Mãe</h3>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Últimos {events.length} eventos</span>
            </div>

            {/* Event List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-2 pr-1.5">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-8 text-slate-500 text-xs gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
                  Carregando monitoramento...
                </div>
              ) : events.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs font-mono">
                  Nenhum evento registrado no banco.
                </div>
              ) : (
                events.map((event) => {
                  const isPending = event.status !== "RESOLVED";
                  const dateStr = new Date(event.createdAt).toLocaleTimeString("pt-BR");
                  const badgeStyle = getEventBadgeStyles(event.level);

                  return (
                    <div
                      key={event.id}
                      className={`p-2.5 rounded-xl border text-[11px] font-mono leading-relaxed transition-all duration-300 ${
                        isPending
                          ? "bg-slate-900/80 border-slate-800 text-slate-200"
                          : "bg-slate-950/40 border-slate-950 text-slate-500"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border uppercase tracking-widest ${badgeStyle}`}>
                          {event.level}
                        </span>
                        <span className="text-[9px] text-slate-650">{dateStr}</span>
                      </div>
                      
                      <div className="font-bold text-slate-300 mb-0.5">{event.title}</div>
                      <div className="text-[10px] text-slate-400 leading-normal mb-1">{event.description}</div>
                      
                      {event.impact && (
                        <div className="text-[9px] text-slate-500 mt-1">
                          <span className="font-semibold text-slate-400">Impacto:</span> {event.impact}
                        </div>
                      )}

                      {event.correctiveAction && (
                        <div className="text-[9px] text-slate-500 mt-0.5">
                          <span className="font-semibold text-slate-400 font-mono">Solução Sugerida:</span> {event.correctiveAction}
                        </div>
                      )}

                      {isPending && (
                        <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-900">
                          <span className="text-[9px] text-indigo-400 font-semibold">
                            Módulo: {event.module}
                          </span>
                          {event.autoRecoverable ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={actionLoading === event.id}
                              onClick={() => handleEventAction(event.id, "recover")}
                              className="h-6 px-2 text-[9px] rounded-lg bg-indigo-950/20 border-indigo-500/30 text-indigo-300 hover:bg-indigo-950/50 hover:text-indigo-200 font-semibold"
                            >
                              {actionLoading === event.id && event.status === "RECOVERING" ? (
                                <RefreshCw className="w-2.5 h-2.5 animate-spin mr-1" />
                              ) : null}
                              Correção Automática
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={actionLoading === event.id}
                              onClick={() => handleEventAction(event.id, "resolve")}
                              className="h-6 px-2 text-[9px] rounded-lg bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                            >
                              Resolver Manualmente
                            </Button>
                          )}
                        </div>
                      )}

                      {!isPending && (
                        <div className="text-[9px] text-emerald-500 mt-1.5 font-bold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Resolvido às {new Date(event.resolvedAt!).toLocaleTimeString("pt-BR")}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
