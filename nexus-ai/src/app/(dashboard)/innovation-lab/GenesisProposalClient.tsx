"use client";

import { useState } from "react";
import { approveAgent, rejectAgent, editAndApproveAgent } from "../../actions/genesis-actions";
import { toast } from "sonner";
import { Check, X, Edit, Zap, ShieldAlert, Cpu } from "lucide-react";

interface GenesisClientProps {
  agent: {
    id: string;
    name: string;
    systemPrompt: string;
    config: any; // Using any for simplicity as it's parsed via JSON
    segment: string;
  };
}

export function GenesisProposalClient({ agent }: GenesisClientProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Parse da config gerada pela IA Mãe
  const configObj = (typeof agent.config === 'string' ? JSON.parse(agent.config) : agent.config) || {};
  const suggestedTools: string[] = configObj.assignedTools || [];
  const rationale: string = configObj.rationale || "Especialista em automação e rotinas focadas em maximizar a eficiência do segmento.";
  const segment: string = configObj.segment || "GERAL";

  const [activeTools, setActiveTools] = useState<string[]>(suggestedTools);

  const toggleTool = (toolId: string) => {
    setActiveTools(prev => prev.includes(toolId) ? prev.filter(t => t !== toolId) : [...prev, toolId]);
  };

  const handleApprove = async () => {
    setIsProcessing(true);
    const res = await approveAgent(agent.id);
    setIsProcessing(false);
    if (res.success) {
      toast.success(`${agent.name} ativado com sucesso!`, { description: "Ele já está rodando no ecossistema." });
    } else {
      toast.error("Erro ao ativar agente.");
    }
  };

  const handleEditApprove = async () => {
    setIsProcessing(true);
    const res = await editAndApproveAgent(agent.id, activeTools);
    setIsProcessing(false);
    if (res.success) {
      toast.success(`${agent.name} ativado com ferramentas customizadas!`);
      setIsEditing(false);
    } else {
      toast.error("Erro ao ativar agente.");
    }
  };

  const handleReject = async () => {
    setIsProcessing(true);
    const res = await rejectAgent(agent.id);
    setIsProcessing(false);
    if (res.success) {
      toast("Proposta rejeitada", { description: "A IA Mãe aprenderá a não sugerir novamente." });
    }
  };

  return (
    <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl transition-all duration-300 hover:border-blue-500/30">
      
      {/* HEADER DO CARD */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-full text-blue-400">
            <Cpu size={24} />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-white flex items-center gap-2">
              {agent.name}
              <span className="text-[10px] uppercase tracking-wider bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full border border-zinc-700">
                {segment}
              </span>
            </h3>
            <span className="text-xs text-blue-400 font-mono tracking-wider">STATUS: PROPOSED</span>
          </div>
        </div>
      </div>

      {/* RATIONALE (Por que a IA sugeriu isso) */}
      <div className="mb-6">
        <p className="text-sm text-zinc-400 italic border-l-2 border-blue-500/50 pl-3">
          "{rationale}"
        </p>
      </div>

      {/* FERRAMENTAS */}
      <div className="mb-6 bg-black/20 p-4 rounded-xl border border-white/5">
        <div className="flex items-center gap-2 mb-3 text-sm text-zinc-300">
          <Zap size={16} className="text-yellow-500" />
          <span className="font-medium">Ferramentas Sugeridas:</span>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {isEditing ? (
            // MODO DE EDIÇÃO
            suggestedTools.map(tool => (
              <button 
                key={tool}
                onClick={() => toggleTool(tool)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  activeTools.includes(tool) 
                  ? "bg-blue-500/20 border-blue-500/50 text-blue-300" 
                  : "bg-zinc-800 border-zinc-700 text-zinc-500 line-through"
                }`}
              >
                {tool}
              </button>
            ))
          ) : (
            // MODO VISUALIZAÇÃO
            suggestedTools.map(tool => (
              <span key={tool} className="text-xs px-2 py-1 bg-zinc-800 text-zinc-300 rounded-md border border-zinc-700">
                {tool}
              </span>
            ))
          )}
        </div>
        {isEditing && (
          <p className="text-[10px] text-zinc-500 mt-2 flex items-center gap-1">
            <ShieldAlert size={12} /> Clique na ferramenta para desabilitá-la antes da ativação.
          </p>
        )}
      </div>

      {/* AÇÕES */}
      <div className="flex flex-wrap gap-3 mt-6">
        {isEditing ? (
          <>
            <button 
              onClick={handleEditApprove}
              disabled={isProcessing}
              className="flex-1 bg-green-600 hover:bg-green-500 text-white text-sm font-medium py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <Check size={16} /> Confirmar Edição e Ativar
            </button>
            <button 
              onClick={() => setIsEditing(false)}
              disabled={isProcessing}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm rounded-xl transition-all"
            >
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button 
              onClick={handleApprove}
              disabled={isProcessing}
              className="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium py-2 px-4 rounded-xl transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center justify-center gap-2"
            >
              <Check size={16} /> Aprovar Instância
            </button>
            <button 
              onClick={() => setIsEditing(true)}
              disabled={isProcessing}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm rounded-xl transition-all flex items-center gap-2 border border-zinc-700"
            >
              <Edit size={16} /> Editar
            </button>
            <button 
              onClick={handleReject}
              disabled={isProcessing}
              className="px-4 py-2 bg-red-950/50 hover:bg-red-900/50 text-red-400 text-sm rounded-xl transition-all flex items-center gap-2 border border-red-900/50"
            >
              <X size={16} /> Rejeitar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
