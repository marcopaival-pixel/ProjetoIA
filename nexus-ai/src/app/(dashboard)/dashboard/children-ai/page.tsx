"use client";

import { useState } from "react";
import { Plus, Settings, Trash, Search, Brain, Loader, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { Header } from "@/components/layout/header";

export default function ChildrenAIPage() {
  const { availableAIs, refreshAIs, isLoading } = useChildrenAi();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [segment, setSegment] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [systemPrompt, setSystemPrompt] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !systemPrompt) {
      toast.error("Nome e Prompt de Sistema são obrigatórios.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/child-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          segment,
          color,
          systemPrompt,
        }),
      });

      if (!res.ok) throw new Error("Erro ao criar IA Filha");

      toast.success("IA Filha criada com sucesso!");
      setIsModalOpen(false);
      setName("");
      setSegment("");
      setSystemPrompt("");
      setColor("#6366f1");
      
      await refreshAIs();
    } catch (err) {
      toast.error("Falha ao criar IA Filha.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080810]">
      <Header title="IAs Filhas (Equipe da Athena)" />
      
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <Brain className="w-6 h-6 text-purple-400" />
                IAs Especialistas
              </h1>
              <p className="text-gray-400 mt-2">
                Gerencie as IAs que a Athena pode convocar por voz para auxiliar nas tarefas.
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium shadow-lg hover:opacity-90 transition"
            >
              <Plus className="w-5 h-5" />
              Nova Especialista
            </button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader className="w-8 h-8 text-purple-500 animate-spin" />
            </div>
          ) : availableAIs.length === 0 ? (
            <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-12 text-center">
              <Brain className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Nenhuma IA Cadastrada</h3>
              <p className="text-gray-400 mb-6 max-w-md mx-auto">
                A Athena atualmente não possui nenhuma equipe de especialistas. Crie a primeira IA filha para permitir a orquestração multiagente.
              </p>
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white px-5 py-2.5 rounded-xl font-medium transition mx-auto border border-white/10"
              >
                <Plus className="w-4 h-4" />
                Adicionar a Primeira Especialista
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableAIs.map((ai) => (
                <div key={ai.id} className="bg-[#0d0d14] border border-white/5 rounded-2xl p-6 relative overflow-hidden group">
                  <div 
                    className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br opacity-20 rounded-bl-full pointer-events-none transition-transform group-hover:scale-110"
                    style={{ backgroundImage: `linear-gradient(to bottom right, ${ai.primaryColor}, transparent)` }}
                  />
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center border border-white/10" style={{ backgroundColor: `${ai.primaryColor}20` }}>
                        <Brain className="w-6 h-6" style={{ color: ai.primaryColor }} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white leading-tight">{ai.name}</h3>
                        <p className="text-sm text-gray-400">{ai.segment}</p>
                      </div>
                    </div>
                    <button className="text-gray-500 hover:text-white p-2 bg-white/5 rounded-lg transition opacity-0 group-hover:opacity-100">
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-gray-400 line-clamp-3 mb-6 relative z-10">
                    {ai.systemPrompt}
                  </p>
                  <div className="flex items-center gap-2 relative z-10">
                    <span className="flex-1 bg-green-500/10 text-green-400 border border-green-500/20 text-xs font-medium px-3 py-1.5 rounded-lg text-center">
                      Ativa
                    </span>
                    <button className="bg-white/5 hover:bg-white/10 text-white px-3 py-1.5 rounded-lg border border-white/10 text-xs font-medium transition flex items-center gap-2"
                      onClick={() => toast.info(`Fale: "Athena, chame ${ai.name}" no assistente.`)}>
                      <Play className="w-3 h-3" />
                      Testar Voz
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Modal Nova IA */}
          {isModalOpen && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-[#0d0d14] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-white/5 flex items-center justify-between sticky top-0 bg-[#0d0d14] z-10">
                  <h2 className="text-xl font-bold text-white">Criar IA Especialista</h2>
                  <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-white">
                    ✕
                  </button>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-300">Nome da IA</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex: Sofia"
                        className="w-full bg-[#161622] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-300">Segmento / Função</label>
                      <input
                        type="text"
                        required
                        value={segment}
                        onChange={(e) => setSegment(e.target.value)}
                        placeholder="Ex: Análise Financeira"
                        className="w-full bg-[#161622] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Cor de Destaque</label>
                    <div className="flex gap-4">
                      {['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#0ea5e9', '#ec4899'].map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColor(c)}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 transition-all",
                            color === c ? "border-white scale-110 shadow-lg" : "border-transparent opacity-50 hover:opacity-100 hover:scale-110"
                          )}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Prompt de Sistema (Especialidade)</label>
                    <p className="text-xs text-gray-500 mb-2">Instruções que definem como esta IA atua quando convocada pela Athena.</p>
                    <textarea
                      required
                      value={systemPrompt}
                      onChange={(e) => setSystemPrompt(e.target.value)}
                      placeholder="Ex: Você é a Sofia, especialista financeira. Analise os dados e identifique padrões de custos."
                      rows={6}
                      className="w-full bg-[#161622] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-6 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-5 py-2.5 rounded-xl font-medium text-gray-400 hover:text-white hover:bg-white/5 transition"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex items-center gap-2 nexus-gradient text-white px-6 py-2.5 rounded-xl font-medium hover:opacity-90 transition disabled:opacity-50"
                    >
                      {isSubmitting ? <Loader className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
                      {isSubmitting ? "Criando..." : "Criar Especialista"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
