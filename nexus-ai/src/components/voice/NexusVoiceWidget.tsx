"use client";

import React, { useState, useEffect } from "react";
import { NexusOrb, OrbState } from "./NexusOrb";
import { Mic, MicOff } from "lucide-react";

export function NexusVoiceWidget() {
  const [orbState, setOrbState] = useState<OrbState>("IDLE");
  const [isMicActive, setIsMicActive] = useState(false);
  const [audioFreq, setAudioFreq] = useState(0);

  // Aqui entrará a lógica real de conexão com LiveKit (useRoom, useVoiceAssistant)
  // Simulando a reação da UI para o MVP
  useEffect(() => {
    if (!isMicActive) {
      setOrbState("IDLE");
      return;
    }

    // Wake Word mock: Depois de 2s finge que escutou o Wake Word
    setOrbState("LISTENING");

    const thinkTimeout = setTimeout(() => {
      setOrbState("THINKING");
      
      const speakTimeout = setTimeout(() => {
        setOrbState("SPEAKING");
        
        // Simula áudio rolando (barras subindo e descendo pro Shader lerp)
        const interval = setInterval(() => {
          setAudioFreq(Math.random());
        }, 100);

        setTimeout(() => {
          clearInterval(interval);
          setAudioFreq(0);
          setOrbState("IDLE");
          setIsMicActive(false);
        }, 5000);

      }, 1500);
    }, 2500);

    return () => {
      clearTimeout(thinkTimeout);
    };
  }, [isMicActive]);

  const toggleMic = () => {
    setIsMicActive(!isMicActive);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-3">
      {/* Container do Avatar 3D */}
      <div 
        className={`transition-all duration-500 ease-in-out backdrop-blur-md bg-white/5 border border-white/10 rounded-full shadow-2xl overflow-hidden
          ${orbState === "IDLE" ? "w-24 h-24 opacity-80 hover:opacity-100" : "w-40 h-40 opacity-100"}
        `}
      >
        <NexusOrb orbState={orbState} audioFrequency={audioFreq} />
      </div>

      {/* Controles Opcionais (No futuro a Wake Word fará isso sozinha) */}
      <button 
        onClick={toggleMic}
        className={`p-3 rounded-full transition-colors shadow-lg
          ${isMicActive ? "bg-red-500 hover:bg-red-600 text-white" : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"}
        `}
      >
        {isMicActive ? <MicOff size={20} /> : <Mic size={20} />}
      </button>

      {/* Status Label (Opcional, para acessibilidade/clareza) */}
      <div className="text-xs font-mono text-zinc-400 bg-zinc-900/80 px-3 py-1 rounded-full">
        {orbState}
      </div>
    </div>
  );
}
