"use client";

import React, { useState } from "react";
import { X, Bot, Palette, Type, Settings, Loader2 } from "lucide-react";

interface CreateChildAIModalProps {
  onClose: () => void;
  onCreated: () => void;
}

export function CreateChildAIModal({ onClose, onCreated }: CreateChildAIModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    segment: "",
    systemPrompt: "",
    color: "#6366f1",
    model: "gpt-4o"
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const presetColors = [
    "#6366f1", // Indigo
    "#8b5cf6", // Violet
    "#ec4899", // Pink
    "#f43f5e", // Rose
    "#f97316", // Orange
    "#10b981", // Emerald
    "#06b6d4", // Cyan
    "#3b82f6", // Blue
    "#00f0ff", // Nexus Neon
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.systemPrompt) {
      setError("Nome e Prompt de Sistema são obrigatórios.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/child-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        throw new Error("Falha ao criar a IA Filha");
      }

      onCreated();
    } catch (err: any) {
      setError(err.message || "Erro desconhecido");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div 
        className="w-full max-w-2xl bg-[#050b14] border border-[#00f0ff]/20 rounded-2xl shadow-2xl shadow-[#00f0ff]/10 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#00f0ff]/10 to-transparent pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-[#00f0ff]/10 border border-[#00f0ff]/30 flex items-center justify-center">
              <Bot className="w-5 h-5 text-[#00f0ff]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-widest">NOVA IA FILHA</h2>
              <p className="text-xs text-[#00f0ff]/70 tracking-widest">INICIALIZAR NÓ ESPECIALISTA</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors relative z-10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 tracking-wider flex items-center gap-2">
                <Type className="w-3 h-3" /> NOME DA IA
              </label>
              <input
                type="text"
                placeholder="Ex: Atlas, Athena..."
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-[#0a1120] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#00f0ff]/50 focus:ring-1 focus:ring-[#00f0ff]/50 transition-all"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 tracking-wider flex items-center gap-2">
                <Settings className="w-3 h-3" /> SEGMENTO / ÁREA
              </label>
              <input
                type="text"
                placeholder="Ex: Recursos Humanos, Financeiro..."
                value={formData.segment}
                onChange={(e) => setFormData({ ...formData, segment: e.target.value })}
                className="w-full bg-[#0a1120] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#00f0ff]/50 focus:ring-1 focus:ring-[#00f0ff]/50 transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 tracking-wider flex items-center gap-2">
              <Palette className="w-3 h-3" /> IDENTIDADE VISUAL (COR)
            </label>
            <div className="flex items-center gap-3 flex-wrap">
              {presetColors.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className="w-10 h-10 rounded-full cursor-pointer transition-transform hover:scale-110 flex items-center justify-center relative"
                  style={{ backgroundColor: color }}
                >
                  {formData.color === color && (
                    <span className="w-4 h-4 bg-[#050b14] rounded-full" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 tracking-wider">
              INSTRUÇÕES DE SISTEMA (SYSTEM PROMPT)
            </label>
            <textarea
              placeholder="Descreva como esta IA deve se comportar, seu tom de voz, regras e objetivo principal..."
              value={formData.systemPrompt}
              onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
              className="w-full h-32 bg-[#0a1120] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#00f0ff]/50 focus:ring-1 focus:ring-[#00f0ff]/50 transition-all resize-none custom-scrollbar"
              required
            />
            <p className="text-xs text-gray-500">
              Essas instruções definirão a "personalidade" base desta IA Filha.
            </p>
          </div>

        </form>

        {/* Footer */}
        <div className="p-6 border-t border-white/5 bg-black/20 flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            CANCELAR
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-[#00f0ff] hover:bg-[#00c0cc] text-[#050b14] px-8 py-2 rounded-lg font-bold text-sm tracking-wider flex items-center gap-2 transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 shadow-[0_0_15px_rgba(0,240,255,0.3)]"
          >
            {isSubmitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> INICIALIZANDO...</>
            ) : (
              "SALVAR IA FILHA"
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
