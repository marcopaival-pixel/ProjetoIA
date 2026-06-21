"use client";

import { useState, useEffect } from "react";
import { 
  Database, 
  Plus, 
  Loader, 
  Play, 
  AlertTriangle, 
  Shield, 
  Activity, 
  X, 
  CheckSquare, 
  Square, 
  RefreshCw 
} from "lucide-react";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";

export default function ClientConnectorsPage() {
  const { availableAIs, isLoading: loadingAIs } = useChildrenAi();
  
  const [systems, setSystems] = useState<any[]>([]);
  const [loadingSystems, setLoadingSystems] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState<any | null>(null);
  
  // Registration Form State
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Audit Selection State
  const [selectedAiMap, setSelectedAiMap] = useState<Record<string, string>>({});
  const [auditingSystemId, setAuditingSystemId] = useState<string | null>(null);

  // Action checklist state
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>({});

  const fetchSystems = async () => {
    setLoadingSystems(true);
    try {
      const res = await fetch("/api/org/systems");
      if (res.ok) {
        const data = await res.json();
        setSystems(data.systems || []);
      }
    } catch (err) {
      toast.error("Erro ao carregar conectores.");
    } finally {
      setLoadingSystems(false);
    }
  };

  useEffect(() => {
    void fetchSystems();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !path.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/org/systems", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          connectionType: "LOCAL_DIR",
          connectionPath: path.trim(),
        }),
      });

      if (res.ok) {
        toast.success("Conector de sistema registrado com sucesso!");
        setName("");
        setPath("");
        setIsAdding(false);
        await fetchSystems();
      } else {
        const errData = await res.json();
        toast.error(errData.error || "Falha ao registrar conector.");
      }
    } catch {
      toast.error("Erro ao registrar conector.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAudit = async (systemId: string) => {
    const childAIId = selectedAiMap[systemId];
    if (!childAIId) {
      toast.error("Selecione uma IA Especialista para realizar a auditoria.");
      return;
    }

    setAuditingSystemId(systemId);
    toast.info("Iniciando auditoria cognitiva de segurança e escopo...");
    try {
      const res = await fetch(`/api/org/systems/${systemId}/audit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childAIId }),
      });

      const data = await res.json();
      if (res.ok) {
        if (data.outOfScope) {
          toast.warning("Auditoria suspensa: Domínio de sistema incompatível.");
        } else {
          toast.success("Auditoria concluída com sucesso!");
        }
        await fetchSystems();
        
        // Refresh detail view if it's the currently selected system
        const found = data.system;
        if (found && selectedSystem?.id === systemId) {
          setSelectedSystem(found);
        } else if (found) {
          setSelectedSystem(found);
        }
      } else {
        toast.error(data.error || "Falha ao realizar auditoria.");
      }
    } catch {
      toast.error("Erro ao processar auditoria.");
    } finally {
      setAuditingSystemId(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080810] text-slate-100 font-sans">
      <Header title="Conectores de Sistemas Externos" />

      <div className="flex-1 overflow-hidden p-8 flex flex-col min-h-0">
        <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col lg:flex-row gap-8 min-h-0">
          
          {/* Left panel: List and Create systems */}
          <div className="flex-1 flex flex-col min-h-0 gap-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
                  <Database className="w-5.5 h-5.5 text-indigo-400" />
                  Sistemas Conectados
                </h1>
                <p className="text-xs text-gray-400 mt-1">
                  Mapeie diretórios locais para permitir que as IAs Filhas auditem arquitetura e conformidade.
                </p>
              </div>
              <Button
                onClick={() => setIsAdding(!isAdding)}
                className="bg-indigo-650 hover:bg-indigo-600 text-white rounded-xl text-xs px-4 h-9 font-medium"
              >
                {isAdding ? "Cancelar" : "+ Conectar Sistema"}
              </Button>
            </div>

            {isAdding && (
              <form onSubmit={handleRegister} className="bg-[#0d0d14] border border-white/5 p-5 rounded-2xl space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Novo Conector Local</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-gray-450 uppercase">Nome do Sistema</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: API de Agendamento"
                      className="w-full bg-[#161622] border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-gray-450 uppercase">Caminho do Diretório (Local)</label>
                    <input
                      type="text"
                      required
                      value={path}
                      onChange={(e) => setPath(e.target.value)}
                      placeholder="Ex: C:\Projetos\api-sistema"
                      className="w-full bg-[#161622] border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs h-9"
                  >
                    {isSubmitting ? <Loader className="w-4 h-4 animate-spin mr-2" /> : null}
                    Registrar e Validar Conector
                  </Button>
                </div>
              </form>
            )}

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 min-h-0">
              {loadingSystems ? (
                <div className="flex items-center justify-center py-20">
                  <Loader className="w-8 h-8 text-indigo-500 animate-spin" />
                </div>
              ) : systems.length === 0 ? (
                <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-12 text-center">
                  <Database className="w-12 h-12 text-gray-700 mx-auto mb-4" />
                  <h3 className="text-base font-semibold text-white mb-1">Nenhum Conector Cadastrado</h3>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto mb-4">
                    Registre seu diretório de código-base local para iniciar auditorias automatizadas pelas IAs Especialistas.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {systems.map((sys) => {
                    const isAuditing = auditingSystemId === sys.id || sys.status === "AUDITING";
                    const isSelected = selectedSystem?.id === sys.id;
                    const childAiId = selectedAiMap[sys.id] || "";

                    return (
                      <div
                        key={sys.id}
                        onClick={() => setSelectedSystem(sys)}
                        className={`bg-[#0d0d14] border rounded-2xl p-5 transition cursor-pointer flex flex-col gap-4 ${
                          isSelected ? "border-indigo-500/40 bg-indigo-950/5" : "border-white/5 hover:border-white/10"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="min-w-0">
                            <h3 className="font-bold text-sm text-white truncate">{sys.name}</h3>
                            <p className="text-[11px] text-gray-500 font-mono mt-0.5 truncate max-w-md">{sys.connectionPath}</p>
                          </div>
                          <span className={`text-[9px] px-2 py-0.5 rounded font-mono uppercase tracking-wider ${
                            sys.status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                            sys.status === "AUDITING" ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-pulse" :
                            "bg-red-500/10 text-red-400 border border-red-500/20"
                          }`}>
                            {sys.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <select
                              value={childAiId}
                              onChange={(e) => setSelectedAiMap(prev => ({ ...prev, [sys.id]: e.target.value }))}
                              disabled={isAuditing || loadingAIs}
                              className="bg-[#161622] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            >
                              <option value="">Selecionar IA Especialista...</option>
                              {availableAIs.map((ai) => (
                                <option key={ai.id} value={ai.id}>
                                  {ai.name} ({ai.segment || "Geral"})
                                </option>
                              ))}
                            </select>

                            <Button
                              size="sm"
                              disabled={isAuditing || !childAiId}
                              onClick={() => handleAudit(sys.id)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs h-8 px-3"
                            >
                              {isAuditing ? (
                                <>
                                  <RefreshCw className="w-3 h-3 animate-spin mr-1.5" />
                                  Auditando...
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3 mr-1.5" />
                                  Auditar
                                </>
                              )}
                            </Button>
                          </div>

                          {sys.lastAuditScore !== null ? (
                            <span className="text-xs font-bold text-cyan-400 font-mono">
                              Último Score: {sys.lastAuditScore}/100
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-500 italic">Sem auditoria recente</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right panel: Details of selected System and Audit findings */}
          <div className="w-full lg:w-96 shrink-0 flex flex-col min-h-0 bg-[#0d0d14] border border-white/5 p-5 rounded-2xl">
            {selectedSystem ? (
              <div className="flex flex-col h-full min-h-0">
                <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-white">Resultado da Auditoria</span>
                  </div>
                  <button
                    onClick={() => setSelectedSystem(null)}
                    className="text-gray-500 hover:text-white p-1 hover:bg-white/5 rounded-lg transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {selectedSystem.status === "AUDITING" ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                    <RefreshCw className="w-8 h-8 animate-spin text-cyan-400" />
                    <span className="text-xs font-medium text-slate-300">Auditoria em Andamento</span>
                    <p className="text-[11px] text-gray-500 max-w-[200px] leading-relaxed">
                      A IA Especialista está verificando dependências e conferindo regras de domínio do seu sistema...
                    </p>
                  </div>
                ) : selectedSystem.lastAuditReport ? (
                  (() => {
                    const report = selectedSystem.lastAuditReport;
                    const isOutOfScope = selectedSystem.lastAuditScore === 0 && report.critique?.includes("Não fui treinada");
                    const score = selectedSystem.lastAuditScore ?? 0;
                    const critique = report.critique ?? "";
                    const vulnerabilities = report.vulnerabilities ?? [];
                    const actions = report.actions ?? [];

                    return (
                      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-4 min-h-0">
                        {/* Score and Header Info */}
                        <div className="bg-[#080810] border border-white/5 p-4 rounded-xl flex items-center justify-between">
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">Pontuação do Domínio</span>
                            <h4 className="text-sm font-bold text-slate-200 truncate mt-0.5">{selectedSystem.name}</h4>
                          </div>
                          <div className="w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center shrink-0 bg-[#0d0d14]" style={{
                            borderColor: isOutOfScope ? "#ef4444" : score >= 80 ? "#10b981" : score >= 50 ? "#f97316" : "#ef4444",
                          }}>
                            <span className="text-xs font-bold font-mono text-white">{score}</span>
                            <span className="text-[7px] text-slate-400 uppercase font-semibold">Score</span>
                          </div>
                        </div>

                        {/* Domain validation error or successful critique */}
                        {isOutOfScope ? (
                          <div className="p-4 bg-red-950/20 border border-red-500/20 rounded-xl flex gap-2.5">
                            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5 animate-pulse" />
                            <div>
                              <h5 className="text-xs font-bold text-red-200 uppercase tracking-wider">Incompatibilidade de Domínio</h5>
                              <p className="text-xs text-red-300/90 leading-relaxed mt-1">{critique}</p>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 bg-indigo-950/10 border border-indigo-500/10 rounded-xl">
                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block mb-1">Critique da Especialista</span>
                            <p className="text-xs text-slate-300 leading-relaxed italic">"{critique}"</p>
                          </div>
                        )}

                        {/* Vulnerabilities (only if compatible) */}
                        {!isOutOfScope && (
                          <div className="space-y-2.5">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Vulnerabilidades ({vulnerabilities.length})</span>
                            <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
                              {vulnerabilities.length === 0 ? (
                                <span className="text-xs text-gray-500 italic block">Nenhum problema grave identificado.</span>
                              ) : (
                                vulnerabilities.map((vuln: any, idx: number) => {
                                  const sevColor = 
                                    vuln.severity === "CRITICAL" ? "text-red-400 border-red-500/25 bg-red-950/30" :
                                    vuln.severity === "HIGH" ? "text-orange-400 border-orange-500/25 bg-orange-950/20" :
                                    vuln.severity === "MEDIUM" ? "text-yellow-400 border-yellow-500/20 bg-yellow-950/10" :
                                    "text-sky-400 border-sky-500/25 bg-sky-950/20";
                                  return (
                                    <div key={idx} className="p-3 rounded-lg border border-white/5 bg-[#080810] flex flex-col gap-1">
                                      <div className="flex justify-between items-start gap-2">
                                        <span className="text-xs font-bold text-slate-200">{vuln.title}</span>
                                        <span className={`text-[8px] px-1.5 py-0.5 rounded font-mono font-bold uppercase border shrink-0 ${sevColor}`}>
                                          {vuln.severity}
                                        </span>
                                      </div>
                                      <p className="text-[10.5px] text-slate-400 leading-normal">{vuln.impact}</p>
                                      <div className="text-[9.5px] text-indigo-300 font-semibold border-t border-white/5 pt-1.5 mt-1.5 font-mono">
                                        Solução: {vuln.solution}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        )}

                        {/* Action Plan (only if compatible) */}
                        {!isOutOfScope && (
                          <div className="space-y-2.5">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block font-mono">Plano de Ação Recomendado</span>
                            <div className="space-y-1.5 max-h-[180px] overflow-y-auto custom-scrollbar pr-1">
                              {actions.length === 0 ? (
                                <span className="text-xs text-gray-500 italic block">Sem ações recomendadas.</span>
                              ) : (
                                actions.map((act: string, idx: number) => {
                                  const actionKey = `${selectedSystem.id}-${idx}`;
                                  const isChecked = !!checkedActions[actionKey];
                                  return (
                                    <button
                                      key={idx}
                                      onClick={() => setCheckedActions(prev => ({ ...prev, [actionKey]: !isChecked }))}
                                      className="flex items-start gap-2 text-left w-full p-2 rounded-lg bg-[#080810] border border-white/5 hover:bg-white/5 transition"
                                    >
                                      <div className="mt-0.5 shrink-0">
                                        {isChecked ? (
                                          <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                                        ) : (
                                          <Square className="w-3.5 h-3.5 text-slate-500" />
                                        )}
                                      </div>
                                      <span className={`text-xs leading-snug ${isChecked ? "text-gray-500 line-through" : "text-slate-300"}`}>
                                        {act}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                    <AlertTriangle className="w-8 h-8 text-amber-500 animate-pulse" />
                    <span className="text-xs font-medium text-slate-350">Nenhuma Auditoria Realizada</span>
                    <p className="text-[11px] text-gray-500 max-w-[200px] leading-relaxed">
                      Este conector ainda não passou pela verificação da IA Especialista. Selecione uma IA à esquerda e clique em "Auditar" para começar.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2">
                <Shield className="w-8 h-8 text-gray-700" />
                <span className="text-xs font-semibold text-gray-500">Nenhum Conector Selecionado</span>
                <p className="text-[10px] text-gray-650 max-w-[180px] leading-relaxed">
                  Selecione um conector registrado para exibir os detalhes e o parecer técnico.
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
