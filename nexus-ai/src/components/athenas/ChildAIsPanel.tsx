"use client";

import React, { useState, useEffect } from "react";
import { Plus, Bot, MoreVertical, Search, Zap, Loader2 } from "lucide-react";
import { CreateChildAIModal } from "./CreateChildAIModal";
import { cn } from "@/lib/utils";

interface ChildAI {
  id: string;
  name: string;
  segment: string;
  model: string;
  primaryColor: string;
  isActive: boolean;
}

export function ChildAIsPanel() {
  const [ais, setAis] = useState<ChildAI[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchAIs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/child-ai");
      if (res.ok) {
        const { data } = await res.json();
        setAis(data || []);
      }
    } catch (e) {
      console.error("Failed to fetch AIs", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAIs();
  }, []);

  const filteredAIs = ais.filter(ai => 
    ai.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    ai.segment.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col w-full h-full max-w-7xl mx-auto p-4 md:p-8 relative z-20">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-widest flex items-center gap-3">
            IA FILHAS
            <span className="bg-[#00f0ff]/20 text-[#00f0ff] text-xs px-3 py-1 rounded-full border border-[#00f0ff]/30">
              {ais.length} ATIVAS
            </span>
          </h2>
          <p className="text-gray-400 mt-2 text-sm">Gerencie o ecossistema de inteligências especialistas conectadas à IA Mãe.</p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64 glass-panel rounded-full px-4 py-2 border border-white/10 flex items-center">
            <Search className="w-4 h-4 text-gray-400 mr-2" />
            <input 
              type="text" 
              placeholder="Buscar IA..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none text-white text-sm w-full"
            />
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-[#00f0ff] hover:bg-[#00c0cc] text-[#050b14] px-6 py-2 rounded-full font-bold text-sm tracking-wider flex items-center gap-2 transition-all hover:scale-105 shadow-[0_0_15px_rgba(0,240,255,0.4)] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> NOVO NÓ
          </button>
        </div>
      </div>

      {/* Grid Content */}
      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-[#00f0ff] animate-spin mb-4" />
          <p className="text-[#00f0ff] tracking-widest text-sm animate-pulse">SINCRONIZANDO NÓS...</p>
        </div>
      ) : filteredAIs.length === 0 ? (
        <div className="flex-1 glass-panel rounded-2xl flex flex-col items-center justify-center border border-white/5">
          <Bot className="w-16 h-16 text-gray-600 mb-4" />
          <p className="text-gray-400 text-lg mb-2">Nenhuma IA Filha localizada.</p>
          <p className="text-gray-500 text-sm mb-6 text-center max-w-md">O ecossistema está vazio. Crie uma nova IA especialista para expandir a capacidade da rede.</p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="text-[#00f0ff] border border-[#00f0ff]/50 px-6 py-2 rounded-full hover:bg-[#00f0ff]/10 transition-colors text-sm tracking-wider"
          >
            CRIAR PRIMEIRA IA
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto pb-20 pr-2 custom-scrollbar">
          {filteredAIs.map((ai) => (
            <div key={ai.id} className="glass-panel p-6 rounded-2xl border border-white/5 hover:border-[#00f0ff]/30 transition-all group relative overflow-hidden flex flex-col">
              
              {/* Glow background based on AI primaryColor */}
              <div 
                className="absolute -top-20 -right-20 w-40 h-40 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity pointer-events-none" 
                style={{ backgroundColor: ai.primaryColor || "#00f0ff" }}
              />

              <div className="flex justify-between items-start mb-6">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg relative"
                  style={{ backgroundColor: `${ai.primaryColor || "#00f0ff"}20`, border: `1px solid ${ai.primaryColor || "#00f0ff"}40` }}
                >
                  <Bot className="w-6 h-6" style={{ color: ai.primaryColor || "#00f0ff" }} />
                  {ai.isActive && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-[#050b14] shadow-[0_0_8px_#22c55e]" />
                  )}
                </div>
                <button className="text-gray-500 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors">
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-4 flex-1">
                <h3 className="text-xl font-bold text-white tracking-wide mb-1">{ai.name}</h3>
                <p className="text-[#00f0ff]/80 text-xs font-medium tracking-widest uppercase">{ai.segment}</p>
              </div>

              <div className="flex items-center gap-3 text-xs text-gray-400 mt-auto pt-4 border-t border-white/5">
                <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md">
                  <Zap className="w-3 h-3 text-yellow-400" />
                  <span>{ai.model}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ai.primaryColor || "#00f0ff" }} />
                  <span>Color</span>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <CreateChildAIModal 
          onClose={() => setIsModalOpen(false)} 
          onCreated={() => {
            setIsModalOpen(false);
            fetchAIs();
          }} 
        />
      )}
    </div>
  );
}
