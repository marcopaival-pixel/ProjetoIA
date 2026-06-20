"use client";

import React, { useMemo } from "react";
import { SphereAvatar } from "./sphere"; // Presumindo que este seja o avatar principal
import { motion } from "framer-motion";

export type AgentRoleType = "MOTHER" | "CHILD" | "SPECIALIZED";

export interface ActiveAvatar {
  id: string;
  name: string;
  role: AgentRoleType;
  color?: string;
  isSpeaking?: boolean;
}

interface MultiAvatarContainerProps {
  activeAvatars: ActiveAvatar[];
  className?: string;
}

export function MultiAvatarContainer({ activeAvatars, className = "" }: MultiAvatarContainerProps) {
  // Garantir que a Mother AI (Nexus) fique sempre no centro, se presente
  const sortedAvatars = useMemo(() => {
    const mother = activeAvatars.find((a) => a.role === "MOTHER");
    const others = activeAvatars.filter((a) => a.role !== "MOTHER");

    if (mother) {
      // Divide os outros agentes para os lados esquerdo e direito
      const left = others.slice(0, Math.ceil(others.length / 2));
      const right = others.slice(Math.ceil(others.length / 2));
      return [...left, mother, ...right];
    }

    return others;
  }, [activeAvatars]);

  return (
    <div className={`relative flex items-center justify-center w-full h-full gap-8 ${className}`}>
      {sortedAvatars.map((avatar) => {
        const isMother = avatar.role === "MOTHER";
        const baseSize = isMother ? 300 : 180;
        const scale = avatar.isSpeaking ? 1.05 : 1;

        return (
          <motion.div
            key={avatar.id}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale }}
            transition={{ duration: 0.5, type: "spring" }}
            className="flex flex-col items-center justify-center"
          >
            <div 
              style={{ width: baseSize, height: baseSize }}
              className={`relative flex items-center justify-center transition-all duration-300 ${
                avatar.isSpeaking ? "drop-shadow-[0_0_20px_rgba(99,102,241,0.5)]" : ""
              }`}
            >
              {/* O SphereAvatar aceita color e isSpeaking props no projeto? Se não, vamos envolver num div */}
              <SphereAvatar 
                primaryColor={avatar.color || (isMother ? "#4f46e5" : "#8b5cf6")}
                state={avatar.isSpeaking ? "speaking" : "idle"}
                size={isMother ? "lg" : "md"}
              />
            </div>
            
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-6 text-center font-medium ${isMother ? "text-xl text-primary" : "text-lg text-muted-foreground"}`}
            >
              {avatar.name}
              {avatar.isSpeaking && (
                <span className="block text-xs font-normal opacity-70 mt-1 animate-pulse">
                  Aguardando instruções...
                </span>
              )}
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}
