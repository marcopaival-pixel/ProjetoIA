"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { BrainCircuit, DollarSign, Users, Megaphone, BarChart3, GraduationCap, ShieldCheck, Settings } from "lucide-react";

export type AthenasState = "listening" | "processing" | "speaking" | "calling_child" | "alert" | "offline";

interface OrbitalNode {
  id: string;
  label: string;
  status: string;
  icon: LucideIcon;
  angle: number; // in degrees
}

const ORBITAL_NODES: OrbitalNode[] = [
  { id: "financial", label: "FINANCEIRO", status: "ATIVO", icon: DollarSign, angle: -90 },
  { id: "commercial", label: "COMERCIAL", status: "ATIVO", icon: Users, angle: -45 },
  { id: "marketing", label: "MARKETING", status: "ATIVO", icon: Megaphone, angle: 0 },
  { id: "analytics", label: "ANALYTICS", status: "ATIVO", icon: BarChart3, angle: 45 },
  { id: "child_ais", label: "IA FILHAS", status: "GERENCIANDO", icon: BrainCircuit, angle: 90 },
  { id: "training", label: "TREINAMENTO", status: "ATIVO", icon: GraduationCap, angle: 135 },
  { id: "security", label: "SEGURANÇA", status: "ATIVO", icon: ShieldCheck, angle: 180 },
  { id: "automation", label: "AUTOMAÇÃO", status: "ATIVO", icon: Settings, angle: 225 },
];

export function OrbitalCore({ 
  state = "listening",
  activeNodeId = null
}: { 
  state?: AthenasState;
  activeNodeId?: string | null;
}) {
  const isAlert = state === "alert";
  const isProcessing = state === "processing";
  const isSpeaking = state === "speaking";
  const isOffline = state === "offline";

  return (
    <div className="relative w-[600px] h-[600px] mx-auto flex items-center justify-center">
      {/* Outer Orbit Rings */}
      <div className={cn(
        "absolute w-full h-full rounded-full border border-[#00f0ff]/20 animate-spin-slow-reverse",
        isAlert && "border-red-500/40",
        isOffline && "border-gray-500/20"
      )}></div>
      <div className={cn(
        "absolute w-[85%] h-[85%] rounded-full border-2 border-dashed border-[#00f0ff]/30 animate-spin-slow",
        isAlert && "border-red-500/50",
        isOffline && "border-gray-500/30"
      )}></div>
      
      {/* Middle Orbit Rings */}
      <div className="absolute w-[60%] h-[60%] rounded-full border-4 border-[#00f0ff]/10"></div>
      <div className={cn(
        "absolute w-[50%] h-[50%] rounded-full border-t-2 border-l-2 border-[#00f0ff]/50 animate-spin-slow shadow-[0_0_15px_rgba(0,240,255,0.3)]",
        isProcessing && "border-[#00f0ff] shadow-[0_0_25px_rgba(0,240,255,0.6)] border-t-4 border-l-4",
        isAlert && "border-red-500 shadow-[0_0_15px_rgba(255,0,0,0.5)]",
        isOffline && "border-gray-600 shadow-none animate-none"
      )}></div>

      {/* Center Core */}
      <div className={cn(
        "relative z-10 w-40 h-40 rounded-full flex flex-col items-center justify-center bg-[#050b14] border-2 transition-all duration-500",
        isAlert ? "border-red-500 neon-glow-red-intense" : 
        isOffline ? "border-gray-600" :
        isSpeaking ? "border-[#00f0ff] neon-glow-cyan-intense scale-110" : 
        "border-[#00f0ff] neon-glow-cyan"
      )}>
        <BrainCircuit className={cn(
          "w-12 h-12 mb-2",
          isAlert ? "text-red-500" : isOffline ? "text-gray-500" : "text-[#00f0ff]"
        )} />
        <span className={cn(
          "text-xl font-bold tracking-wider",
          isAlert ? "text-red-500" : isOffline ? "text-gray-500" : "text-[#00f0ff]"
        )}>ATHENAS</span>
        <span className={cn(
          "text-[10px] tracking-widest",
          isAlert ? "text-red-400" : isOffline ? "text-gray-600" : "text-[#00f0ff]/70"
        )}>CORE</span>
      </div>

      {/* Nodes */}
      {ORBITAL_NODES.map((node) => {
        // Calculate position based on angle
        // radius = ~240px for outer nodes
        const radius = 260;
        const radian = (node.angle * Math.PI) / 180;
        const x = Math.cos(radian) * radius;
        const y = Math.sin(radian) * radius;
        const isActive = activeNodeId === node.id || (state === "calling_child" && node.id === "child_ais");

        return (
          <div 
            key={node.id}
            className="absolute flex flex-col items-center justify-center"
            style={{ 
              transform: `translate(${x}px, ${y}px)`,
              transition: "all 0.5s ease"
            }}
          >
            {/* Connection Line */}
            <div 
              className={cn(
                "absolute bg-[#00f0ff]/30 z-0",
                isActive ? "bg-[#00f0ff] shadow-[0_0_10px_#00f0ff]" : ""
              )}
              style={{
                width: isActive ? "3px" : "1px",
                height: "100px",
                transformOrigin: "bottom center",
                transform: `translateY(50px) rotate(${node.angle + 90}deg)`,
                bottom: "50%",
                left: "50%",
              }}
            />

            <div className={cn(
              "relative z-10 w-16 h-16 rounded-full flex items-center justify-center bg-[#050b14] border border-[#00f0ff]/40 transition-all",
              isActive && "border-[#00f0ff] neon-glow-cyan scale-110",
              isAlert && "border-red-500/40",
              isOffline && "border-gray-700"
            )}>
              {(() => {
                const Icon = node.icon;
                return (
                  <Icon
                    className={cn(
                      "w-7 h-7",
                      isActive ? "text-[#00f0ff]" : isOffline ? "text-gray-600" : "text-[#00f0ff]/70",
                      isAlert && !isActive ? "text-red-400" : ""
                    )}
                  />
                );
              })()}
            </div>
            <div className="mt-3 text-center z-10 bg-[#050b14]/80 px-2 py-1 rounded">
              <div className="text-xs font-bold text-white tracking-wider">{node.label}</div>
              <div className={cn(
                "text-[10px] tracking-widest",
                isOffline ? "text-gray-500" : isActive ? "text-[#00f0ff]" : "text-[#00f0ff]/60"
              )}>
                {isOffline ? "OFFLINE" : node.status}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
